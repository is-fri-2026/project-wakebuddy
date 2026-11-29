import { bearer, createAdmin, createTestApp, register, resetDb, TestContext } from './helpers';

describe('Error format: Problem Details (integration)', () => {
  let ctx: TestContext;
  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => resetDb(ctx.prisma));
  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => ctx.app.close());

  const expectProblem = (res: { headers: Record<string, string>; body: Record<string, unknown>; status: number }, status: number) => {
    expect(res.status).toBe(status);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.body).toMatchObject({ type: 'about:blank', title: expect.any(String), status, detail: expect.any(String), instance: expect.any(String) });
  };

  it('uses the same format for 400, 401, 403, 404, 409 and 422', async () => {
    const { token } = await register(ctx, 'ana@example.com');
    const account = { email: 'ana@example.com', password: 'longenough1', displayName: 'Ana' };

    expectProblem(await ctx.http().get('/api/alarms/not-a-uuid').set(bearer(token)), 400);
    expectProblem(await ctx.http().post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json'), 400);
    expectProblem(await ctx.http().get('/api/alarms'), 401);
    expectProblem(await ctx.http().post('/api/missions').set(bearer(token)).send({}), 403);
    expectProblem(await ctx.http().get('/api/alarms/11111111-1111-4111-8111-111111111111').set(bearer(token)), 404);
    expectProblem(await ctx.http().post('/api/auth/register').send(account), 409);

    const invalid = await ctx.http().post('/api/auth/register').send({ ...account, email: 'bad' });
    expectProblem(invalid, 422);
    expect(invalid.body.errors).toEqual([{ field: 'email', messages: [expect.any(String)] }]);
  });

  it('leaves the query string out of "instance"', async () => {
    const res = await ctx.http().get('/api/alarms?secret=abc');
    expect(res.body.instance).toBe('/api/alarms');
  });

  it('hides internal details of unexpected errors (500)', async () => {
    const admin = await createAdmin(ctx);
    jest.spyOn(ctx.prisma.mission, 'findMany').mockRejectedValueOnce(new Error('db password is hunter2'));
    const res = await ctx.http().get('/api/missions').set(bearer(admin));
    expectProblem(res, 500);
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
  });
});
