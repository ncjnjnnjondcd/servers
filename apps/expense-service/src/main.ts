import './telemetry-init.js';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { HttpObservabilityInterceptor, JsonOtelLogger } from '../../../libs/observability/src/index.js';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const logger = new JsonOtelLogger('expense-service');
  const app = await NestFactory.create(AppModule, { logger });
  app.useGlobalInterceptors(new HttpObservabilityInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const port = process.env.EXPENSE_SERVICE_PORT ?? process.env.PORT ?? 3000;
  await app.listen(port);
  logger.log(`Expense Service listening on HTTP :${port}`, 'Bootstrap');
}
await bootstrap();
