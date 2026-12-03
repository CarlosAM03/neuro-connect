import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider, GeneratedSummary, GROQ_MODEL } from './ai.provider';
import {
  GROQ_MAX_ESTIMATED_TOKENS,
  GroqQuota,
  nonNegativeInteger,
} from './groq-quota';
import { SummaryContext } from './summary-context.dto';
import {
  officialFacts,
  officialSummary,
  renderSummaryOutput,
  summaryOutputSchema,
  SummaryPeriod,
} from './summary-narrative';

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_PROMPT_VERSION = 'web-v1-metrics-3';
const MAX_COMPLETION_TOKENS = 500;
const systemPrompt = [
  'Selecciona el enfoque de un resumen breve de seguimiento. Devuelve únicamente el objeto JSON del esquema.',
  'Los datos forman un diccionario: cada clave tiene su valor, o un par [valor, tipo de interpretación respaldada].',
  'Las claves g1.p, g1.s, g1.d, g1.f, g1.t y g1.h identifican progreso, estado, días, dificultad, tendencia e historial del primer objetivo.',
  'En metricRefs selecciona de una a tres claves literales del diccionario, sin copiar valores.',
  'En interpretation usa como evidence una clave del diccionario. Si esa clave tiene un tipo respaldado, puedes elegirlo como kind. OVERVIEW es válido con cualquier clave.',
  'Prioriza una tendencia respaldada si existe e incluye el progreso registrado cuando sea pertinente.',
  'Selecciona recommendation entre las opciones del esquema. DEFINE_GOAL es útil sin objetivos. No produzcas texto libre: la aplicación redacta el informe con datos oficiales.',
].join(' ');

export function groqMetrics(context: SummaryContext) {
  return {
    periodDays: context.periodDays,
    totalGoals: context.totalGoals,
    activeGoals: context.activeGoals,
    pausedGoals: context.pausedGoals,
    completedGoals: context.completedGoals,
    cancelledGoals: context.cancelledGoals,
    completionRate: context.completionRate,
    averageProgress: context.averageProgress,
    checkInsLast28Days: context.checkInsLast28Days,
    checkInFrequencyPerWeek: context.checkInFrequencyPerWeek,
    inactiveGoals: context.inactiveGoals,
    // Stable Analytics ordering. Aggregate metrics still cover every goal.
    goals: context.goals.slice(0, 20).map((goal) => ({
      status: goal.status,
      progress: goal.progress,
      trend: goal.trend,
      averageDifficulty: goal.averageDifficulty,
      daysSinceLastCheckIn: goal.daysSinceLastCheckIn,
      insufficientHistory: goal.insufficientHistory,
    })),
  };
}

type Outcome =
  | 'accepted'
  | 'http_error'
  | 'quota_paused'
  | 'request_budget'
  | 'timeout'
  | 'transport_error'
  | 'incomplete_response'
  | 'unexpected_finish'
  | 'invalid_json'
  | 'invalid_schema'
  | 'ungrounded_metric';

export class GroqFailure extends Error {
  constructor(
    readonly reason: Exclude<Outcome, 'accepted'>,
    readonly status?: number,
    readonly rule?: string,
  ) {
    super('No se pudo generar el resumen');
  }
}

function timedOut(error: unknown, signal: AbortSignal) {
  return (
    signal.aborted ||
    (typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'TimeoutError')
  );
}

@Injectable()
export class GroqAiProvider implements AiProvider {
  private readonly logger = new Logger(GroqAiProvider.name);
  private readonly quota = new GroqQuota();
  private readonly outcomes: Partial<Record<Outcome, number>> = {};
  private readonly httpCodes: Record<number, number> = {};
  private attempts = 0;
  private totalLatencyMs = 0;
  private inputTokens = 0;
  private outputTokens = 0;
  private attemptsWithUsage = 0;
  private limits?: ReturnType<GroqQuota['observe']>;

  constructor(private readonly config: ConfigService) {}

  protected request(init: RequestInit) {
    return fetch(GROQ_URL, init);
  }

  private body(facts: ReturnType<typeof officialFacts>) {
    return JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.2,
      reasoning_effort: 'low',
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: JSON.stringify(
            Object.fromEntries(
              [...facts].map(([key, fact]) => [
                key,
                fact.kind ? [fact.value, fact.kind] : fact.value,
              ]),
            ),
          ),
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'summary',
          strict: true,
          schema: summaryOutputSchema,
        },
      },
    });
  }

  estimateTokens(context: SummaryContext, period?: SummaryPeriod) {
    return this.estimateBody(this.body(officialFacts(context, period)));
  }

  private estimateBody(body: string) {
    // Conservative byte-based estimate, including completion and protocol margin.
    return Buffer.byteLength(body) + MAX_COMPLETION_TOKENS + 256;
  }

  isQuotaAvailable(estimatedTokens = GROQ_MAX_ESTIMATED_TOKENS) {
    return this.quota.available(estimatedTokens);
  }

  telemetry() {
    return {
      attempts: this.attempts,
      outcomes: { ...this.outcomes },
      httpCodes: { ...this.httpCodes },
      totalLatencyMs: this.totalLatencyMs,
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      attemptsWithUsage: this.attemptsWithUsage,
      limits: this.limits,
    };
  }

  protected report() {
    this.logger.log(JSON.stringify(this.telemetry()));
  }

  async generateSummary(
    context: SummaryContext,
    period?: SummaryPeriod,
  ): Promise<GeneratedSummary> {
    const model = this.config.getOrThrow<string>('AI_MODEL');
    const key = this.config.getOrThrow<string>('AI_API_KEY');
    if (model !== GROQ_MODEL) throw new GroqFailure('invalid_schema');
    const facts = officialFacts(context, period);
    const body = this.body(facts);
    const estimate = this.estimateBody(body);
    if (estimate > GROQ_MAX_ESTIMATED_TOKENS)
      throw new GroqFailure('request_budget');
    if (!this.quota.reserve(estimate)) throw new GroqFailure('quota_paused');

    let outcome: Outcome = 'transport_error';
    const start = performance.now();
    const signal = AbortSignal.timeout(7000);
    const fail = (
      reason: Exclude<Outcome, 'accepted'>,
      status?: number,
      rule?: string,
    ): never => {
      outcome = reason;
      throw new GroqFailure(reason, status, rule);
    };
    this.attempts++;
    try {
      const response = await this.request({
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body,
      });
      this.httpCodes[response.status] =
        (this.httpCodes[response.status] ?? 0) + 1;
      this.limits = this.quota.observe(response.headers, response.status);
      if (!response.ok) {
        if (response.body) await response.body.cancel().catch(() => undefined);
        return fail(
          'http_error',
          response.status,
          'response.non_success_status',
        );
      }
      const result = (await response.json().catch((error: unknown) => {
        if (timedOut(error, signal)) return fail('timeout', response.status);
        return fail('invalid_json', response.status, 'response.invalid_json');
      })) as {
        model?: string;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
        choices?: { finish_reason?: string; message?: { content?: string } }[];
      } | null;
      const inputTokens = nonNegativeInteger(result?.usage?.prompt_tokens);
      const outputTokens = nonNegativeInteger(result?.usage?.completion_tokens);
      const usage =
        inputTokens !== undefined && outputTokens !== undefined
          ? { inputTokens, outputTokens }
          : undefined;
      if (usage) {
        this.attemptsWithUsage++;
        this.inputTokens += usage.inputTokens;
        this.outputTokens += usage.outputTokens;
      }
      const choice = Array.isArray(result?.choices)
        ? result.choices[0]
        : undefined;
      if (!choice?.finish_reason)
        return fail(
          'incomplete_response',
          response.status,
          'choice.missing_finish',
        );
      if (choice.finish_reason !== 'stop')
        return fail(
          'unexpected_finish',
          response.status,
          'choice.finish_not_stop',
        );
      if (
        typeof choice.message?.content !== 'string' ||
        !choice.message.content
      )
        return fail(
          'incomplete_response',
          response.status,
          'choice.missing_content',
        );
      let decoded: unknown;
      try {
        decoded = JSON.parse(choice.message.content) as unknown;
      } catch {
        return fail('invalid_json', response.status, 'choice.invalid_json');
      }
      if (result?.model !== model)
        return fail(
          'invalid_schema',
          response.status,
          'response.unexpected_model',
        );
      const narrative = renderSummaryOutput(decoded, facts);
      if ('reason' in narrative)
        return fail(narrative.reason, response.status, narrative.rule);
      outcome = 'accepted';
      return {
        provider: 'groq',
        model,
        content: `${officialSummary(context)}\n\n${narrative.text}`,
        ...(usage ? { usage } : {}),
      };
    } catch (error) {
      if (error instanceof GroqFailure) throw error;
      return fail(timedOut(error, signal) ? 'timeout' : 'transport_error');
    } finally {
      this.outcomes[outcome] = (this.outcomes[outcome] ?? 0) + 1;
      this.totalLatencyMs += Math.round(performance.now() - start);
      this.report();
    }
  }
}
