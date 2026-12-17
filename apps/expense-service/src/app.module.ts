import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { CategoryModule } from './category/category.module.js';
import { Category } from './category/entities/category.entity.js';
import { CurrencyModule } from './currency/currency.module.js';
import { Currency } from './currency/entities/currency.entity.js';
import { CreateExpenseTables1700000000000 } from './database/migrations/1700000000000-CreateExpenseTables.js';
import { GrpcClientModule } from './grpc/grpc.module.js';
import { HealthController } from './health/health.controller.js';
import { RecordEntity } from './record/entities/record.entity.js';
import { RecordModule } from './record/record.module.js';
import { RpcModule } from './rpc/rpc.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('EXPENSE_DB_HOST', config.get<string>('DB_HOST', 'localhost')),
        port: Number(config.get<string>('EXPENSE_DB_PORT', config.get<string>('DB_PORT', '5432'))),
        username: config.get<string>('EXPENSE_DB_USER', config.get<string>('DB_USER', 'postgres')),
        password: config.get<string>('EXPENSE_DB_PASSWORD', config.get<string>('DB_PASSWORD', 'postgres')),
        database: config.get<string>('EXPENSE_DB_NAME', 'expense_db'),
        entities: [Currency, Category, RecordEntity],
        migrations: [CreateExpenseTables1700000000000],
        migrationsRun: true,
        synchronize: false,
      }),
    }),
    AuthModule,
    GrpcClientModule,
    CurrencyModule,
    CategoryModule,
    RecordModule,
    RpcModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
