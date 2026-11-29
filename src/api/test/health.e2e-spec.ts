import { createTestApp, TestContext } from './helpers';

describe('Health (integration)', () => {
  let ctx: TestContext;
  beforeAll(async () => (ctx = await createTestApp()));
  afterAll(async () => ctx.app.close());

  it('GET /health returns 200 { status: "ok" } without a token', async () => {
    const res = await ctx.http().get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns 404 for an unknown route', async () => {
    await ctx.http().get('/does-not-exist').expect(404);
  });
});
