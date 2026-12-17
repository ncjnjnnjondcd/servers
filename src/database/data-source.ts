import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Category } from '../category/entities/category.entity.js';
import { Currency } from '../currency/entities/currency.entity.js';
import { RecordEntity } from '../record/entities/record.entity.js';
import { User } from '../users/entities/user.entity.js';
import { InitialSchema1700000000000 } from './migrations/1700000000000-InitialSchema.js';
import { AddAuthAndRbac1700000000001 } from './migrations/1700000000001-AddAuthAndRbac.js';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'expense_tracker',
  entities: [Currency, User, Category, RecordEntity],
  migrations: [InitialSchema1700000000000, AddAuthAndRbac1700000000001],
  synchronize: false,
});
