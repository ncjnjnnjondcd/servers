import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Expense Tracker API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  it('supports User, Category, and Record CRUD + filtering + 400 validation', async () => {
    const server = app.getHttpServer();

    // 1. Users
    const user1Res = await request(server)
      .post('/user')
      .send({ name: 'Alice' })
      .expect(201);
    const user1 = user1Res.body;
    expect(user1).toMatchObject({ name: 'Alice' });
    expect(typeof user1.id).toBe('string');

    const user2Res = await request(server)
      .post('/user')
      .send({ name: 'Bob' })
      .expect(201);
    const user2 = user2Res.body;

    const usersList = await request(server).get('/users').expect(200);
    expect(usersList.body).toHaveLength(2);

    await request(server)
      .get(`/user/${user1.id}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.name).toBe('Alice');
      });

    // 2. Categories
    const cat1Res = await request(server)
      .post('/category')
      .send({ name: 'Food' })
      .expect(201);
    const cat1 = cat1Res.body;
    expect(cat1).toMatchObject({ name: 'Food' });

    const cat2Res = await request(server)
      .post('/category')
      .send({ name: 'Transport' })
      .expect(201);
    const cat2 = cat2Res.body;

    const catsList = await request(server).get('/category').expect(200);
    expect(catsList.body).toHaveLength(2);

    // 3. Records
    const rec1Res = await request(server)
      .post('/record')
      .send({ user_id: user1.id, category_id: cat1.id, amount: 120.5 })
      .expect(201);
    const rec1 = rec1Res.body;
    expect(rec1).toMatchObject({
      user_id: user1.id,
      category_id: cat1.id,
      amount: 120.5,
    });
    expect(typeof rec1.id).toBe('string');
    expect(Number.isNaN(Date.parse(rec1.created_at))).toBe(false);

    await request(server)
      .post('/record')
      .send({ user_id: user1.id, category_id: cat2.id, amount: 45 })
      .expect(201);

    await request(server)
      .post('/record')
      .send({ user_id: user2.id, category_id: cat1.id, amount: 80 })
      .expect(201);

    // Get record by id
    await request(server)
      .get(`/record/${rec1.id}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.id).toBe(rec1.id);
      });

    // 4. GET /record without query params -> 400 with exact payload
    await request(server)
      .get('/record')
      .expect(400)
      .expect({
        error: 'invalid_request',
        message:
          "At least one query parameter ('user_id' or 'category_id') is required for filtration",
      });

    // Filter by user_id
    const byUser = await request(server)
      .get(`/record?user_id=${user1.id}`)
      .expect(200);
    expect(byUser.body).toHaveLength(2);

    // Filter by category_id
    const byCat = await request(server)
      .get(`/record?category_id=${cat1.id}`)
      .expect(200);
    expect(byCat.body).toHaveLength(2);

    // Filter by both user_id and category_id
    const byBoth = await request(server)
      .get(`/record?user_id=${user1.id}&category_id=${cat1.id}`)
      .expect(200);
    expect(byBoth.body).toHaveLength(1);
    expect(byBoth.body[0].id).toBe(rec1.id);

    // 5. Deletes
    await request(server).delete(`/record/${rec1.id}`).expect(200);
    await request(server).get(`/record/${rec1.id}`).expect(404);

    await request(server).delete(`/category/${cat1.id}`).expect(200);
    await request(server).delete(`/user/${user1.id}`).expect(200);
    await request(server).get(`/user/${user1.id}`).expect(404);
  });
});
