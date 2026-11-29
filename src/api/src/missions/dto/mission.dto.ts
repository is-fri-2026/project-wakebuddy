import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const MISSION_TYPES = ['math', 'qr', 'squat', 'pushup'] as const;
export type MissionTypeName = (typeof MISSION_TYPES)[number];

export class CreateMissionDto {
  @ApiProperty({ enum: MISSION_TYPES })
  @IsEnum(MISSION_TYPES)
  type!: MissionTypeName;

  @ApiProperty({ example: 'Solve 3 sums' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title!: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true, example: { reps: 10 }, description: 'squat and pushup need { reps: 1-100 }' })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class UpdateMissionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title?: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'false disables the mission: it cannot be attached to new alarms' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class MissionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: MISSION_TYPES }) type!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: 'object', additionalProperties: true }) config!: Record<string, unknown>;
  @ApiProperty() active!: boolean;
}
