import { bearer, createAdmin, createTestApp, register, resetDb, TestContext } from './helpers';

describe('Missions (integration)', () => {
  let ctx: TestContext;
  let admin: string;
  let member: string;

  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    admin = await createAdmin(ctx);
    member = (await register(ctx, 'ana@example.com')).token;
  });
  afterAll(async () => ctx.app.close());

  it('S1: an admin creates, edits and disables a mission', async () => {
    const created = await ctx.http().post('/api/missions').set(bearer(admin)).send({ type: 'pushup', title: '15 push-ups', config: { reps: 15 } }).expect(201);
    expect(created.body).toMatchObject({ type: 'pushup', active: true, config: { reps: 15 } });
    const edited = await ctx.http().patch(`/api/missions/${created.body.id}`).set(bearer(admin)).send({ title: '20 push-ups', config: { reps: 20 } }).expect(200);
    expect(edited.body).toMatchObject({ title: '20 push-ups', config: { reps: 20 } });
    const disabled = await ctx.http().patch(`/api/missions/${created.body.id}`).set(bearer(admin)).send({ active: false }).expect(200);
    expect(disabled.body.active).toBe(false);
  });

  it('S1: a member gets 403 on admin endpoints, an anonymous caller gets 401', async () => {
    const payload = { type: 'math', title: 'Hard sums' };
    await ctx.http().post('/api/missions').set(bearer(member)).send(payload).expect(403);
    await ctx.http().post('/api/missions').send(payload).expect(401);
    const mission = await ctx.prisma.mission.findFirstOrThrow();
    await ctx.http().patch(`/api/missions/${mission.id}`).set(bearer(member)).send({ active: false }).expect(403);
  });

  it('S1: validates mission input (422) and unknown ids (404)', async () => {
    await ctx.http().post('/api/missions').set(bearer(admin)).send({ type: 'juggling', title: 'x' }).expect(422);
    await ctx.http().post('/api/missions').set(bearer(admin)).send({ type: 'squat', title: 'no reps' }).expect(422);
    await ctx.http().patch('/api/missions/11111111-1111-4111-8111-111111111111').set(bearer(admin)).send({ active: false }).expect(404);
  });

  it('S1: a disabled mission is hidden from members and cannot be attached to a new alarm', async () => {
    const mission = await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'math' } });
    await ctx.http().patch(`/api/missions/${mission.id}`).set(bearer(admin)).send({ active: false }).expect(200);

    const memberList = await ctx.http().get('/api/missions').set(bearer(member)).expect(200);
    expect(memberList.body.map((m: { id: string }) => m.id)).not.toContain(mission.id);
    const adminList = await ctx.http().get('/api/missions').set(bearer(admin)).expect(200);
    expect(adminList.body.map((m: { id: string }) => m.id)).toContain(mission.id);

    await ctx.http().post('/api/alarms').set(bearer(member)).send({ alarmTime: '06:30', weekdays: [1], missionIds: [mission.id] }).expect(422);
  });

  it('S1: reads one mission; members get 404 for a disabled one, admins still see it', async () => {
    const mission = await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'math' } });
    const url = `/api/missions/${mission.id}`;
    const res = await ctx.http().get(url).set(bearer(member)).expect(200);
    expect(res.body).toMatchObject({ id: mission.id, type: 'math' });
    await ctx.http().patch(url).set(bearer(admin)).send({ active: false }).expect(200);
    await ctx.http().get(url).set(bearer(member)).expect(404);
    await ctx.http().get(url).set(bearer(admin)).expect(200);
    await ctx.http().get(url).expect(401);
  });

  it('S1: only an admin can delete an unused mission (401, 403, 204, then 404)', async () => {
    const mission = await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'squat' } });
    const url = `/api/missions/${mission.id}`;
    await ctx.http().delete(url).expect(401);
    await ctx.http().delete(url).set(bearer(member)).expect(403);
    await ctx.http().delete(url).set(bearer(admin)).expect(204);
    await ctx.http().delete(url).set(bearer(admin)).expect(404);
    expect(await ctx.prisma.mission.findUnique({ where: { id: mission.id } })).toBeNull();
  });

  it('S1: a mission used by an alarm cannot be deleted (409)', async () => {
    const mission = await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'math' } });
    await ctx.http().post('/api/alarms').set(bearer(member)).send({ alarmTime: '06:30', weekdays: [1], missionIds: [mission.id] }).expect(201);
    await ctx.http().delete(`/api/missions/${mission.id}`).set(bearer(admin)).expect(409);
    expect(await ctx.prisma.mission.findUnique({ where: { id: mission.id } })).not.toBeNull();
  });

  it('S1: rejects null when editing a mission (422)', async () => {
    const mission = await ctx.prisma.mission.findFirstOrThrow({ where: { type: 'squat' } });
    for (const field of ['title', 'active', 'config']) {
      const res = await ctx.http().patch(`/api/missions/${mission.id}`).set(bearer(admin)).send({ [field]: null });
      expect([field, res.status]).toEqual([field, 422]);
    }
  });
});
