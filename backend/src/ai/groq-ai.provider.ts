import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeout as delay } from 'node:timers/promises';
import { AiProvider, GeneratedSummary, GROQ_MODEL } from './ai.provider';
import { SummaryContext } from './summary-context.dto';

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_PROMPT_VERSION = 'web-v1-metrics-1';
const systemPrompt = [
  'Redacta un resumen breve en español sobre el seguimiento de objetivos con las métricas suministradas.',
  'Usa únicamente esos hechos y las tendencias registradas. No uses cifras ni inventes causas, emociones o acciones.',
  'Si los datos son insuficientes, indícalo. Cancelado conserva su historia y no significa fracaso.',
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

function validatedText(value: unknown) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (
    !text ||
    text.length > 1600 ||
    /[\p{N}<>@%]|https?:|\b(?:diagnostic\w*|diagnóstic\w*|medicamento\w*|tratamiento\w*|trastorno\w*)\b/iu.test(
      text,
    )
  )
    return null;
  return text;
}

@Injectable()
export class GroqAiProvider implements AiProvider {
  constructor(private readonly config: ConfigService) {}

  protected request(init: RequestInit) {
    return fetch(GROQ_URL, init);
  }

  async generateSummary(context: SummaryContext): Promise<GeneratedSummary> {
    const model = this.config.getOrThrow<string>('AI_MODEL');
    const key = this.config.getOrThrow<string>('AI_API_KEY');
    if (model !== GROQ_MODEL) throw new ServiceUnavailableException();
    const body = JSON.stringify({
      model,
      temperature: 0.2,
      reasoning_effort: 'low',
      max_completion_tokens: 500,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(groqMetrics(context)) },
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
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await this.request({
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(7000),
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body,
      }).catch(() => null);
      if (response?.ok) {
        try {
          const result = (await response.json()) as {
            model?: string;
            usage?: { prompt_tokens?: number; completion_tokens?: number };
            choices?: {
              finish_reason?: string;
              message?: { content?: string };
            }[];
          };
          const choice = result?.choices?.[0];
          const decoded = JSON.parse(choice?.message?.content ?? '') as {
            summary?: unknown;
          } | null;
          const narrative = validatedText(decoded?.summary);
          if (
            result.model === model &&
            choice?.finish_reason === 'stop' &&
            narrative
          ) {
            const metrics = `Objetivos registrados: ${context.totalGoals}. Completados: ${context.completedGoals}. Seguimientos de los últimos ${context.periodDays} días: ${context.checkInsLast28Days}.`;
            const limits =
              context.totalGoals === 0 ||
              context.goals.some((goal) => goal.insufficientHistory)
                ? ' Los datos disponibles son insuficientes para concluir tendencias en todos los objetivos.'
                : '';
            const { prompt_tokens: inputTokens, completion_tokens: outputTokens } =
              result.usage ?? {};
            return {
              provider: 'groq',
              model,
              content: `${metrics}${limits}\n\n${narrative}`,
              ...(typeof inputTokens === 'number' && typeof outputTokens === 'number' &&
              Number.isInteger(inputTokens) && Number.isInteger(outputTokens) &&
              inputTokens >= 0 && outputTokens >= 0
                ? { usage: { inputTokens, outputTokens } }
                : {}),
            };
          }
        } catch {
          // Provider payloads never reach the HTTP response or logs.
        }
        break;
      }
      if (response?.body) await response.body.cancel().catch(() => undefined);
      if (response && response.status !== 408 && response.status < 500) break;
      if (attempt === 0) await delay(250);
    }
    throw new ServiceUnavailableException('No se pudo generar el resumen');
  }
}
