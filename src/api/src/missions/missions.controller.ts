import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { CreateMissionDto, MissionDto, UpdateMissionDto } from './dto/mission.dto';
import { MissionsService } from './missions.service';

@ApiTags('missions')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@Controller('api/missions')
export class MissionsController {
  constructor(private readonly missions: MissionsService) {}

  @Get()
  @ApiOperation({ operationId: 'listMissions', summary: 'List missions (members: active only; admins: all)' })
  @ApiOkResponse({ type: [MissionDto] })
  list(@CurrentUser() user: AuthUser): Promise<MissionDto[]> {
    return this.missions.list(user.role === 'admin');
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getMission', summary: 'Get one mission (members: active only)' })
  @ApiOkResponse({ type: MissionDto })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiNotFoundResponse({ description: 'No such mission, or it is disabled and the caller is a member' })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<MissionDto> {
    return this.missions.get(id, user.role === 'admin');
  }

  @Post()
  @Roles('admin')
  @ApiOperation({ operationId: 'createMission', summary: 'Create a mission (admin)' })
  @ApiCreatedResponse({ type: MissionDto })
  @ApiBadRequestResponse({ description: 'Malformed JSON' })
  @ApiUnprocessableEntityResponse({ description: 'Validation error' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  create(@Body() dto: CreateMissionDto): Promise<MissionDto> {
    return this.missions.create(dto);
  }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ operationId: 'updateMission', summary: 'Edit or disable a mission (admin)' })
  @ApiOkResponse({ type: MissionDto })
  @ApiBadRequestResponse({ description: 'Malformed JSON or invalid id' })
  @ApiUnprocessableEntityResponse({ description: 'Validation error' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  @ApiNotFoundResponse({ description: 'No such mission' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMissionDto): Promise<MissionDto> {
    return this.missions.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteMission', summary: 'Delete a mission that no alarm uses (admin)' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  @ApiNotFoundResponse({ description: 'No such mission' })
  @ApiConflictResponse({ description: 'An alarm uses this mission. Disable it instead.' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.missions.remove(id);
  }
}
