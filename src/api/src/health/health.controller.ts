import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators';

export interface HealthStatus {
  status: 'ok';
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ operationId: 'getHealth', summary: 'Health check (no auth)' })
  @ApiOkResponse({ description: 'Service is up', schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' } } } })
  getHealth(): HealthStatus {
    return { status: 'ok' };
  }
}
