import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { CurrencyService } from '../currency/currency.service.js';
import { User } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';
import { Role } from './roles.enum.js';

describe('AuthService (Argon2 & JWT)', () => {
  let service: AuthService;
  let storedUsers: User[];

  const mockRepo = {
    findOne: vi.fn(
      async ({ where: { name } }: { where: { name: string } }) => storedUsers.find((u) => u.name === name) ?? null,
    ),
    create: vi.fn((data: Partial<User>) => Object.assign(new User(), data)),
    save: vi.fn(async (user: User) => {
      const saved = Object.assign(new User(), user, { id: 'user-uuid-1' });
      storedUsers.push(saved);
      return saved;
    }),
    createQueryBuilder: vi.fn(() => {
      let targetName = '';
      const qb = {
        addSelect: vi.fn(() => qb),
        where: vi.fn((_clause: string, params: { name: string }) => {
          targetName = params.name;
          return qb;
        }),
        getOne: vi.fn(async () => storedUsers.find((u) => u.name === targetName) ?? null),
      };
      return qb;
    }),
  };

  const mockJwtService = {
    signAsync: vi.fn(
      async (payload: Record<string, unknown>) =>
        `signed.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`,
    ),
  };

  beforeEach(async () => {
    storedUsers = [];
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: CurrencyService, useValue: { findOne: vi.fn() } },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('registers a user with Argon2id hash and default role "user"', async () => {
    const result = await service.register({ name: 'alice', password: 'StrongPassword123' });

    expect(result).toEqual({
      id: 'user-uuid-1',
      name: 'alice',
      role: Role.USER,
      default_currency_id: null,
    });
    expect(storedUsers[0].password_hash).toBeDefined();
    expect(storedUsers[0].password_hash?.startsWith('$argon2id$')).toBe(true);
    expect(await argon2.verify(storedUsers[0].password_hash!, 'StrongPassword123')).toBe(true);
  });

  it('throws ConflictException when registering duplicate username', async () => {
    await service.register({ name: 'alice', password: 'StrongPassword123' });
    await expect(service.register({ name: 'alice', password: 'StrongPassword123' })).rejects.toThrow(ConflictException);
  });

  it('issues JWT with role claim on valid login and rejects invalid password', async () => {
    await service.register({ name: 'alice', password: 'StrongPassword123' });

    const loginRes = await service.login({ name: 'alice', password: 'StrongPassword123' });
    expect(loginRes.access_token).toContain('signed.');
    expect(mockJwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-uuid-1',
      name: 'alice',
      role: Role.USER,
    });

    await expect(service.login({ name: 'alice', password: 'WrongPassword' })).rejects.toThrow(UnauthorizedException);
  });
});
