import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CategoryService } from '../category/category.service.js';
import { CurrencyService } from '../currency/currency.service.js';
import { UserGrpcClient } from '../grpc/user-grpc.client.js';
import { RecordEntity } from './entities/record.entity.js';
import { RecordService } from './record.service.js';

describe('ExpenseService RecordService (gRPC validation & Currency fallback)', () => {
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

  const mockUserGrpcClient = {
    validateUser: vi.fn(async (userId: string) => ({
      exists: true,
      user_id: userId,
      role: 'user',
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
        { provide: UserGrpcClient, useValue: mockUserGrpcClient },
        { provide: CategoryService, useValue: mockCategoryService },
        { provide: CurrencyService, useValue: mockCurrencyService },
      ],
    }).compile();

    service = module.get<RecordService>(RecordService);
  });

  it('calls UserGrpcClient.validateUser with token and falls back to user default_currency_id', async () => {
    const result = await service.create(
      {
        user_id: 'user-1',
        category_id: 'cat-1',
        amount: 100,
      },
      'jwt-token-123',
    );

    expect(mockUserGrpcClient.validateUser).toHaveBeenCalledWith('user-1', 'jwt-token-123');
    expect(mockCurrencyService.findByCode).not.toHaveBeenCalled();
    expect(result.currency_id).toBe('cur-uah');
  });

  it('uses explicit currency_code when provided', async () => {
    const result = await service.create(
      {
        user_id: 'user-1',
        category_id: 'cat-1',
        amount: 50,
        currency_code: 'USD',
      },
      'jwt-token-123',
    );

    expect(mockCurrencyService.findByCode).toHaveBeenCalledWith('USD');
    expect(result.currency_id).toBe('cur-usd');
  });
});
