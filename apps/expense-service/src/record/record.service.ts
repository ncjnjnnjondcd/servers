import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { metrics } from '@opentelemetry/api';
import { Repository } from 'typeorm';
import { CategoryService } from '../category/category.service.js';
import { CurrencyService } from '../currency/currency.service.js';
import { UserGrpcClient } from '../grpc/user-grpc.client.js';
import { CreateRecordDto } from './dto/create-record.dto.js';
import { RecordEntity } from './entities/record.entity.js';

@Injectable()
export class RecordService {
  private readonly logger = new Logger(RecordService.name);
  private readonly meter = metrics.getMeter('expense-service');
  private readonly expensesCreatedCounter = this.meter.createCounter('expenses_created_total', {
    description: 'Total number of created expense records',
  });
  private readonly expenseAmountHistogram = this.meter.createHistogram('expense_amount_histogram', {
    description: 'Distribution of created expense amounts',
  });

  constructor(
    @InjectRepository(RecordEntity)
    private readonly recordRepository: Repository<RecordEntity>,
    private readonly userGrpcClient: UserGrpcClient,
    private readonly categoryService: CategoryService,
    private readonly currencyService: CurrencyService,
  ) {}

  async create(createRecordDto: CreateRecordDto, accessToken?: string): Promise<RecordEntity> {
    const validatedUser = await this.userGrpcClient.validateUser(createRecordDto.user_id, accessToken);
    await this.categoryService.findOne(createRecordDto.category_id);

    let currencyId: string | null = validatedUser.default_currency_id || null;
    if (createRecordDto.currency_code) {
      const currency = await this.currencyService.findByCode(createRecordDto.currency_code);
      currencyId = currency.id;
    }

    const record = this.recordRepository.create({
      user_id: createRecordDto.user_id,
      category_id: createRecordDto.category_id,
      currency_id: currencyId,
      amount: createRecordDto.amount,
      ...(createRecordDto.created_at ? { created_at: new Date(createRecordDto.created_at) } : {}),
    });

    const saved = await this.recordRepository.save(record);
    this.expensesCreatedCounter.add(1, {
      currency_code: createRecordDto.currency_code ?? 'default',
    });
    this.expenseAmountHistogram.record(createRecordDto.amount, {
      currency_code: createRecordDto.currency_code ?? 'default',
    });
    this.logger.log(`Expense record created: ${saved.id} (amount=${saved.amount})`);
    return saved;
  }

  async findByFilter(userId?: string, categoryId?: string): Promise<RecordEntity[]> {
    const where: Partial<Pick<RecordEntity, 'user_id' | 'category_id'>> = {};
    if (userId) {
      where.user_id = userId;
    }
    if (categoryId) {
      where.category_id = categoryId;
    }

    return this.recordRepository.find({
      where,
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<RecordEntity> {
    const record = await this.recordRepository.findOne({ where: { id } });
    if (!record) {
      throw new NotFoundException(`Запис з ID ${id} не знайдено`);
    }
    return record;
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const record = await this.findOne(id);
    await this.recordRepository.remove(record);
    return { deleted: true, id };
  }
}
