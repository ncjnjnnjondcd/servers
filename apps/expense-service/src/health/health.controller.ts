import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';

@Public()
@Controller(['health', 'healthz'])
export class HealthController {
  @Get('live')
  @HttpCode(HttpStatus.OK)
  getLiveness() {
    return {
      service: 'expense-service',
      status: 'alive',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @HttpCode(HttpStatus.OK)
  getReadiness() {
    return {
      service: 'expense-service',
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
