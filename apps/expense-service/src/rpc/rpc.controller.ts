import { Body, Controller, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { type Response } from 'express';
import { type AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { RpcService } from './rpc.service.js';

@Controller('rpc')
export class RpcController {
  constructor(private readonly rpcService: RpcService) {}

  @Post()
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  async handleRpc(
    @Body() payload: unknown,
    @CurrentUser() currentUser: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.rpcService.handlePayload(payload, currentUser);
    if (result === null) {
      res.status(HttpStatus.NO_CONTENT);
      return;
    }
    return result;
  }
}
