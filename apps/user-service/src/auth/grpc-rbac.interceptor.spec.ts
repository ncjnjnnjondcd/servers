import { Metadata, status } from '@grpc/grpc-js';
import { CallHandler, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { of } from 'rxjs';
import { GrpcRbacInterceptor } from './interceptors/grpc-rbac.interceptor.js';
import { Role } from './roles.enum.js';

describe('GrpcRbacInterceptor', () => {
  const createRpcContext = (methodName: string, authHeader?: string): ExecutionContext => {
    const metadata = new Metadata();
    if (authHeader) {
      metadata.set('authorization', authHeader);
    }
    return {
      getType: () => 'rpc',
      getHandler: () => ({ name: methodName }),
      switchToRpc: () => ({
        getContext: () => metadata,
      }),
    } as unknown as ExecutionContext;
  };

  const nextHandler: CallHandler = {
    handle: () => of({ exists: true }),
  };

  it('denies ValidateUser when authorization metadata is missing', async () => {
    const jwtService = { verifyAsync: vi.fn() } as unknown as JwtService;
    const interceptor = new GrpcRbacInterceptor(jwtService);

    await expect(interceptor.intercept(createRpcContext('validateUser'), nextHandler)).rejects.toThrow(RpcException);

    try {
      await interceptor.intercept(createRpcContext('validateUser'), nextHandler);
    } catch (err) {
      const rpcErr = err as RpcException;
      expect(rpcErr.getError()).toMatchObject({
        code: status.PERMISSION_DENIED,
        message: 'Access denied by gRPC RBAC Interceptor',
      });
    }
  });

  it('allows ValidateUser when valid Bearer JWT with permitted role is provided', async () => {
    const jwtService = {
      verifyAsync: vi.fn(async () => ({ sub: 'u1', name: 'alice', role: Role.USER })),
    } as unknown as JwtService;
    const interceptor = new GrpcRbacInterceptor(jwtService);

    const obs = await interceptor.intercept(createRpcContext('validateUser', 'Bearer valid.jwt.token'), nextHandler);
    expect(obs).toBeDefined();
  });
});
