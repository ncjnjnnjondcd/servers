import { Metadata, status } from '@grpc/grpc-js';
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { JwtPayload } from '../jwt.strategy.js';
import { Role } from '../roles.enum.js';

const METHOD_ROLES_MAP: Record<string, Role[]> = {
  ValidateUser: [Role.USER, Role.AUDITOR, Role.ADMIN],
};

@Injectable()
export class GrpcRbacInterceptor implements NestInterceptor {
  constructor(private readonly jwtService: JwtService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    if (context.getType() !== 'rpc') {
      return next.handle();
    }

    const methodName = context.getHandler().name;
    const requiredRoles = METHOD_ROLES_MAP[methodName.charAt(0).toUpperCase() + methodName.slice(1)];

    if (!requiredRoles || requiredRoles.length === 0) {
      return next.handle();
    }

    const metadata = context.switchToRpc().getContext<Metadata>();
    const authValues = metadata?.get('authorization') ?? [];
    const rawHeader = authValues[0];
    const token =
      typeof rawHeader === 'string' && rawHeader.startsWith('Bearer ')
        ? rawHeader.slice(7).trim()
        : typeof rawHeader === 'string'
          ? rawHeader.trim()
          : '';

    if (!token) {
      throw new RpcException({
        code: status.PERMISSION_DENIED,
        message: 'Access denied by gRPC RBAC Interceptor',
      });
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      if (!payload?.role || !requiredRoles.includes(payload.role)) {
        throw new RpcException({
          code: status.PERMISSION_DENIED,
          message: 'Access denied by gRPC RBAC Interceptor',
        });
      }
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      throw new RpcException({
        code: status.PERMISSION_DENIED,
        message: 'Access denied by gRPC RBAC Interceptor',
      });
    }

    return next.handle();
  }
}
