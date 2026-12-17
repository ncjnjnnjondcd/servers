import { Metadata, status } from '@grpc/grpc-js';
import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { type ClientGrpc } from '@nestjs/microservices';
import { context, propagation } from '@opentelemetry/api';
import { firstValueFrom } from 'rxjs';
import {
  AUTH_SERVICE_NAME,
  type AuthServiceGrpcClient,
  type ValidateTokenResponse,
  type ValidateUserResponse,
} from '../../../../proto/auth.types.js';

export const USER_GRPC_CLIENT = 'USER_GRPC_CLIENT';

@Injectable()
export class UserGrpcClient implements OnModuleInit {
  private authService: AuthServiceGrpcClient;

  constructor(@Inject(USER_GRPC_CLIENT) private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.authService = this.client.getService<AuthServiceGrpcClient>(AUTH_SERVICE_NAME);
  }

  private buildAuthMetadata(accessToken?: string): Metadata {
    const metadata = new Metadata();
    if (accessToken) {
      const value = accessToken.startsWith('Bearer ') ? accessToken : `Bearer ${accessToken}`;
      metadata.set('authorization', value);
    }
    propagation.inject(context.active(), metadata, {
      set: (carrier, key, value) => {
        carrier.set(key, value);
      },
    });
    return metadata;
  }

  async validateUser(userId: string, accessToken?: string): Promise<ValidateUserResponse> {
    try {
      const metadata = this.buildAuthMetadata(accessToken);
      const response = await firstValueFrom(this.authService.validateUser({ user_id: userId }, metadata));

      if (!response.exists) {
        throw new NotFoundException(`Користувача з ID ${userId} не знайдено`);
      }

      return response;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      const grpcError = error as { code?: number; details?: string; message?: string };
      if (grpcError?.code === status.PERMISSION_DENIED) {
        throw new ForbiddenException(grpcError.details ?? 'Access denied by gRPC RBAC Interceptor');
      }
      throw new ServiceUnavailableException('User Service gRPC is unavailable');
    }
  }

  async validateToken(token: string): Promise<ValidateTokenResponse> {
    return firstValueFrom(this.authService.validateToken({ token }));
  }
}
