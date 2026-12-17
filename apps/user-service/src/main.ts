import './telemetry-init.js';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { HttpObservabilityInterceptor, JsonOtelLogger } from '../../../libs/observability/src/index.js';
import { AUTH_PACKAGE_NAME } from '../../../proto/auth.types.js';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const logger = new JsonOtelLogger('user-service');
  const app = await NestFactory.create(AppModule, { logger });
  app.useGlobalInterceptors(new HttpObservabilityInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const grpcPort = process.env.GRPC_PORT ?? '50051';
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: AUTH_PACKAGE_NAME,
      protoPath: join(process.cwd(), 'proto', 'auth.proto'),
      url: `0.0.0.0:${grpcPort}`,
    },
  });

  await app.startAllMicroservices();
  const port = process.env.USER_SERVICE_PORT ?? process.env.PORT ?? 3001;
  await app.listen(port);
  logger.log(`User Service listening on HTTP :${port} and gRPC :${grpcPort}`, 'Bootstrap');
}
await bootstrap();
