import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  http: () => ReturnType<typeof request>;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService), http: () => request(app.getHttpServer()) };
}

/** Empties every table and re-creates the default missions. */
export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE wake_events, alarm_missions, alarms, buddy_links, missions, users RESTART IDENTITY CASCADE',
  );
  await prisma.mission.createMany({
    data: [
      { type: 'math', title: 'Solve 3 sums', config: { problems: 3 } },
      { type: 'squat', title: '10 squats', config: { reps: 10 } },
    ],
  });
}

export async function register(ctx: TestContext, email: string, password = 'correct horse battery') {
  const res = await ctx.http().post('/api/auth/register').send({ email, password, displayName: email.split('@')[0] }).expect(201);
  return { token: res.body.accessToken as string, user: res.body.user as { id: string; email: string; role: string } };
}

export async function createAdmin(ctx: TestContext, email = 'admin@example.com', password = 'admin password 123') {
  await ctx.prisma.user.create({
    data: { email, passwordHash: await bcrypt.hash(password, 4), displayName: 'Admin', role: 'admin' },
  });
  const res = await ctx.http().post('/api/auth/login').send({ email, password }).expect(200);
  return res.body.accessToken as string;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
