import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CategoryService } from '../category/category.service.js';
import { CurrencyService } from '../currency/currency.service.js';
import { UsersService } from '../users/users.service.js';
import { RecordEntity } from './entities/record.entity.js';
import { RecordService } from './record.service.js';

describe('RecordService', () => {
  let service: RecordService;

  const mockRecordRepo = {
    create: vi.fn((dto: Partial<RecordEntity>) => ({ ...dto })),
    save: vi.fn(async (entity: RecordEntity) =>
      Object.assign(
        new RecordEntity(),
        {
          id: 'rec-1',
          created_at: new Date('2026-01-01T00:00:00.000Z'),
        },
        entity,
      ),
    ),
  };

  const mockUsersService = {
    findOne: vi.fn(async () => ({
      id: 'user-1',
      name: 'Alice',
      default_currency_id: 'cur-uah',
    })),
  };

  const mockCategoryService = {
    findOne: vi.fn(async () => ({ id: 'cat-1', name: 'Food' })),
  };

  const mockCurrencyService = {
    findByCode: vi.fn(async (code: string) => ({
      id: 'cur-usd',
      code,
      rate: 41.5,
    })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordService,
        { provide: getRepositoryToken(RecordEntity), useValue: mockRecordRepo },
        { provide: UsersService, useValue: mockUsersService },
        { provide: CategoryService, useValue: mockCategoryService },
        { provide: CurrencyService, useValue: mockCurrencyService },
      ],
    }).compile();

    service = module.get<RecordService>(RecordService);
  });

  it('uses user default_currency_id when currency_code is omitted', async () => {
    const result = await service.create({
      user_id: 'user-1',
      category_id: 'cat-1',
      amount: 100,
    });

    expect(mockCurrencyService.findByCode).not.toHaveBeenCalled();
    expect(result.currency_id).toBe('cur-uah');
  });

  it('uses specified currency_code when provided', async () => {
    const result = await service.create({
      user_id: 'user-1',
      category_id: 'cat-1',
      amount: 50,
      currency_code: 'USD',
    });

    expect(mockCurrencyService.findByCode).toHaveBeenCalledWith('USD');
    expect(result.currency_id).toBe('cur-usd');
  });
});
