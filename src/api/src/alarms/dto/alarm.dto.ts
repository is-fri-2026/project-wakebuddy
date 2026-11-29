import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsBoolean, IsInt, IsUUID, Matches, Max, Min } from 'class-validator';
import { OptionalNotNull } from '../../common/optional';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateAlarmDto {
  @ApiProperty({ example: '06:30', description: '24-hour time, HH:MM' })
  @Matches(TIME, { message: 'alarmTime must be HH:MM in 24-hour time' })
  alarmTime!: string;

  @ApiProperty({ type: [Number], example: [1, 2, 3, 4, 5], description: 'ISO weekdays, 1 = Monday ... 7 = Sunday' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  weekdays!: number[];

  @ApiProperty({ type: [String], format: 'uuid', description: 'At least one active mission' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  missionIds!: string[];

  @ApiPropertyOptional({ default: true })
  @OptionalNotNull()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 120, default: 10, description: 'Minutes before the buddy is notified' })
  @OptionalNotNull()
  @IsInt()
  @Min(1)
  @Max(120)
  escalationMinutes?: number;
}

export class UpdateAlarmDto extends PartialType(CreateAlarmDto, { skipNullProperties: false }) {}

export class AlarmDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: '06:30' }) alarmTime!: string;
  @ApiProperty({ type: [Number] }) weekdays!: number[];
  @ApiProperty() enabled!: boolean;
  @ApiProperty() escalationMinutes!: number;
  @ApiProperty({ type: [String], format: 'uuid' }) missionIds!: string[];
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class AlarmPageDto {
  @ApiProperty({ type: [AlarmDto] }) items!: AlarmDto[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() total!: number;
}
