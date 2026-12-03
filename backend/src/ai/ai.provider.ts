import { SummaryContext } from './summary-context.dto';
import type { SummaryPeriod } from './summary-narrative';
export interface GeneratedSummary {
  content: string;
  provider: string;
  model: string;
  usage?: { inputTokens: number; outputTokens: number };
}
export interface AiProvider {
  generateSummary(
    context: SummaryContext,
    period?: SummaryPeriod,
  ): Promise<GeneratedSummary>;
  estimateTokens?(context: SummaryContext, period?: SummaryPeriod): number;
  isQuotaAvailable?(estimatedTokens?: number): boolean;
}
export const AI_PROVIDER = Symbol('AI_PROVIDER');
export const GROQ_MODEL = 'openai/gpt-oss-20b';
