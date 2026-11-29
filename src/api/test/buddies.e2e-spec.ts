import { bearer, createTestApp, register, resetDb, TestContext } from './helpers';

describe('Buddies (integration)', () => {
  let ctx: TestContext;
  let ana: string;
  let ben: string;

  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    ana = (await register(ctx, 'ana@example.com')).token;
    ben = (await register(ctx, 'ben@example.com')).token;
  });
  afterAll(async () => ctx.app.close());

  it('M5: invites a buddy by email, who sees it as incoming and accepts it', async () => {
    const invite = await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'BEN@example.com' }).expect(201);
    expect(invite.body).toMatchObject({ status: 'pending', direction: 'outgoing', person: { email: 'ben@example.com' } });

    const incoming = await ctx.http().get('/api/buddies').set(bearer(ben)).expect(200);
    expect(incoming.body).toHaveLength(1);
    expect(incoming.body[0]).toMatchObject({ direction: 'incoming', status: 'pending', person: { email: 'ana@example.com' } });

    const accepted = await ctx.http().post(`/api/buddies/${invite.body.id}/accept`).set(bearer(ben)).expect(200);
    expect(accepted.body.status).toBe('accepted');
  });

  it('M5: the inviter cannot accept their own invite, and strangers get 404', async () => {
    const invite = await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'ben@example.com' }).expect(201);
    await ctx.http().post(`/api/buddies/${invite.body.id}/accept`).set(bearer(ana)).expect(404);
    const stranger = (await register(ctx, 'eve@example.com')).token;
    await ctx.http().post(`/api/buddies/${invite.body.id}/accept`).set(bearer(stranger)).expect(404);
    await ctx.http().delete(`/api/buddies/${invite.body.id}`).set(bearer(stranger)).expect(404);
    const list = await ctx.http().get('/api/buddies').set(bearer(stranger)).expect(200);
    expect(list.body).toEqual([]);
  });

  it('M5: rejects self-invites, unknown users and bad emails (422), and duplicates in either direction (409)', async () => {
    await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'ana@example.com' }).expect(422);
    await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'nobody@example.com' }).expect(422);
    await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'nope' }).expect(422);
    expect(await ctx.prisma.buddyLink.count()).toBe(0);
    await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'ben@example.com' }).expect(201);
    await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'ben@example.com' }).expect(409);
    await ctx.http().post('/api/buddies').set(bearer(ben)).send({ email: 'ana@example.com' }).expect(409);
  });

  it('M5: either person can remove the link', async () => {
    const invite = await ctx.http().post('/api/buddies').set(bearer(ana)).send({ email: 'ben@example.com' }).expect(201);
    await ctx.http().delete(`/api/buddies/${invite.body.id}`).set(bearer(ben)).expect(204);
    await ctx.http().delete(`/api/buddies/${invite.body.id}`).set(bearer(ana)).expect(404);
  });
});
