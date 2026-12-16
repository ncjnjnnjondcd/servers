import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryModule } from '../category/category.module.js';
import { CurrencyModule } from '../currency/currency.module.js';
import { UsersModule } from '../users/users.module.js';
import { RecordEntity } from './entities/record.entity.js';
import { RecordController } from './record.controller.js';
import { RecordService } from './record.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([RecordEntity]), UsersModule, CategoryModule, CurrencyModule],
  controllers: [RecordController],
  providers: [RecordService],
})
export class RecordModule {}
