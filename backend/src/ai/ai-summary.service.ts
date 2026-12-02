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
import { GROQ_PROMPT_VERSION, groqMetrics } from './groq-ai.provider';
import { PromptBuilder } from './prompt.builder';
import { SummaryContextBuilder } from './summary-context.builder';
import { AiPreviewResponse } from './summary-context.dto';
import { PrismaService } from '../prisma/prisma.service';
import { summaryReadSelect } from './summary-read.dto';

const PENDING_TIMEOUT_MS = 60_000;
const GENERATION_INTERVAL_MS = 30_000;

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
  generationAvailable(userId: string) {
    return (
      this.config.get('AI_PROVIDER') === 'groq' &&
      (this.config.get<string[]>('AI_SYNTHETIC_OWNER_IDS') ?? []).includes(
        userId,
      )
    );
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
    if (!this.generationAvailable(userId))
      throw new ServiceUnavailableException(
        'Generación de resúmenes no disponible para esta cuenta',
      );
    if (!syntheticDataConfirmed)
      throw new BadRequestException('Confirma que los datos son sintéticos');

    const periodEnd = new Date();
    const context = await this.contexts.build(userId);
    const model = this.config.get<string>('AI_MODEL') ?? GROQ_MODEL;
    await this.expirePending(userId);
    const pending = await this.prisma.$transaction(async (tx) => {
      // Serialize admission for this owner across processes. Release before HTTP.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const active = await tx.aISummary.findFirst({
        where: { userId, status: 'PENDING' },
        select: { id: true },
      });
      if (active) throw new ConflictException('Ya hay una generación en curso');
      const recent = await tx.aISummary.findFirst({
        where: {
          userId,
          provider: 'groq',
          createdAt: { gt: new Date(Date.now() - GENERATION_INTERVAL_MS) },
        },
        select: { id: true },
      });
      if (recent)
        throw new HttpException(
          'Espera antes de generar otro resumen',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      return tx.aISummary.create({
        data: {
          userId,
          periodStart: new Date(
            periodEnd.getTime() - context.periodDays * 86_400_000,
          ),
          periodEnd,
          provider: 'groq',
          model,
          inputSnapshot: {
            promptVersion: GROQ_PROMPT_VERSION,
            metrics: groqMetrics(context),
          },
          status: 'PENDING',
        },
        select: { id: true },
      });
    });

    const where = { id: pending.id, userId, status: 'PENDING' as const };
    try {
      const generated = await this.provider.generateSummary(context);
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
    } catch {
      await this.prisma.aISummary.updateMany({
        where,
        data: { status: 'FAILED', content: null },
      });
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
