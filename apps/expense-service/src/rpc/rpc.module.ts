import { Module } from '@nestjs/common';
import { CategoryModule } from '../category/category.module.js';
import { RecordModule } from '../record/record.module.js';
import { RpcController } from './rpc.controller.js';
import { RpcService } from './rpc.service.js';

@Module({
  imports: [RecordModule, CategoryModule],
  controllers: [RpcController],
  providers: [RpcService],
})
export class RpcModule {}
