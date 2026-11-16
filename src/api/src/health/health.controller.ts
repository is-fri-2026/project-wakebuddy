import { Controller, Get } from '@nestjs/common';

export interface HealthStatus {
  status: 'ok';
}

@Controller('health')
export class HealthController {
  /** Liveness check used by the cloud host and CI smoke tests. Public: no auth. */
  @Get()
  getHealth(): HealthStatus {
    return { status: 'ok' };
  }
}
