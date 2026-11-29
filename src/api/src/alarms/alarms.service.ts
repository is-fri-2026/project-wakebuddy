import { Injectable, NotFoundException } from '@nestjs/common';
import { Alarm, AlarmMission } from '@prisma/client';
import { fieldError } from '../common/problem-details';
import { PrismaService } from '../prisma/prisma.service';
import { AlarmDto, AlarmPageDto, CreateAlarmDto, UpdateAlarmDto } from './dto/alarm.dto';
import { daysToMask, maskToDays } from './weekdays';

type AlarmWithMissions = Alarm & { missions: AlarmMission[] };

function toDto(a: AlarmWithMissions): AlarmDto {
  return {
    id: a.id,
    alarmTime: a.alarmTime,
    weekdays: maskToDays(a.weekdaysMask),
    enabled: a.enabled,
    escalationMinutes: a.escalationMinutes,
    missionIds: a.missions.map((m) => m.missionId).sort(),
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

@Injectable()
export class AlarmsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateAlarmDto): Promise<AlarmDto> {
    await this.assertMissionsUsable(dto.missionIds);
    const alarm = await this.prisma.alarm.create({
      data: {
        userId,
        alarmTime: dto.alarmTime,
        weekdaysMask: daysToMask(dto.weekdays),
        enabled: dto.enabled ?? true,
        escalationMinutes: dto.escalationMinutes ?? 10,
        missions: { create: dto.missionIds.map((missionId) => ({ missionId })) },
      },
      include: { missions: true },
    });
    return toDto(alarm);
  }

  async list(userId: string, page: number, pageSize: number): Promise<AlarmPageDto> {
    const where = { userId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.alarm.count({ where }),
      this.prisma.alarm.findMany({
        where,
        include: { missions: true },
        orderBy: [{ alarmTime: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items: rows.map(toDto), page, pageSize, total };
  }

  async get(userId: string, id: string): Promise<AlarmDto> {
    return toDto(await this.findOwned(userId, id));
  }

  async update(userId: string, id: string, dto: UpdateAlarmDto): Promise<AlarmDto> {
    await this.findOwned(userId, id);
    if (dto.missionIds) await this.assertMissionsUsable(dto.missionIds);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.missionIds) {
        await tx.alarmMission.deleteMany({ where: { alarmId: id } });
        await tx.alarmMission.createMany({ data: dto.missionIds.map((missionId) => ({ alarmId: id, missionId })) });
      }
      return tx.alarm.update({
        where: { id },
        data: {
          alarmTime: dto.alarmTime,
          weekdaysMask: dto.weekdays ? daysToMask(dto.weekdays) : undefined,
          enabled: dto.enabled,
          escalationMinutes: dto.escalationMinutes,
        },
        include: { missions: true },
      });
    });
    return toDto(updated);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOwned(userId, id);
    await this.prisma.alarm.delete({ where: { id } });
  }

  /** Returns 404 for alarms that do not exist or belong to someone else, so ids cannot be probed. */
  private async findOwned(userId: string, id: string): Promise<AlarmWithMissions> {
    const alarm = await this.prisma.alarm.findFirst({ where: { id, userId }, include: { missions: true } });
    if (!alarm) throw new NotFoundException('Alarm not found');
    return alarm;
  }

  private async assertMissionsUsable(missionIds: string[]): Promise<void> {
    const count = await this.prisma.mission.count({ where: { id: { in: missionIds }, active: true } });
    if (count !== missionIds.length) {
      throw fieldError('missionIds', 'Every mission must exist and be active');
    }
  }
}
