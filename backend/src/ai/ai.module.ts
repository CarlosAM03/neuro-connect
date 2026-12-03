import { Module, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalyticsModule } from '../analytics/analytics.module';
import { AI_PROVIDER } from './ai.provider';
import { AiController } from './ai.controller';
import { AiSummaryService } from './ai-summary.service';
import { MockAiProvider } from './mock-ai.provider';
import { GroqAiProvider } from './groq-ai.provider';
import { PromptBuilder } from './prompt.builder';
import { SummaryContextBuilder } from './summary-context.builder';
import { SummaryReadController } from './summary-read.controller';

@Module({
  imports: [AnalyticsModule],
  controllers: [AiController, SummaryReadController],
  providers: [
    SummaryContextBuilder,
    PromptBuilder,
    MockAiProvider,
    GroqAiProvider,
    {
      provide: AI_PROVIDER,
      inject: [ConfigService, GroqAiProvider, MockAiProvider],
      useFactory: (
        config: ConfigService,
        groq: GroqAiProvider,
        mock: MockAiProvider,
      ) => {
        switch (config.get('AI_PROVIDER')) {
          case 'groq':
            return groq;
          case 'mock':
            return mock;
          default:
            return {
              generateSummary: () =>
                Promise.reject(new ServiceUnavailableException()),
            };
        }
      },
    },
    AiSummaryService,
  ],
  exports: [AiSummaryService],
})
export class AiModule {}
