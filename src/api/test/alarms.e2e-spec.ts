import { bearer, createTestApp, register, resetDb, TestContext } from './helpers';

describe('Alarms (integration)', () => {
  let ctx: TestContext;
  let token: string;
  let missionId: string;

  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    token = (await register(ctx, 'ana@example.com')).token;
    missionId = (await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'math' } })).id;
  });
  afterAll(async () => ctx.app.close());

  const body = (over: Record<string, unknown> = {}) => ({ alarmTime: '06:30', weekdays: [1, 2, 3, 4, 5], missionIds: [missionId], ...over });

  it('M1: creates an alarm with a time, weekdays and a mission (201)', async () => {
    const res = await ctx.http().post('/api/alarms').set(bearer(token)).send(body()).expect(201);
    expect(res.body).toMatchObject({ alarmTime: '06:30', weekdays: [1, 2, 3, 4, 5], enabled: true, escalationMinutes: 10, missionIds: [missionId] });
  });

  it('M1: rejects an alarm with no mission, a bad time, or bad weekdays (422)', async () => {
    const post = (b: object) => ctx.http().post('/api/alarms').set(bearer(token)).send(b);
    await post(body({ missionIds: [] })).expect(422);
    await post(body({ alarmTime: '25:99' })).expect(422);
    await post(body({ weekdays: [0, 8] })).expect(422);
    await post(body({ weekdays: [] })).expect(422);
    await post(body({ missionIds: ['11111111-1111-4111-8111-111111111111'] })).expect(422); // unknown mission
  });

  it('M2: lists my alarms in pages', async () => {
    for (const t of ['05:00', '06:00', '07:00']) await ctx.http().post('/api/alarms').set(bearer(token)).send(body({ alarmTime: t })).expect(201);
    const p1 = await ctx.http().get('/api/alarms?page=1&pageSize=2').set(bearer(token)).expect(200);
    expect(p1.body).toMatchObject({ page: 1, pageSize: 2, total: 3 });
    expect(p1.body.items.map((a: { alarmTime: string }) => a.alarmTime)).toEqual(['05:00', '06:00']);
    const p2 = await ctx.http().get('/api/alarms?page=2&pageSize=2').set(bearer(token)).expect(200);
    expect(p2.body.items).toHaveLength(1);
    await ctx.http().get('/api/alarms?page=0').set(bearer(token)).expect(422);
    await ctx.http().get('/api/alarms?pageSize=1000').set(bearer(token)).expect(422);
  });

  it('M3: edits and deletes an alarm', async () => {
    const { body: alarm } = await ctx.http().post('/api/alarms').set(bearer(token)).send(body()).expect(201);
    const edited = await ctx.http().patch(`/api/alarms/${alarm.id}`).set(bearer(token)).send({ alarmTime: '07:15', enabled: false }).expect(200);
    expect(edited.body).toMatchObject({ alarmTime: '07:15', enabled: false, weekdays: [1, 2, 3, 4, 5] });
    await ctx.http().delete(`/api/alarms/${alarm.id}`).set(bearer(token)).expect(204);
    await ctx.http().get(`/api/alarms/${alarm.id}`).set(bearer(token)).expect(404);
  });

  it('M7: another user gets 404 for my alarm and cannot change or delete it', async () => {
    const { body: alarm } = await ctx.http().post('/api/alarms').set(bearer(token)).send(body()).expect(201);
    const other = (await register(ctx, 'ben@example.com')).token;
    await ctx.http().get(`/api/alarms/${alarm.id}`).set(bearer(other)).expect(404);
    await ctx.http().patch(`/api/alarms/${alarm.id}`).set(bearer(other)).send({ enabled: false }).expect(404);
    await ctx.http().delete(`/api/alarms/${alarm.id}`).set(bearer(other)).expect(404);
    const list = await ctx.http().get('/api/alarms').set(bearer(other)).expect(200);
    expect(list.body.total).toBe(0);
    await ctx.http().get(`/api/alarms/${alarm.id}`).set(bearer(token)).expect(200); // still there
  });

  it('M1: lists the failing fields and saves nothing', async () => {
    const res = await ctx.http().post('/api/alarms').set(bearer(token)).send({ weekdays: [1], missionIds: [] }).expect(422);
    expect(res.body.errors.map((e: { field: string }) => e.field).sort()).toEqual(['alarmTime', 'missionIds']);
    expect(await ctx.prisma.alarm.count()).toBe(0);
  });

  it('M3: rejects null for required values instead of crashing (422)', async () => {
    const { body: alarm } = await ctx.http().post('/api/alarms').set(bearer(token)).send(body()).expect(201);
    for (const field of ['alarmTime', 'weekdays', 'missionIds', 'enabled', 'escalationMinutes']) {
      const res = await ctx.http().patch(`/api/alarms/${alarm.id}`).set(bearer(token)).send({ [field]: null });
      expect([field, res.status]).toEqual([field, 422]);
    }
  });

  it('returns 400 for a malformed id', async () => {
    await ctx.http().get('/api/alarms/not-a-uuid').set(bearer(token)).expect(400);
  });
});
