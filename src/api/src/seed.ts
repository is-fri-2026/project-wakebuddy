// Seeds the default missions and one admin account. Safe to run repeatedly.
// The admin password comes from the environment and is never stored in the repo.
import { PrismaClient, MissionType, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_MISSIONS: { type: MissionType; title: string; config: Prisma.InputJsonObject }[] = [
  { type: 'math', title: 'Solve 3 sums', config: { problems: 3 } },
  { type: 'qr', title: 'Scan your bathroom QR code', config: {} },
  { type: 'squat', title: '10 squats', config: { reps: 10 } },
  { type: 'pushup', title: '10 push-ups', config: { reps: 10 } },
];

async function main(): Promise<void> {
  for (const m of DEFAULT_MISSIONS) {
    const existing = await prisma.mission.findFirst({ where: { type: m.type, title: m.title } });
    if (!existing) await prisma.mission.create({ data: m });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set: seeded missions only, no admin account.');
    return;
  }
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { role: 'admin' },
    create: { email, passwordHash, displayName: 'Admin', role: 'admin' },
  });
  console.log(`Seeded ${DEFAULT_MISSIONS.length} missions and admin ${email}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
