import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { JwtPayload } from './jwt.strategy.js';
import { Role } from './roles.enum.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<Omit<User, 'password_hash'>> {
    const name = registerDto.name.trim();
    const existing = await this.usersRepository.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException(`User '${name}' already exists`);
    }

    const passwordHash = await argon2.hash(registerDto.password, {
      type: argon2.argon2id,
    });

    const user = this.usersRepository.create({
      name,
      password_hash: passwordHash,
      role: Role.USER,
      default_currency_id: registerDto.default_currency_id ?? null,
    });

    const saved = await this.usersRepository.save(user);
    return {
      id: saved.id,
      name: saved.name,
      role: saved.role,
      default_currency_id: saved.default_currency_id,
    };
  }

  async login(loginDto: LoginDto): Promise<{ access_token: string }> {
    const name = loginDto.name.trim();
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .where('user.name = :name', { name })
      .getOne();

    if (!user || !user.password_hash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await argon2.verify(user.password_hash, loginDto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: user.id,
      name: user.name,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    return { access_token: accessToken };
  }

  async validateToken(token: string): Promise<{ is_valid: boolean; user_id: string; roles: string[] }> {
    try {
      const cleanToken = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
      const payload = await this.jwtService.verifyAsync<JwtPayload>(cleanToken);
      return {
        is_valid: true,
        user_id: payload.sub,
        roles: [payload.role],
      };
    } catch {
      return {
        is_valid: false,
        user_id: '',
        roles: [],
      };
    }
  }
}
