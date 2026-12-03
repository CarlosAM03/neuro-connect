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
  officialSummary,
  SummaryPeriod,
  validateNarrative,
} from './summary-narrative';

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_PROMPT_VERSION = 'web-v1-metrics-2';
const MAX_COMPLETION_TOKENS = 500;
const systemPrompt = [
  'Redacta un resumen breve en español sobre el seguimiento de objetivos con las métricas suministradas.',
  'Usa únicamente esos hechos y las tendencias registradas. No inventes causas, emociones, condiciones ni actividades.',
  'Para mencionar una cifra, fecha o duración incluye una referencia sola en su línea, por ejemplo [[averageProgress]], [[checkInsLast28Days]], [[periodStart]] o [[goal.1.progress]]. Usa los nombres exactos de los datos. Los objetivos se cuentan desde uno. No repitas valores fuera de las referencias.',
  'Usa [[goal.1.trend]] para citar una tendencia de un objetivo con historial suficiente. Si insufficientHistory es true, indica la limitación.',
  'Puedes sugerir un próximo paso general de organización. Evita diagnósticos, medicamentos y tratamientos.',
  'No utilices enlaces ni formato Markdown. Devuelve únicamente el objeto JSON solicitado.',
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
  | 'invalid_text'
  | 'unsafe_text'
  | 'ungrounded_metric';

export class GroqFailure extends Error {
  constructor(
    readonly reason: Exclude<Outcome, 'accepted'>,
    readonly status?: number,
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

  private body(context: SummaryContext, period?: SummaryPeriod) {
    return JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.2,
      reasoning_effort: 'low',
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: JSON.stringify({
            ...groqMetrics(context),
            ...(period
              ? {
                  periodStart: period.start.toISOString().slice(0, 10),
                  periodEnd: period.end.toISOString().slice(0, 10),
                }
              : {}),
          }),
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'summary',
          strict: true,
          schema: {
            type: 'object',
            properties: { summary: { type: 'string' } },
            required: ['summary'],
            additionalProperties: false,
          },
        },
      },
    });
  }

  estimateTokens(context: SummaryContext, period?: SummaryPeriod) {
    // Conservative byte-based estimate, including completion and protocol margin.
    return (
      Buffer.byteLength(this.body(context, period)) +
      MAX_COMPLETION_TOKENS +
      256
    );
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
    const estimate = this.estimateTokens(context, period);
    if (estimate > GROQ_MAX_ESTIMATED_TOKENS)
      throw new GroqFailure('request_budget');
    if (!this.quota.reserve(estimate)) throw new GroqFailure('quota_paused');

    let outcome: Outcome = 'transport_error';
    const start = performance.now();
    const signal = AbortSignal.timeout(7000);
    const fail = (
      reason: Exclude<Outcome, 'accepted'>,
      status?: number,
    ): never => {
      outcome = reason;
      throw new GroqFailure(reason, status);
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
        body: this.body(context, period),
      });
      this.httpCodes[response.status] =
        (this.httpCodes[response.status] ?? 0) + 1;
      this.limits = this.quota.observe(response.headers, response.status);
      if (!response.ok) {
        if (response.body) await response.body.cancel().catch(() => undefined);
        return fail('http_error', response.status);
      }
      const result = (await response.json().catch((error: unknown) => {
        if (timedOut(error, signal)) return fail('timeout', response.status);
        return fail('invalid_json', response.status);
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
        return fail('incomplete_response', response.status);
      if (choice.finish_reason !== 'stop')
        return fail('unexpected_finish', response.status);
      if (
        typeof choice.message?.content !== 'string' ||
        !choice.message.content
      )
        return fail('incomplete_response', response.status);
      let decoded: { summary?: unknown } | null;
      try {
        decoded = JSON.parse(choice.message.content) as {
          summary?: unknown;
        } | null;
      } catch {
        return fail('invalid_json', response.status);
      }
      if (
        result?.model !== model ||
        typeof decoded?.summary !== 'string' ||
        Object.keys(decoded).length !== 1
      )
        return fail('invalid_schema', response.status);
      const narrative = validateNarrative(decoded.summary, context, period);
      if ('reason' in narrative) return fail(narrative.reason, response.status);
      outcome = 'accepted';
      return {
        provider: 'groq',
        model,
        content: `${officialSummary(context)}\n\nInterpretación generada por IA\n${narrative.text}`,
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
