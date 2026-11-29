import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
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

  @Post()
  @Roles('admin')
  @ApiOperation({ operationId: 'createMission', summary: 'Create a mission (admin)' })
  @ApiCreatedResponse({ type: MissionDto })
  @ApiBadRequestResponse({ description: 'Validation error' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  create(@Body() dto: CreateMissionDto): Promise<MissionDto> {
    return this.missions.create(dto);
  }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ operationId: 'updateMission', summary: 'Edit or disable a mission (admin)' })
  @ApiOkResponse({ type: MissionDto })
  @ApiBadRequestResponse({ description: 'Validation error' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  @ApiNotFoundResponse({ description: 'No such mission' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMissionDto): Promise<MissionDto> {
    return this.missions.update(id, dto);
  }
}
