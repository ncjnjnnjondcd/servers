import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CategoryService } from '../category/category.service.js';
import { UsersService } from '../users/users.service.js';
import { CreateRecordDto } from './dto/create-record.dto.js';
import { RecordEntity } from './entities/record.entity.js';

@Injectable()
export class RecordService {
  private records: RecordEntity[] = [];

  constructor(
    private readonly usersService: UsersService,
    private readonly categoryService: CategoryService,
  ) {}

  create(createRecordDto: CreateRecordDto): RecordEntity {
    const { user_id, category_id, amount, created_at } = createRecordDto;

    if (!user_id || typeof user_id !== 'string' || !user_id.trim()) {
      throw new BadRequestException("Field 'user_id' must be a non-empty string");
    }
    if (!category_id || typeof category_id !== 'string' || !category_id.trim()) {
      throw new BadRequestException("Field 'category_id' must be a non-empty string");
    }
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException("Field 'amount' must be a positive number");
    }

    // Verify referenced user and category exist in memory
    this.usersService.findOne(user_id);
    this.categoryService.findOne(category_id);

    let timestamp = new Date().toISOString();
    if (created_at !== undefined) {
      const parsed = Date.parse(created_at);
      if (typeof created_at !== 'string' || Number.isNaN(parsed)) {
        throw new BadRequestException("Field 'created_at' must be a valid ISO-8601 timestamp");
      }
      timestamp = new Date(parsed).toISOString();
    }

    const newRecord: RecordEntity = {
      id: randomUUID(),
      user_id,
      category_id,
      created_at: timestamp,
      amount,
    };
    this.records.push(newRecord);
    return newRecord;
  }

  findByFilter(userId?: string, categoryId?: string): RecordEntity[] {
    return this.records.filter((record) => {
      if (userId && record.user_id !== userId) {
        return false;
      }
      if (categoryId && record.category_id !== categoryId) {
        return false;
      }
      return true;
    });
  }

  findOne(id: string): RecordEntity {
    const record = this.records.find((r) => r.id === id);
    if (!record) {
      throw new NotFoundException(`Запис з ID ${id} не знайдено`);
    }
    return record;
  }

  remove(id: string): { deleted: boolean; id: string } {
    const index = this.records.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new NotFoundException(`Запис з ID ${id} не знайдено`);
    }
    this.records.splice(index, 1);
    return { deleted: true, id };
  }
}
