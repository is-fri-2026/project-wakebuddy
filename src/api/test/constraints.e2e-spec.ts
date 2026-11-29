import { createTestApp, register, resetDb, TestContext } from './helpers';

// These write straight to the database, past the API's validation, to prove the database enforces the rules too.
describe('Database constraints (integration)', () => {
  let ctx: TestContext;
  let userId: string;
  beforeAll(async () => (ctx = await createTestApp()));
  beforeEach(async () => {
    await resetDb(ctx.prisma);
    userId = (await register(ctx, 'ana@example.com')).user.id;
  });
  afterAll(async () => ctx.app.close());

  const alarm = (over: object = {}) => ctx.prisma.alarm.create({ data: { userId, alarmTime: '06:30', weekdaysMask: 1, ...over } });

  it('accepts a valid alarm and rejects invalid weekdays, times and escalation windows', async () => {
    await expect(alarm()).resolves.toBeDefined();
    await expect(alarm({ weekdaysMask: 0 })).rejects.toThrow(/alarms_weekdays_mask_check/);
    await expect(alarm({ weekdaysMask: 128 })).rejects.toThrow(/alarms_weekdays_mask_check/);
    await expect(alarm({ alarmTime: '25:00' })).rejects.toThrow(/alarms_alarm_time_check/);
    await expect(alarm({ escalationMinutes: 0 })).rejects.toThrow(/alarms_escalation_minutes_check/);
  });

  it('rejects being your own buddy', async () => {
    await expect(ctx.prisma.buddyLink.create({ data: { requesterId: userId, buddyId: userId } })).rejects.toThrow(/buddy_links_not_self_check/);
  });

  it('rejects a wake event that is both completed and escalated', async () => {
    const { id: alarmId } = await alarm();
    await expect(
      ctx.prisma.wakeEvent.create({ data: { alarmId, userId, rangAt: new Date(), missionCompleted: true, escalated: true } }),
    ).rejects.toThrow(/wake_events_outcome_check/);
  });
});
