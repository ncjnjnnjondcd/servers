import { Controller, Logger, UseInterceptors } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { metrics } from '@opentelemetry/api';
import { Repository } from 'typeorm';
import {
  AUTH_SERVICE_NAME,
  type ValidateTokenRequest,
  type ValidateTokenResponse,
  type ValidateUserRequest,
  type ValidateUserResponse,
} from '../../../../proto/auth.types.js';
import { User } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';
import { GrpcRbacInterceptor } from './interceptors/grpc-rbac.interceptor.js';

@Controller()
@UseInterceptors(GrpcRbacInterceptor)
export class AuthGrpcController {
  private readonly logger = new Logger(AuthGrpcController.name);
  private readonly validateUserCounter = metrics.getMeter('user-service').createCounter('grpc_validate_user_total', {
    description: 'Total gRPC ValidateUser calls',
  });

  constructor(
    private readonly authService: AuthService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  @GrpcMethod(AUTH_SERVICE_NAME, 'ValidateToken')
  validateToken(data: ValidateTokenRequest): Promise<ValidateTokenResponse> {
    return this.authService.validateToken(data.token ?? '');
  }

  @GrpcMethod(AUTH_SERVICE_NAME, 'ValidateUser')
  async validateUser(data: ValidateUserRequest): Promise<ValidateUserResponse> {
    if (!data.user_id) {
      this.validateUserCounter.add(1, { exists: 'false' });
      return { exists: false, user_id: '', role: '', default_currency_id: '' };
    }
    const user = await this.usersRepository.findOne({ where: { id: data.user_id } });
    if (!user) {
      this.validateUserCounter.add(1, { exists: 'false' });
      this.logger.warn(`gRPC ValidateUser not found: ${data.user_id}`);
      return { exists: false, user_id: '', role: '', default_currency_id: '' };
    }
    this.validateUserCounter.add(1, { exists: 'true' });
    this.logger.log(`gRPC ValidateUser succeeded: ${user.id}`);
    return {
      exists: true,
      user_id: user.id,
      role: user.role,
      default_currency_id: user.default_currency_id ?? '',
    };
  }
}
