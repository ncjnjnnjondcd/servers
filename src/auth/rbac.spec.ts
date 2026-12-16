import { ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CategoryController } from '../category/category.controller.js';
import { CategoryService } from '../category/category.service.js';
import { RecordController } from '../record/record.controller.js';
import { RecordService } from '../record/record.service.js';
import { UsersController } from '../users/users.controller.js';
import { UsersService } from '../users/users.service.js';
import { RolesGuard } from './guards/roles.guard.js';
import { Role } from './roles.enum.js';

describe('RBAC & Ownership Enforcement', () => {
  const getHandler = (proto: object, method: string): object =>
    Object.getOwnPropertyDescriptor(proto, method)?.value as object;

  const createMockContext = (handler: object, controllerClass: object, role?: Role): ExecutionContext =>
    ({
      getHandler: () => handler,
      getClass: () => controllerClass,
      switchToHttp: () => ({
        getRequest: () => (role ? { user: { userId: 'u1', name: 'test', role } } : {}),
      }),
    }) as unknown as ExecutionContext;

  it('RolesGuard enforces @Roles metadata and throws 403 Forbidden for unauthorized roles', () => {
    const reflector = new Reflector();
    const guard = new RolesGuard(reflector);

    const usersFindAll = getHandler(UsersController.prototype, 'findAll');
    const categoryCreateGlobal = getHandler(CategoryController.prototype, 'createGlobal');
    const recordCreate = getHandler(RecordController.prototype, 'create');

    // UsersController.findAll requires AUDITOR or ADMIN
    expect(() => guard.canActivate(createMockContext(usersFindAll, UsersController, Role.USER))).toThrow(
      ForbiddenException,
    );

    expect(guard.canActivate(createMockContext(usersFindAll, UsersController, Role.AUDITOR))).toBe(true);

    // CategoryController.createGlobal requires ADMIN
    expect(() => guard.canActivate(createMockContext(categoryCreateGlobal, CategoryController, Role.USER))).toThrow(
      ForbiddenException,
    );

    expect(() => guard.canActivate(createMockContext(categoryCreateGlobal, CategoryController, Role.AUDITOR))).toThrow(
      ForbiddenException,
    );

    expect(guard.canActivate(createMockContext(categoryCreateGlobal, CategoryController, Role.ADMIN))).toBe(true);

    // RecordController.create forbids AUDITOR
    expect(() => guard.canActivate(createMockContext(recordCreate, RecordController, Role.AUDITOR))).toThrow(
      ForbiddenException,
    );
  });

  it('UsersController returns 404 when regular user accesses another user profile', async () => {
    const mockUsersService = {
      findOne: vi.fn(async (id: string) => ({ id, name: 'other', role: Role.USER })),
    } as unknown as UsersService;
    const controller = new UsersController(mockUsersService);

    expect(() =>
      controller.findOne('other-user-id', {
        userId: 'my-user-id',
        name: 'me',
        role: Role.USER,
      }),
    ).toThrow(NotFoundException);

    await expect(
      controller.findOne('other-user-id', {
        userId: 'auditor-id',
        name: 'auditor',
        role: Role.AUDITOR,
      }),
    ).resolves.toMatchObject({ id: 'other-user-id' });
  });

  it('RecordController returns 404 when regular user accesses or filters another user records', async () => {
    const mockRecordService = {
      findOne: vi.fn(async () => ({
        id: 'rec-1',
        user_id: 'other-user-id',
        category_id: 'cat-1',
        amount: 100,
      })),
      findByFilter: vi.fn(async () => []),
      remove: vi.fn(),
    } as unknown as RecordService;
    const controller = new RecordController(mockRecordService);

    await expect(controller.findOne('rec-1', { userId: 'my-user-id', name: 'me', role: Role.USER })).rejects.toThrow(
      NotFoundException,
    );

    expect(() =>
      controller.findFiltered({ userId: 'my-user-id', name: 'me', role: Role.USER }, 'other-user-id'),
    ).toThrow(NotFoundException);

    // Auditor can read any user's record
    await expect(
      controller.findOne('rec-1', { userId: 'auditor-id', name: 'aud', role: Role.AUDITOR }),
    ).resolves.toMatchObject({ id: 'rec-1' });
  });

  it('CategoryService blocks user from deleting global categories (403) or others personal categories (404)', async () => {
    const mockCategoryRepo = {
      findOne: vi.fn(async ({ where: { id } }: { where: { id: string } }) => {
        if (id === 'global-cat') {
          return { id: 'global-cat', name: 'Global', is_global: true, user_id: null };
        }
        return { id: 'other-cat', name: 'Other', is_global: false, user_id: 'other-user' };
      }),
      remove: vi.fn(),
    };

    const service = new CategoryService(mockCategoryRepo as never);

    await expect(service.remove('global-cat', { userId: 'my-user', name: 'me', role: Role.USER })).rejects.toThrow(
      ForbiddenException,
    );

    await expect(service.remove('other-cat', { userId: 'my-user', name: 'me', role: Role.USER })).rejects.toThrow(
      NotFoundException,
    );
  });
});
