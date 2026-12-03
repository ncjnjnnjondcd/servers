import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health/health.controller.js';
import { UsersModule } from './users/users.module.js';
import { CategoryModule } from './category/category.module.js';

@Module({
  imports: [UsersModule, CategoryModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
