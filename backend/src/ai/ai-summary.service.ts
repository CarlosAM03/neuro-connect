import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AI_PROVIDER, AiProvider, GROQ_MODEL } from './ai.provider';
import {
  GROQ_PROMPT_VERSION,
  GroqFailure,
  groqMetrics,
} from './groq-ai.provider';
import { GROQ_MAX_ESTIMATED_TOKENS } from './groq-quota';
import { PromptBuilder } from './prompt.builder';
import { SummaryContextBuilder } from './summary-context.builder';
import { AiPreviewResponse } from './summary-context.dto';
import { PrismaService } from '../prisma/prisma.service';
import { summaryReadSelect } from './summary-read.dto';
import { officialSummary } from './summary-narrative';

const PENDING_TIMEOUT_MS = 60_000;
const GENERATION_INTERVAL_MS = 30_000;
const DAY_MS = 86_400_000;
const SHARED_QUOTA_LOCK = 1765460141;
const DAILY_TOKEN_BUDGET = 140_000; // Leaves 60k of the published Free 200k TPD.
const MINUTE_TOKEN_BUDGET = 8_000;

@Injectable()
export class AiSummaryService {
  constructor(
    private readonly contexts: SummaryContextBuilder,
    private readonly prompts: PromptBuilder,
    private readonly config: ConfigService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    private readonly prisma: PrismaService,
  ) {}
  async list(userId: string) {
    await this.expirePending(userId);
    return this.prisma.aISummary.findMany({
      where: { userId },
      select: summaryReadSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }
  async detail(userId: string, id: string) {
    await this.expirePending(userId);
    const summary = await this.prisma.aISummary.findFirst({
      where: { userId, id },
      select: summaryReadSelect,
    });
    if (!summary) throw new NotFoundException('Resumen no encontrado');
    return summary;
  }
  generationAvailable() {
    return this.config.get('AI_PROVIDER') === 'groq';
  }
  private expirePending(userId: string) {
    return this.prisma.aISummary.updateMany({
      where: {
        userId,
        status: 'PENDING',
        createdAt: { lte: new Date(Date.now() - PENDING_TIMEOUT_MS) },
      },
      data: { status: 'FAILED', content: null },
    });
  }
  async generate(userId: string, syntheticDataConfirmed: boolean) {
    if (!this.generationAvailable())
      throw new ServiceUnavailableException(
        'Generación de resúmenes deshabilitada',
      );
    if (!syntheticDataConfirmed)
      throw new BadRequestException('Confirma que los datos son sintéticos');

    const end = new Date();
    const context = await this.contexts.build(userId);
    const period = {
      start: new Date(end.getTime() - context.periodDays * DAY_MS),
      end,
    };
    const sameReportingDay = new Date(
      Math.floor(end.getTime() / DAY_MS) * DAY_MS,
    );
    const metrics = groqMetrics(context);
    const sufficientHistory = metrics.goals.some(
      (goal) => !goal.insufficientHistory,
    );
    const provider = sufficientHistory ? 'groq' : 'deterministic';
    const model = sufficientHistory
      ? (this.config.get<string>('AI_MODEL') ?? GROQ_MODEL)
      : null;
    const estimatedTokens = sufficientHistory
      ? (this.provider.estimateTokens?.(context, period) ??
        GROQ_MAX_ESTIMATED_TOKENS)
      : 0;
    const inputSnapshot = {
      promptVersion: GROQ_PROMPT_VERSION,
      metrics,
      estimatedTokens,
    };
    await this.expirePending(userId);
    const admitted = await this.prisma.$transaction(async (tx) => {
      // Serialize admission for this owner across processes. Release before HTTP.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const active = await tx.aISummary.findFirst({
        where: { userId, status: 'PENDING' },
        select: { id: true },
      });
      if (active) throw new ConflictException('Ya hay una generación en curso');
      const reused = await tx.aISummary.findFirst({
        where: {
          userId,
          provider,
          model,
          status: 'COMPLETED',
          content: { not: null },
          periodEnd: { gte: sameReportingDay, lte: end },
          inputSnapshot: { equals: inputSnapshot },
        },
        orderBy: { createdAt: 'desc' },
        select: summaryReadSelect,
      });
      if (reused) return reused;
      const recent = await tx.aISummary.findFirst({
        where: {
          userId,
          provider: { in: ['groq', 'deterministic'] },
          createdAt: { gt: new Date(Date.now() - GENERATION_INTERVAL_MS) },
        },
        select: { id: true },
      });
      if (recent)
        throw new HttpException(
          'Espera antes de generar otro resumen',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      if (sufficientHistory) {
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(${SHARED_QUOTA_LOCK}::bigint)`;
        const now = Date.now();
        const minute = new Date(now - 60_000);
        const day = new Date(now - DAY_MS);
        const [quota] = await tx.$queryRaw<
          {
            minuteRequests: number;
            dayRequests: number;
            minuteTokens: number;
            dayTokens: number;
          }[]
        >`
          SELECT count(*) FILTER (WHERE "createdAt" > ${minute})::int AS "minuteRequests",
            count(*)::int AS "dayRequests",
            coalesce(sum(coalesce(("inputSnapshot"->>'estimatedTokens')::int, ${GROQ_MAX_ESTIMATED_TOKENS}::int))
              FILTER (WHERE "createdAt" > ${minute}), 0)::int AS "minuteTokens",
            coalesce(sum(coalesce(("inputSnapshot"->>'estimatedTokens')::int, ${GROQ_MAX_ESTIMATED_TOKENS}::int)), 0)::int AS "dayTokens"
          FROM "AISummary" WHERE provider = 'groq' AND "createdAt" > ${day}
        `;
        if (
          estimatedTokens > GROQ_MAX_ESTIMATED_TOKENS ||
          quota.minuteRequests >=
            (this.config.get<number>('AI_GROQ_RPM') ?? 1) ||
          quota.dayRequests >= (this.config.get<number>('AI_GROQ_RPD') ?? 25) ||
          quota.minuteTokens + estimatedTokens > MINUTE_TOKEN_BUDGET ||
          quota.dayTokens + estimatedTokens > DAILY_TOKEN_BUDGET ||
          this.provider.isQuotaAvailable?.(estimatedTokens) === false
        )
          throw new HttpException(
            'Cuota temporal de resúmenes alcanzada',
            HttpStatus.TOO_MANY_REQUESTS,
          );
      }
      return tx.aISummary.create({
        data: {
          userId,
          periodStart: period.start,
          periodEnd: period.end,
          provider,
          model,
          inputSnapshot,
          status: sufficientHistory ? 'PENDING' : 'COMPLETED',
          content: sufficientHistory
            ? null
            : `Reporte de seguimiento sin IA\n\n${officialSummary(context)}`,
        },
        select: summaryReadSelect,
      });
    });

    if (admitted.status === 'COMPLETED') return admitted;
    const where = { id: admitted.id, userId, status: 'PENDING' as const };
    try {
      const generated = await this.provider.generateSummary(context, period);
      if (
        generated.provider !== 'groq' ||
        generated.model !== model ||
        !generated.content.trim()
      )
        throw new ServiceUnavailableException();
      return await this.prisma.aISummary.update({
        where,
        data: { status: 'COMPLETED', content: generated.content },
        select: summaryReadSelect,
      });
    } catch (error) {
      await this.prisma.aISummary.updateMany({
        where,
        data: { status: 'FAILED', content: null },
      });
      if (error instanceof GroqFailure) {
        if (error.status === 429 || error.reason === 'quota_paused')
          throw new HttpException(
            'Cuota temporal de resúmenes alcanzada',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        if (
          [
            'invalid_json',
            'invalid_schema',
            'invalid_text',
            'unsafe_text',
            'ungrounded_metric',
            'incomplete_response',
            'unexpected_finish',
          ].includes(error.reason)
        )
          return this.detail(userId, admitted.id);
      }
      throw new ServiceUnavailableException('No se pudo generar el resumen');
    }
  }
  async preview(ownerId: string): Promise<AiPreviewResponse> {
    if (!this.config.get<boolean>('AI_PREVIEW_ENABLED'))
      throw new NotFoundException('Vista previa técnica deshabilitada');
    const context = await this.contexts.build(ownerId);
    return {
      context,
      prompt: this.prompts.build(context),
      providerConfigured: false,
    };
  }
  // Internal development seam only: deliberately no public generation endpoint.
  async generateDevelopmentSummary(ownerId: string) {
    return this.provider.generateSummary(await this.contexts.build(ownerId));
  }
}
