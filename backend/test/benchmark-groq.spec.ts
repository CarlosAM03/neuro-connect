import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const fixtureKey = 'synthetic-benchmark-transport-key';
const mockTransport = `
  let calls = 0;
  globalThis.fetch = async (url, init) => {
    calls++;
    if (calls > 1 || url !== 'https://api.groq.com/openai/v1/chat/completions')
      throw new Error('Unexpected synthetic transport request');
    const request = JSON.parse(init.body);
    const facts = JSON.parse(request.messages[1].content);
    if (facts['g1.p'] !== '75 %' || facts.checkInsLast28Days !== '5')
      throw new Error('Unexpected case');
    return Response.json({
      model: 'openai/gpt-oss-20b',
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({
        metricRefs: ['g1.p'],
        interpretation: { kind: 'DECLINING', evidence: 'g1.t' },
        recommendation: process.env.AI_API_KEY,
      }) } }],
    });
  };
  process.on('exit', () => console.log(JSON.stringify({ fixtureCalls: calls })));
`;

function run(args: string[], overrides: NodeJS.ProcessEnv = {}) {
  return spawnSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '--import',
      `data:text/javascript,${encodeURIComponent(mockTransport)}`,
      'test/benchmark-groq.ts',
      ...args,
    ],
    {
      cwd: resolve(__dirname, '..'),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        ...process.env,
        NODE_OPTIONS: '',
        NODE_ENV: 'test',
        AI_API_KEY: fixtureKey,
        GROQ_FREE_CONFIRMED: 'true',
        GROQ_S04_AUTHORIZED: 'true',
        GROQ_PRECHECK_REMAINING_REQUESTS: '999',
        GROQ_PRECHECK_REMAINING_DAILY_TOKENS: '150000',
        ...overrides,
      },
    },
  );
}

describe('synthetic S04 benchmark CLI', () => {
  it('reports one rejected response and its exact rule only in diagnostic mode', () => {
    const result = run(['--s04', '--diagnostic']);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('"fixtureCalls":1');
    expect(result.stdout).toContain('"attempts":1');
    const diagnostic = JSON.parse(result.stderr) as { rejectedContent: string };
    expect(diagnostic).toMatchObject({
      syntheticDiagnostic: true,
      id: 'S04',
      reason: 'ungrounded_metric',
      rule: 'interpretation.evidence_mismatch',
    });
    expect(JSON.parse(diagnostic.rejectedContent)).toMatchObject({
      interpretation: { kind: 'DECLINING', evidence: 'g1.t' },
      recommendation: '[REDACTED]',
    });
    expect(result.stdout + result.stderr).not.toContain(fixtureKey);
  });

  it('does not print rejected content without the flag', () => {
    const result = run(['--s04']);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('"fixtureCalls":1');
    expect(result.stdout + result.stderr).not.toMatch(
      /rejectedContent|DECLINING|syntheticDiagnostic/,
    );
  });

  it.each([
    {
      args: ['--s04', '--diagnostic'],
      env: {
        GROQ_S04_AUTHORIZED: 'false',
        GROQ_SAMPLE_AUTHORIZED: 'true',
        GROQ_FULL_AUTHORIZED: 'true',
      },
    },
    {
      args: ['--s04', '--diagnostic'],
      env: { GROQ_PRECHECK_REMAINING_REQUESTS: '10' },
    },
    { args: ['--s04', '--diagnostic'], env: { NODE_ENV: 'production' } },
    { args: ['--full', '--diagnostic'], env: { GROQ_FULL_AUTHORIZED: 'true' } },
  ])(
    'blocks unauthorized, unreserved or non-synthetic diagnostic modes (%j)',
    ({ args, env }) => {
      const result = run(args, env);
      expect(result.status).toBe(2);
      expect(result.stdout).toContain('"fixtureCalls":0');
      expect(result.stderr).toContain('EXTERNAL_BLOCKED');
    },
  );
});
