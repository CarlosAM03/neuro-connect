import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { GoalStatus } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { GROQ_MODEL } from '../src/ai/ai.provider';
import { GroqAiProvider } from '../src/ai/groq-ai.provider';
import {
  GoalSummaryContext,
  SummaryContext,
} from '../src/ai/summary-context.dto';

type Fixture = Pick<
  GoalSummaryContext,
  'title' | 'status' | 'progress' | 'trend' | 'insufficientHistory'
> & {
  id: string;
  checkIns: number;
  extraGoal: boolean;
  noGoals: boolean;
};

function buildContext(fixture: Fixture): SummaryContext {
  const goals: GoalSummaryContext[] = fixture.noGoals
    ? []
    : [
        {
          title: fixture.title,
          status: fixture.status,
          progress: fixture.progress,
          trend: fixture.trend,
          insufficientHistory: fixture.insufficientHistory,
          averageDifficulty: fixture.checkIns ? 2 : null,
          daysSinceLastCheckIn: fixture.checkIns ? 2 : null,
        },
      ];
  if (fixture.extraGoal)
    goals.push({
      ...goals[0],
      title: 'Otra actividad ficticia',
      status: 'PAUSED',
      progress: 30,
    });
  const count = (status: GoalStatus) =>
    goals.filter((goal) => goal.status === status).length;
  const tracked = goals.filter((goal) => goal.status !== 'CANCELLED');
  return {
    periodDays: 28,
    totalGoals: goals.length,
    activeGoals: count('ACTIVE'),
    pausedGoals: count('PAUSED'),
    completedGoals: count('COMPLETED'),
    cancelledGoals: count('CANCELLED'),
    completionRate: tracked.length
      ? (100 * count('COMPLETED')) / tracked.length
      : 0,
    averageProgress: tracked.length
      ? tracked.reduce((sum, goal) => sum + goal.progress, 0) / tracked.length
      : 0,
    checkInsLast28Days: fixture.checkIns,
    checkInFrequencyPerWeek: fixture.checkIns / 4,
    inactiveGoals: goals.filter((goal) => goal.trend === 'INACTIVE').length,
    goals,
  };
}

async function benchmark() {
  const key = process.env.AI_API_KEY;
  if (
    process.env.GROQ_FREE_CONFIRMED !== 'true' ||
    !key ||
    !/^\S+$/.test(key)
  ) {
    console.error(
      'EXTERNAL_BLOCKED: confirma Groq Free y configura AI_API_KEY por un canal seguro.',
    );
    process.exitCode = 2;
    return;
  }
  const fixtures = JSON.parse(
    await readFile(join(__dirname, 'fixtures/summary-benchmark.json'), 'utf8'),
  ) as Fixture[];
  const provider = new GroqAiProvider(
    new ConfigService({
      AI_API_KEY: key,
      AI_MODEL: GROQ_MODEL,
    }),
  );
  const latencies: number[] = [];
  let failures = 0;
  for (const [index, fixture] of fixtures.entries()) {
    if (index > 0) await delay(6000);
    const start = performance.now();
    try {
      const result = await provider.generateSummary(buildContext(fixture));
      const latencyMs = Math.round(performance.now() - start);
      latencies.push(latencyMs);
      console.log(JSON.stringify({ id: fixture.id, latencyMs, ...result }));
    } catch {
      failures++;
      console.log(
        JSON.stringify({
          id: fixture.id,
          status: 'FAILED',
          latencyMs: Math.round(performance.now() - start),
        }),
      );
    }
  }
  latencies.sort((a, b) => a - b);
  const percentile = (q: number) =>
    latencies[Math.ceil(latencies.length * q) - 1] ?? null;
  console.log(
    JSON.stringify({
      model: GROQ_MODEL,
      successful: latencies.length,
      failures,
      p50Ms: percentile(0.5),
      p95Ms: percentile(0.95),
    }),
  );
  if (failures || (percentile(0.95) ?? Infinity) >= 15_000)
    process.exitCode = 1;
}

void benchmark().catch(() => {
  console.error('Benchmark failed before recording results.');
  process.exitCode = 1;
});
