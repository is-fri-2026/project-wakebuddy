import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Mission, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMissionDto, MissionDto, UpdateMissionDto } from './dto/mission.dto';

const toDto = (m: Mission): MissionDto => ({
  id: m.id,
  type: m.type,
  title: m.title,
  config: (m.config ?? {}) as Record<string, unknown>,
  active: m.active,
});

/** squat and pushup missions must carry a rep target; the other types take no required config. */
function assertConfig(type: string, config: Record<string, unknown>): void {
  if (type === 'squat' || type === 'pushup') {
    const reps = config.reps;
    if (!Number.isInteger(reps) || (reps as number) < 1 || (reps as number) > 100) {
      throw new BadRequestException('config.reps must be an integer between 1 and 100');
    }
  }
}

@Injectable()
export class MissionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Members see active missions only; admins see the whole catalogue. */
  async list(isAdmin: boolean): Promise<MissionDto[]> {
    const rows = await this.prisma.mission.findMany({
      where: isAdmin ? {} : { active: true },
      orderBy: [{ type: 'asc' }, { title: 'asc' }],
    });
    return rows.map(toDto);
  }

  async create(dto: CreateMissionDto): Promise<MissionDto> {
    const config = dto.config ?? {};
    assertConfig(dto.type, config);
    return toDto(await this.prisma.mission.create({ data: { type: dto.type, title: dto.title, config: config as Prisma.InputJsonObject } }));
  }

  async update(id: string, dto: UpdateMissionDto): Promise<MissionDto> {
    const existing = await this.prisma.mission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Mission not found');
    if (dto.config) assertConfig(existing.type, dto.config);
    return toDto(
      await this.prisma.mission.update({
        where: { id },
        data: { title: dto.title, active: dto.active, config: dto.config as Prisma.InputJsonObject | undefined },
      }),
    );
  }
}
