import { SummaryContext } from './summary-context.dto';
export interface GeneratedSummary {
  content: string;
  provider: string;
  model: string;
  usage?: { inputTokens: number; outputTokens: number };
}
export interface AiProvider {
  generateSummary(context: SummaryContext): Promise<GeneratedSummary>;
}
export const AI_PROVIDER = Symbol('AI_PROVIDER');
export const GROQ_MODEL = 'openai/gpt-oss-20b';
