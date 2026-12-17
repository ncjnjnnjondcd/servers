import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryModule } from '../category/category.module.js';
import { CurrencyModule } from '../currency/currency.module.js';
import { GrpcClientModule } from '../grpc/grpc.module.js';
import { RecordEntity } from './entities/record.entity.js';
import { RecordController } from './record.controller.js';
import { RecordService } from './record.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([RecordEntity]), GrpcClientModule, CategoryModule, CurrencyModule],
  controllers: [RecordController],
  providers: [RecordService],
  exports: [RecordService],
})
export class RecordModule {}
