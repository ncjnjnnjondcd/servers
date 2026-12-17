import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AUTH_PACKAGE_NAME } from '../../../../proto/auth.types.js';
import { USER_GRPC_CLIENT, UserGrpcClient } from './user-grpc.client.js';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: USER_GRPC_CLIENT,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: AUTH_PACKAGE_NAME,
            protoPath: join(process.cwd(), 'proto', 'auth.proto'),
            url: config.get<string>('USER_SERVICE_GRPC_URL', 'localhost:50051'),
          },
        }),
      },
    ]),
  ],
  providers: [UserGrpcClient],
  exports: [UserGrpcClient],
})
export class GrpcClientModule {}
