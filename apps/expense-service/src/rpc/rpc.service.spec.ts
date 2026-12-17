import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../auth/roles.enum.js';
import { CategoryService } from '../category/category.service.js';
import { RecordService } from '../record/record.service.js';
import { RpcService } from './rpc.service.js';
import { JSON_RPC_ERRORS } from './rpc.types.js';

describe('RpcService (JSON-RPC 2.0 Single & Batch)', () => {
  let service: RpcService;
  let counter: number;

  const mockRecordService = {
    create: vi.fn(async (dto: { user_id: string; category_id: string; amount: number }) => ({
      id: `rec-${++counter}`,
      ...dto,
    })),
    findOne: vi.fn(async (id: string) => ({ id, user_id: 'u1', category_id: 'c1', amount: 10 })),
    findByFilter: vi.fn(async () => []),
    remove: vi.fn(async (id: string) => ({ deleted: true, id })),
  };

  const mockCategoryService = {
    findAll: vi.fn(async () => []),
    createPersonal: vi.fn(async (dto: { name: string }) => ({ id: 'c1', name: dto.name })),
  };

  const regularUser = {
    userId: 'u1',
    name: 'alice',
    role: Role.USER,
    accessToken: 'jwt-123',
  };

  const auditorUser = {
    userId: 'aud-1',
    name: 'auditor',
    role: Role.AUDITOR,
    accessToken: 'jwt-aud',
  };

  beforeEach(async () => {
    counter = 100;
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RpcService,
        { provide: RecordService, useValue: mockRecordService },
        { provide: CategoryService, useValue: mockCategoryService },
      ],
    }).compile();

    service = module.get<RpcService>(RpcService);
  });

  it('handles single create_record request', async () => {
    const res = await service.handlePayload(
      {
        jsonrpc: '2.0',
        method: 'create_record',
        params: { user_id: 'u1', category_id: 'cat-1', amount: 100.5 },
        id: 1,
      },
      regularUser,
    );

    expect(res).toMatchObject({
      jsonrpc: '2.0',
      result: { record_id: 'rec-101', status: 'created' },
      id: 1,
    });
  });

  it('handles batch requests including errors (-32601, -32600)', async () => {
    const res = await service.handlePayload(
      [
        {
          jsonrpc: '2.0',
          method: 'create_record',
          params: { user_id: 'u1', category_id: 'cat-2', amount: 100.0 },
          id: 1,
        },
        {
          jsonrpc: '2.0',
          method: 'create_record',
          params: { user_id: 'u1', category_id: 'cat-3', amount: 45.5 },
          id: 2,
        },
        {
          jsonrpc: '2.0',
          method: 'unknown_method',
          id: 3,
        },
      ],
      regularUser,
    );

    expect(Array.isArray(res)).toBe(true);
    expect(res).toHaveLength(3);
    expect(res).toEqual([
      expect.objectContaining({
        jsonrpc: '2.0',
        result: expect.objectContaining({ record_id: 'rec-101', status: 'created' }),
        id: 1,
      }),
      expect.objectContaining({
        jsonrpc: '2.0',
        result: expect.objectContaining({ record_id: 'rec-102', status: 'created' }),
        id: 2,
      }),
      {
        jsonrpc: '2.0',
        error: { code: JSON_RPC_ERRORS.METHOD_NOT_FOUND, message: "Method 'unknown_method' not found" },
        id: 3,
      },
    ]);
  });

  it('returns -32600 error when auditor attempts write via JSON-RPC', async () => {
    const res = await service.handlePayload(
      {
        jsonrpc: '2.0',
        method: 'create_record',
        params: { category_id: 'cat-1', amount: 25 },
        id: 10,
      },
      auditorUser,
    );

    expect(res).toEqual({
      jsonrpc: '2.0',
      error: {
        code: JSON_RPC_ERRORS.INVALID_REQUEST,
        message: 'Auditors have read-only access',
      },
      id: 10,
    });
  });
});
