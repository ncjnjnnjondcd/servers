import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../roles.enum.js';

export interface AuthUser {
  userId: string;
  name: string;
  role: Role;
  accessToken?: string;
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest<{
    user: AuthUser;
    headers?: { authorization?: string };
  }>();
  const authHeader = request.headers?.authorization;
  const accessToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  return {
    ...request.user,
    accessToken,
  };
});
