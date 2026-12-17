import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { HealthController } from '../apps/expense-service/src/health/health.controller.js';

describe('Expense Service Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/healthz/live (GET)', () => {
    return request(app.getHttpServer())
      .get('/healthz/live')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('alive');
        expect(res.body.service).toBe('expense-service');
      });
  });
});
