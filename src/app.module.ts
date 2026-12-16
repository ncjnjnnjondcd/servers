import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { CategoryModule } from './category/category.module.js';
import { Category } from './category/entities/category.entity.js';
import { CurrencyModule } from './currency/currency.module.js';
import { Currency } from './currency/entities/currency.entity.js';
import { InitialSchema1700000000000 } from './database/migrations/1700000000000-InitialSchema.js';
import { AddAuthAndRbac1700000000001 } from './database/migrations/1700000000001-AddAuthAndRbac.js';
import { HealthController } from './health/health.controller.js';
import { RecordEntity } from './record/entities/record.entity.js';
import { RecordModule } from './record/record.module.js';
import { User } from './users/entities/user.entity.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5432')),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASSWORD', 'postgres'),
        database: config.get<string>('DB_NAME', 'expense_tracker'),
        entities: [Currency, User, Category, RecordEntity],
        migrations: [InitialSchema1700000000000, AddAuthAndRbac1700000000001],
        migrationsRun: true,
        synchronize: false,
      }),
    }),
    AuthModule,
    CurrencyModule,
    UsersModule,
    CategoryModule,
    RecordModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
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
