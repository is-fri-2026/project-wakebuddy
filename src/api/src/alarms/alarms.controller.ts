import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators';
import { PageQueryDto } from '../common/pagination';
import { AlarmsService } from './alarms.service';
import { AlarmDto, AlarmPageDto, CreateAlarmDto, UpdateAlarmDto } from './dto/alarm.dto';

@ApiTags('alarms')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@Controller('api/alarms')
export class AlarmsController {
  constructor(private readonly alarms: AlarmsService) {}

  @Post()
  @ApiOperation({ operationId: 'createAlarm', summary: 'Create an alarm with at least one mission' })
  @ApiCreatedResponse({ type: AlarmDto })
  @ApiBadRequestResponse({ description: 'Malformed JSON' })
  @ApiUnprocessableEntityResponse({ description: 'Validation error or inactive mission' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAlarmDto): Promise<AlarmDto> {
    return this.alarms.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ operationId: 'listAlarms', summary: 'List my alarms (paginated)' })
  @ApiOkResponse({ type: AlarmPageDto })
  @ApiUnprocessableEntityResponse({ description: 'Invalid paging parameters' })
  list(@CurrentUser() user: AuthUser, @Query() q: PageQueryDto): Promise<AlarmPageDto> {
    return this.alarms.list(user.id, q.page, q.pageSize);
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getAlarm', summary: 'Get one of my alarms' })
  @ApiOkResponse({ type: AlarmDto })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiNotFoundResponse({ description: 'No such alarm for this user' })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<AlarmDto> {
    return this.alarms.get(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ operationId: 'updateAlarm', summary: 'Edit one of my alarms' })
  @ApiOkResponse({ type: AlarmDto })
  @ApiBadRequestResponse({ description: 'Malformed JSON or invalid id' })
  @ApiUnprocessableEntityResponse({ description: 'Validation error or inactive mission' })
  @ApiNotFoundResponse({ description: 'No such alarm for this user' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAlarmDto): Promise<AlarmDto> {
    return this.alarms.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteAlarm', summary: 'Delete one of my alarms' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiNotFoundResponse({ description: 'No such alarm for this user' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.alarms.remove(user.id, id);
  }
}
