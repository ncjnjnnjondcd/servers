import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { CreateUserTable1700000000000 } from './database/migrations/1700000000000-CreateUserTable.js';
import { HealthController } from './health/health.controller.js';
import { User } from './users/entities/user.entity.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('USER_DB_HOST', config.get<string>('DB_HOST', 'localhost')),
        port: Number(config.get<string>('USER_DB_PORT', config.get<string>('DB_PORT', '5432'))),
        username: config.get<string>('USER_DB_USER', config.get<string>('DB_USER', 'postgres')),
        password: config.get<string>('USER_DB_PASSWORD', config.get<string>('DB_PASSWORD', 'postgres')),
        database: config.get<string>('USER_DB_NAME', 'user_db'),
        entities: [User],
        migrations: [CreateUserTable1700000000000],
        migrationsRun: true,
        synchronize: false,
      }),
    }),
    AuthModule,
    UsersModule,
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
