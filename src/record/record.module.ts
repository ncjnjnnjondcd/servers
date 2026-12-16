import { Module } from '@nestjs/common';
import { CategoryModule } from '../category/category.module.js';
import { UsersModule } from '../users/users.module.js';
import { RecordController } from './record.controller.js';
import { RecordService } from './record.service.js';

@Module({
  imports: [UsersModule, CategoryModule],
  controllers: [RecordController],
  providers: [RecordService],
})
export class RecordModule {}
