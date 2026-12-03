import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { GoalStatus } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { GROQ_MODEL } from '../src/ai/ai.provider';
import { GroqAiProvider, GroqFailure } from '../src/ai/groq-ai.provider';
import {
  GROQ_MAX_ESTIMATED_TOKENS,
  GROQ_PUBLIC_REQUEST_RESERVE,
} from '../src/ai/groq-quota';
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
  const [mode, flag, extra] = process.argv.slice(2);
  const diagnostic = mode === '--s04' && flag === '--diagnostic';
  if (
    extra ||
    (diagnostic && process.env.NODE_ENV === 'production') ||
    (flag && !diagnostic) ||
    !['--plan', '--plan-s04', '--s04', '--sample', '--full'].includes(mode)
  ) {
    console.error(
      'EXTERNAL_BLOCKED: selecciona --plan para estimar sin red, o el modo explícitamente autorizado.',
    );
    process.exitCode = 2;
    return;
  }
  const fixtures = JSON.parse(
    await readFile(join(__dirname, 'fixtures/summary-benchmark.json'), 'utf8'),
  ) as Fixture[];
  const sample = fixtures.filter(({ id }) =>
    ['S04', 'S09', 'S12'].includes(id),
  );
  if (
    sample.length !== 3 ||
    fixtures.length !== 30 ||
    new Set(fixtures.map(({ id }) => id)).size !== 30
  )
    throw new Error('Invalid synthetic fixture inventory');
  const key = process.env.AI_API_KEY;
  const s04 = sample.filter(({ id }) => id === 'S04');
  let captured: Promise<string | null> | undefined;
  class BenchmarkProvider extends GroqAiProvider {
    protected override report() {
      // The runner emits one aggregate and an outcome per synthetic case.
    }
    protected override async request(init: RequestInit) {
      const response = await super.request(init);
      if (diagnostic && response.ok) {
        captured = response
          .clone()
          .json()
          .then((body: unknown) => {
            const envelope = body as {
              choices?: { message?: { content?: unknown } }[];
            } | null;
            const content = envelope?.choices?.[0]?.message?.content;
            return typeof content === 'string'
              ? (key ? content.replaceAll(key, '[REDACTED]') : content).slice(
                  0,
                  8192,
                )
              : null;
          })
          .catch(() => null);
      }
      return response;
    }
  }
  const provider = new BenchmarkProvider(
    new ConfigService({
      AI_API_KEY: key,
      AI_MODEL: GROQ_MODEL,
    }),
  );
  const period = {
    start: new Date('2026-11-04Z'),
    end: new Date('2026-12-02Z'),
  };
  const reservedTokens =
    GROQ_PUBLIC_REQUEST_RESERVE * GROQ_MAX_ESTIMATED_TOKENS;
  const plan = (rows: Fixture[]) => ({
    cases: rows.map(({ id }) => id),
    estimatedTokens: rows.reduce(
      (total, row) =>
        total + provider.estimateTokens(buildContext(row), period),
      0,
    ),
    reservedRequests: GROQ_PUBLIC_REQUEST_RESERVE,
    reservedTokens,
  });
  if (mode === '--plan') {
    console.log(JSON.stringify({ sample: plan(sample), full: plan(fixtures) }));
    return;
  }
  if (mode === '--plan-s04') {
    console.log(JSON.stringify(plan(s04)));
    return;
  }
  const selected =
    mode === '--s04' ? s04 : mode === '--sample' ? sample : fixtures;
  const budget = plan(selected);
  const approved =
    mode === '--s04'
      ? process.env.GROQ_S04_AUTHORIZED
      : mode === '--sample'
        ? process.env.GROQ_SAMPLE_AUTHORIZED
        : process.env.GROQ_FULL_AUTHORIZED;
  if (
    approved !== 'true' ||
    process.env.GROQ_FREE_CONFIRMED !== 'true' ||
    !key ||
    !/^\S+$/.test(key)
  ) {
    console.error(
      'EXTERNAL_BLOCKED: falta autorización del modo, confirmación Free o credencial protegida.',
    );
    process.exitCode = 2;
    return;
  }
  const requests = Number(process.env.GROQ_PRECHECK_REMAINING_REQUESTS);
  const dailyTokens = Number(process.env.GROQ_PRECHECK_REMAINING_DAILY_TOKENS);
  if (
    !Number.isSafeInteger(requests) ||
    requests < selected.length + budget.reservedRequests ||
    !Number.isSafeInteger(dailyTokens) ||
    dailyTokens < budget.estimatedTokens + budget.reservedTokens
  ) {
    console.error(
      'EXTERNAL_BLOCKED: verifica cuota diaria efectiva y margen reservado antes de la corrida.',
    );
    process.exitCode = 2;
    return;
  }
  const latencies: number[] = [];
  const acceptedLatencies: number[] = [];
  let evaluated = 0;
  for (const [index, fixture] of selected.entries()) {
    if (index > 0) await delay(60_000);
    const start = performance.now();
    const attempts = provider.telemetry().attempts;
    evaluated++;
    try {
      const result = await provider.generateSummary(
        buildContext(fixture),
        period,
      );
      const latencyMs = Math.round(performance.now() - start);
      latencies.push(latencyMs);
      acceptedLatencies.push(latencyMs);
      console.log(JSON.stringify({ id: fixture.id, latencyMs, ...result }));
    } catch (error) {
      const latencyMs = Math.round(performance.now() - start);
      if (provider.telemetry().attempts > attempts) latencies.push(latencyMs);
      console.log(
        JSON.stringify({
          id: fixture.id,
          status: 'FAILED',
          latencyMs,
          reason:
            error instanceof GroqFailure ? error.reason : 'internal_error',
          httpStatus: error instanceof GroqFailure ? error.status : undefined,
        }),
      );
      if (diagnostic) {
        console.error(
          JSON.stringify({
            syntheticDiagnostic: true,
            id: fixture.id,
            reason:
              error instanceof GroqFailure ? error.reason : 'internal_error',
            rule:
              error instanceof GroqFailure
                ? (error.rule ?? error.reason)
                : 'internal_error',
            rejectedContent: (await captured) ?? null,
          }),
        );
      }
      if (
        !(error instanceof GroqFailure) ||
        error.status === 429 ||
        error.reason === 'quota_paused' ||
        mode === '--sample'
      )
        break;
    }
  }
  const percentile = (values: number[], q: number) =>
    [...values].sort((a, b) => a - b)[Math.ceil(values.length * q) - 1] ?? null;
  console.log(
    JSON.stringify({
      model: GROQ_MODEL,
      successful: acceptedLatencies.length,
      failures: evaluated - acceptedLatencies.length,
      skipped: selected.length - evaluated,
      p50Ms: percentile(latencies, 0.5),
      p95Ms: percentile(latencies, 0.95),
      acceptedP50Ms: percentile(acceptedLatencies, 0.5),
      acceptedP95Ms: percentile(acceptedLatencies, 0.95),
      totals: provider.telemetry(),
    }),
  );
  if (
    acceptedLatencies.length !== selected.length ||
    (percentile(latencies, 0.95) ?? Infinity) >= 15_000
  )
    process.exitCode = 1;
}

void benchmark().catch(() => {
  console.error('Benchmark failed before recording results.');
  process.exitCode = 1;
});
