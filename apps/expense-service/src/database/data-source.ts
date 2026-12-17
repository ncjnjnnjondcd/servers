import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Category } from '../category/entities/category.entity.js';
import { Currency } from '../currency/entities/currency.entity.js';
import { RecordEntity } from '../record/entities/record.entity.js';
import { CreateExpenseTables1700000000000 } from './migrations/1700000000000-CreateExpenseTables.js';

export const ExpenseDataSource = new DataSource({
  type: 'postgres',
  host: process.env.EXPENSE_DB_HOST ?? process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.EXPENSE_DB_PORT ?? process.env.DB_PORT ?? 5432),
  username: process.env.EXPENSE_DB_USER ?? process.env.DB_USER ?? 'postgres',
  password: process.env.EXPENSE_DB_PASSWORD ?? process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.EXPENSE_DB_NAME ?? 'expense_db',
  entities: [Currency, Category, RecordEntity],
  migrations: [CreateExpenseTables1700000000000],
  synchronize: false,
});
