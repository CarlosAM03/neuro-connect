import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/bootstrap';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  AI_PROVIDER,
  GeneratedSummary,
  GROQ_MODEL,
} from '../../src/ai/ai.provider';
import { GroqFailure } from '../../src/ai/groq-ai.provider';

describe('Summary lifecycle and delegated reads on synthetic PostgreSQL fixtures', () => {
  let app: INestApplication, db: PrismaService, relation: string;
  const users: string[] = [],
    tokens: string[] = [],
    summaries: string[] = [];
  const emails = ['a', 'b', 'c', 'd'].map(
    (x) => `summary-${x}-${randomUUID()}@example.com`,
  );
  const http = () => request(app.getHttpServer());
  const header = (i = 0) => ({ Authorization: `Bearer ${tokens[i]}` });
  const ownerPath = '/api/v1/ai/summaries';
  const shared = () => `/api/v1/support-network/owners/${users[0]}/summaries`;
  const generateSummary = jest.fn<Promise<GeneratedSummary>, []>();
  const consent = { syntheticDataConfirmed: true };
  const result = {
    provider: 'groq',
    model: GROQ_MODEL,
    content: 'Respuesta de proveedor simulado para test aislado.',
  };
  async function register(email: string) {
    const user = await http()
      .post('/api/v1/auth/register')
      .send({
        email,
        displayName: 'Synthetic fixture',
        password: 'synthetic-test-only-2026',
      })
      .expect(201);
    users.push(user.body.id);
    const login = await http()
      .post('/api/v1/auth/login')
      .send({
        email,
        password: 'synthetic-test-only-2026',
      })
      .expect(200);
    tokens.push(login.body.accessToken);
  }

  async function goalWithHistory(owner: number, progressValues = [10, 20]) {
    const goal = await http()
      .post('/api/v1/goals')
      .set(header(owner))
      .send({ title: 'Seguimiento ficticio, no enviar a Groq' })
      .expect(201);
    for (const progress of progressValues)
      await http()
        .post(`/api/v1/goals/${goal.body.id}/check-ins`)
        .set(header(owner))
        .send({
          progress,
          difficulty: 2,
          completion: 'PARTIAL',
          notes: 'NOTA_SINTETICA',
        })
        .expect(201);
    return goal.body.id as string;
  }
  beforeAll(async () => {
    if (process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL)
      throw new Error('Separate test DB required');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AI_PROVIDER)
      .useValue({ generateSummary })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
    for (const email of emails.slice(0, 3)) await register(email);
    for (const status of ['COMPLETED', 'PENDING', 'FAILED'] as const) {
      const row = await db.aISummary.create({
        data: {
          userId: users[0],
          periodStart: new Date('2026-10-01Z'),
          periodEnd: new Date('2026-10-29Z'),
          inputSnapshot: { notes: 'PRIVATE_SNAPSHOT' },
          provider: 'TEST_PROVIDER',
          model: 'TEST_MODEL',
          status,
          content:
            status === 'COMPLETED'
              ? 'SYNTHETIC TEST FIXTURE — not real AI'
              : null,
        },
      });
      summaries.push(row.id);
    }
    relation = (
      await http()
        .post('/api/v1/support-network/relationships')
        .set(header())
        .send({
          supporterEmail: emails[1],
          canViewGoals: true,
          canViewProgress: false,
          canViewSummaries: true,
        })
        .expect(201)
    ).body.id;
  });
  afterAll(async () => {
    if (db) await db.user.deleteMany({ where: { email: { in: emails } } });
    if (app) await app.close();
  });
  it('requires JWT for owner, delegated reads and unavailable generation', async () => {
    await http().get(ownerPath).expect(401);
    await http().get(shared()).expect(401);
    await http().post(ownerPath).send({}).expect(401);
    await http().get(`${ownerPath}/availability`).expect(401);
  });
  it('owner sees their lifecycle history with a strict projection and isolated detail', async () => {
    const list = (await http().get(ownerPath).set(header()).expect(200)).body;
    expect(list).toHaveLength(3);
    for (const row of list)
      expect(Object.keys(row).sort()).toEqual(
        [
          'id',
          'periodStart',
          'periodEnd',
          'content',
          'status',
          'createdAt',
        ].sort(),
      );
    expect(JSON.stringify(list)).not.toMatch(
      /PRIVATE_SNAPSHOT|TEST_PROVIDER|TEST_MODEL|userId|inputSnapshot/,
    );
    await http().get(`${ownerPath}/${summaries[0]}`).set(header()).expect(200);
    await http().get(`${ownerPath}/${summaries[0]}`).set(header(1)).expect(404);
    expect(
      (
        await http()
          .get(`${ownerPath}?userId=${users[0]}`)
          .set(header(2))
          .expect(200)
      ).body,
    ).toEqual([]);
  });
  it('delegates only COMPLETED and hides pending/failed, snapshots and strangers', async () => {
    const list = (await http().get(shared()).set(header(1)).expect(200)).body;
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(summaries[0]);
    expect(JSON.stringify(list)).not.toMatch(
      /PRIVATE_SNAPSHOT|TEST_PROVIDER|TEST_MODEL|inputSnapshot|userId/,
    );
    await http().get(`${shared()}/${summaries[0]}`).set(header(1)).expect(200);
    for (const id of summaries.slice(1))
      await http().get(`${shared()}/${id}`).set(header(1)).expect(404);
    await http().get(shared()).set(header(2)).expect(404);
    await http().get(`${shared()}/${summaries[0]}`).set(header(2)).expect(404);
  });
  it('permission removal, expiry and revocation deny list and deep link on the next request', async () => {
    for (const data of [
      { canViewSummaries: false },
      { canViewSummaries: true, expiresAt: new Date(0) },
      { expiresAt: null, revokedAt: new Date() },
    ]) {
      await db.supportRelationship.update({ where: { id: relation }, data });
      await http().get(shared()).set(header(1)).expect(404);
      await http()
        .get(`${shared()}/${summaries[0]}`)
        .set(header(1))
        .expect(404);
    }
    await http()
      .post(`/api/v1/support-network/relationships/${relation}/reactivate`)
      .set(header())
      .send({
        canViewGoals: true,
        canViewProgress: false,
        canViewSummaries: true,
        expiresAt: null,
      })
      .expect(200);
    expect(
      (await http().get(shared()).set(header(1)).expect(200)).body,
    ).toHaveLength(1);
  });
  it('generation is unavailable without inserting a pending row', async () => {
    const before = await db.aISummary.count({ where: { userId: users[0] } });
    await http().post(ownerPath).set(header()).send({}).expect(400);
    await http()
      .post(ownerPath)
      .set(header())
      .send({ syntheticDataConfirmed: true })
      .expect(503);
    expect(await db.aISummary.count({ where: { userId: users[0] } })).toBe(
      before,
    );
  });

  it('serializes generation across requests and persists the minimized snapshot', async () => {
    const config = app.get(ConfigService);
    const get = config.get.bind(config);
    let dailyLimit = 25;
    jest.spyOn(config, 'get').mockImplementation((key: string) => {
      if (key === 'AI_PROVIDER') return 'groq';
      if (key === 'AI_GROQ_RPD') return dailyLimit;
      return get(key);
    });
    await register(emails[3]);
    await http()
      .get(`${ownerPath}/availability`)
      .set(header())
      .expect(200, { available: true });
    await http()
      .get(`${ownerPath}/availability`)
      .set(header(3))
      .expect(200, { available: true });
    const withoutGoals = await http()
      .post(ownerPath)
      .set(header(3))
      .send(consent)
      .expect(201);
    expect(withoutGoals.body.content).toContain(
      'Reporte de seguimiento sin IA',
    );
    const reusedFallback = await http()
      .post(ownerPath)
      .set(header(3))
      .send(consent)
      .expect(201);
    expect(reusedFallback.body.id).toBe(withoutGoals.body.id);
    expect(
      await db.aISummary.findUniqueOrThrow({
        where: { id: withoutGoals.body.id },
      }),
    ).toMatchObject({
      provider: 'deterministic',
      model: null,
      status: 'COMPLETED',
    });
    await http()
      .get(`${ownerPath}/${withoutGoals.body.id}`)
      .set(header())
      .expect(404);
    await http()
      .post(ownerPath)
      .set(header(1))
      .send({ ...consent, ownerId: users[0] })
      .expect(400);
    await http()
      .post(ownerPath)
      .set(header())
      .send({ syntheticDataConfirmed: false })
      .expect(400);
    await db.aISummary.update({
      where: { id: summaries[1] },
      data: { createdAt: new Date(0) },
    });
    const ownerGoal = await goalWithHistory(0);
    await goalWithHistory(3);
    await db.aISummary.update({
      where: { id: withoutGoals.body.id },
      data: { createdAt: new Date(0) },
    });
    expect(generateSummary).not.toHaveBeenCalled();
    await goalWithHistory(1, [10]);
    const insufficient = await http()
      .post(ownerPath)
      .set(header(1))
      .send(consent)
      .expect(201);
    expect(insufficient.body.content).toContain('sin historial suficiente');
    expect(generateSummary).not.toHaveBeenCalled();

    let finish!: (summary: GeneratedSummary) => void;
    let entered!: () => void;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    generateSummary.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
          entered();
        }),
    );
    const apiResponse = http()
      .post(ownerPath)
      .set(header())
      .send(consent)
      .then((response) => response);
    await Promise.race([
      started,
      apiResponse.then((response) => {
        throw new Error(
          `Generation returned ${response.status} before provider dispatch`,
        );
      }),
    ]);
    let pendingId: string;
    try {
      const row = await db.aISummary.findFirstOrThrow({
        where: { userId: users[0], provider: 'groq', status: 'PENDING' },
      });
      pendingId = row.id;
      expect(row.inputSnapshot).toMatchObject({
        promptVersion: 'web-v1-metrics-3',
        metrics: {
          totalGoals: 1,
          goals: [{ progress: 20, insufficientHistory: false }],
        },
      });
      expect(JSON.stringify(row.inputSnapshot)).not.toMatch(
        /Seguimiento ficticio|NOTA_SINTETICA|example.com/,
      );
      expect(row.content).toBeNull();
      await http().post(ownerPath).set(header()).send(consent).expect(409);
      await http().post(ownerPath).set(header(3)).send(consent).expect(429);
      await http().get(`${shared()}/${pendingId}`).set(header(1)).expect(404);
    } finally {
      finish(result);
      await apiResponse;
    }
    const response = await apiResponse;
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: pendingId,
      status: 'COMPLETED',
      content: result.content,
    });
    expect(response.body).not.toHaveProperty('inputSnapshot');
    expect(generateSummary).toHaveBeenCalledTimes(1);
    await http().get(`${ownerPath}/${pendingId}`).set(header()).expect(200);
    const reused = await http()
      .post(ownerPath)
      .set(header())
      .send(consent)
      .expect(201);
    expect(reused.body.id).toBe(pendingId);
    expect(generateSummary).toHaveBeenCalledTimes(1);
    await http()
      .post('/api/v1/goals')
      .set(header())
      .send({ title: 'Otro objetivo ficticio' })
      .expect(201);
    await http().post(ownerPath).set(header()).send(consent).expect(429);
    await db.aISummary.update({
      where: { id: pendingId },
      data: { createdAt: new Date(Date.now() - 61_000) },
    });
    dailyLimit = 1;
    await http().post(ownerPath).set(header(3)).send(consent).expect(429);
    dailyLimit = 25;
    generateSummary.mockResolvedValueOnce(result);
    const newOwner = await http()
      .post(ownerPath)
      .set(header(3))
      .send(consent)
      .expect(201);
    expect(newOwner.body.status).toBe('COMPLETED');
    expect(newOwner.body.id).not.toBe(pendingId);
    await http().get(`${ownerPath}/${pendingId}`).set(header(3)).expect(404);
    await http()
      .get(`${ownerPath}/${newOwner.body.id}`)
      .set(header())
      .expect(404);
    const newHistory = await http().get(ownerPath).set(header(3)).expect(200);
    expect(newHistory.body).toHaveLength(2);

    const support = '/api/v1/support-network';
    const relationship = `${support}/relationships/${relation}`;
    const progressRoute = `${support}/owners/${users[0]}/goals`;
    await http()
      .post('/api/v1/goals')
      .set(header(1))
      .send({ title: 'Actividad ficticia B' })
      .expect(201);
    await http()
      .patch(relationship)
      .set(header())
      .send({ canViewSummaries: false, canViewProgress: true })
      .expect(200);
    await http()
      .get(`${progressRoute}/${ownerGoal}/progress`)
      .set(header(1))
      .expect(200);
    await http().get(`${shared()}/${pendingId}`).set(header(1)).expect(404);
    await http()
      .patch(relationship)
      .set(header())
      .send({ canViewSummaries: true })
      .expect(200);
    await http()
      .get(`${shared()}/${pendingId}`)
      .set(header(1))
      .expect('Cache-Control', 'no-store')
      .expect(200);
    await http().get(`${shared()}/${pendingId}`).set(header(2)).expect(404);
    await http().post(shared()).set(header(1)).send(consent).expect(404);
    await http().post(`${relationship}/revoke`).set(header()).expect(200);
    await http().get(`${shared()}/${pendingId}`).set(header(1)).expect(404);
    await http()
      .get(`${progressRoute}/${ownerGoal}`)
      .set(header(1))
      .expect(404);
    const audit = await db.auditEvent.findMany({
      where: { ownerId: users[0], entityId: relation },
    });
    expect(audit.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        'SUPPORT_PERMISSIONS_UPDATED',
        'SUPPORT_RELATIONSHIP_REVOKED',
      ]),
    );
  });

  it('clears stale jobs and records a sanitized FAILED when the provider fails', async () => {
    const where = { userId: users[0], provider: 'groq' };
    await db.aISummary.updateMany({
      where: { provider: 'groq', userId: { in: users } },
      data: { createdAt: new Date(0) },
    });
    const stale = await db.aISummary.create({
      data: {
        ...where,
        model: GROQ_MODEL,
        status: 'PENDING',
        createdAt: new Date(0),
        periodStart: new Date(0),
        periodEnd: new Date(0),
        inputSnapshot: {},
      },
    });
    await http().get(ownerPath).set(header()).expect(200);
    expect(
      await db.aISummary.findUniqueOrThrow({ where: { id: stale.id } }),
    ).toMatchObject({ status: 'FAILED', content: null });
    generateSummary.mockRejectedValueOnce(new Error('PRIVATE_UPSTREAM_BODY'));
    const failure = await http()
      .post(ownerPath)
      .set(header())
      .send(consent)
      .expect(503);
    expect(JSON.stringify(failure.body)).not.toContain('PRIVATE_UPSTREAM_BODY');
    const row = await db.aISummary.findFirstOrThrow({
      where,
      orderBy: { createdAt: 'desc' },
    });
    expect(row).toMatchObject({
      status: 'FAILED',
      content: null,
      model: GROQ_MODEL,
    });
    await http().get(`${shared()}/${row.id}`).set(header(1)).expect(404);
  });

  it('returns a failed attempt for unsafe generation while the module stays available', async () => {
    await db.aISummary.updateMany({
      where: { provider: 'groq', userId: { in: users } },
      data: { createdAt: new Date(0) },
    });
    generateSummary.mockRejectedValueOnce(
      new GroqFailure('invalid_schema', 200, 'recommendation.unknown_choice'),
    );
    const attempt = await http()
      .post(ownerPath)
      .set(header())
      .send(consent)
      .expect(201);
    expect(attempt.body).toMatchObject({ status: 'FAILED', content: null });
    await http()
      .get(`${ownerPath}/availability`)
      .set(header())
      .expect(200, { available: true });
    await http()
      .get(`${shared()}/${attempt.body.id}`)
      .set(header(1))
      .expect(404);
  });
});
