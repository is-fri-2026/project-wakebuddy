import { bearer, createTestApp, register, resetDb, TestContext } from './helpers';

describe('Auth (integration)', () => {
  let ctx: TestContext;
  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => resetDb(ctx.prisma));
  afterAll(async () => ctx.app.close());

  it('registers a member and returns a token (201)', async () => {
    const res = await ctx.http().post('/api/auth/register').send({ email: 'Ana@Example.com', password: 'longenough1', displayName: 'Ana' }).expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'ana@example.com', role: 'member' });
    expect(JSON.stringify(res.body)).not.toContain('longenough1');
  });

  it('ignores an attempt to self-assign the admin role (400, field rejected)', async () => {
    await ctx.http().post('/api/auth/register').send({ email: 'x@example.com', password: 'longenough1', displayName: 'X', role: 'admin' }).expect(400);
  });

  it('rejects weak input (400) and a duplicate email (409)', async () => {
    await ctx.http().post('/api/auth/register').send({ email: 'not-an-email', password: 'short', displayName: '' }).expect(400);
    await register(ctx, 'dup@example.com');
    await ctx.http().post('/api/auth/register').send({ email: 'dup@example.com', password: 'longenough1', displayName: 'D' }).expect(409);
  });

  it('logs in with the right password (200) and rejects a wrong one (401)', async () => {
    await register(ctx, 'ana@example.com', 'the right password');
    await ctx.http().post('/api/auth/login').send({ email: 'ana@example.com', password: 'the right password' }).expect(200);
    await ctx.http().post('/api/auth/login').send({ email: 'ana@example.com', password: 'wrong password' }).expect(401);
    await ctx.http().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'whatever123' }).expect(401);
  });

  it('requires a valid token on protected routes (401)', async () => {
    await ctx.http().get('/api/alarms').expect(401);
    await ctx.http().get('/api/alarms').set(bearer('not.a.token')).expect(401);
    const { token } = await register(ctx, 'ana@example.com');
    await ctx.http().get('/api/auth/me').set(bearer(token)).expect(200);
  });

  it('stops accepting a token once the user is deleted (401)', async () => {
    const { token, user } = await register(ctx, 'gone@example.com');
    await ctx.prisma.user.delete({ where: { id: user.id } });
    await ctx.http().get('/api/auth/me').set(bearer(token)).expect(401);
  });
});
