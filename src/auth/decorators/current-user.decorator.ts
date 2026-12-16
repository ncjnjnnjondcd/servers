import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../roles.enum.js';

export interface AuthUser {
  userId: string;
  name: string;
  role: Role;
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest<{ user: AuthUser }>();
  return request.user;
});
