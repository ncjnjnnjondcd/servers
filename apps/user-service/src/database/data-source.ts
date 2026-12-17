import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { CreateUserTable1700000000000 } from './migrations/1700000000000-CreateUserTable.js';

export const UserDataSource = new DataSource({
  type: 'postgres',
  host: process.env.USER_DB_HOST ?? process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.USER_DB_PORT ?? process.env.DB_PORT ?? 5432),
  username: process.env.USER_DB_USER ?? process.env.DB_USER ?? 'postgres',
  password: process.env.USER_DB_PASSWORD ?? process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.USER_DB_NAME ?? 'user_db',
  entities: [User],
  migrations: [CreateUserTable1700000000000],
  synchronize: false,
});
