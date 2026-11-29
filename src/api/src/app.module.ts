import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AlarmsModule } from './alarms/alarms.module';
import { AuthModule } from './auth/auth.module';
import { BuddiesModule } from './buddies/buddies.module';
import { validateEnv } from './config/env.validation';
import { HealthController } from './health/health.controller';
import { MissionsModule } from './missions/missions.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    PrismaModule,
    AuthModule,
    AlarmsModule,
    MissionsModule,
    BuddiesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
