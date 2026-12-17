import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../auth/roles.enum.js';
import { CurrencyService } from '../currency/currency.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly currencyService: CurrencyService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    let defaultCurrencyId: string | null = null;
    if (createUserDto.default_currency_id) {
      await this.currencyService.findOne(createUserDto.default_currency_id);
      defaultCurrencyId = createUserDto.default_currency_id;
    }

    const user = this.usersRepository.create({
      name: createUserDto.name.trim(),
      default_currency_id: defaultCurrencyId,
    });
    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Користувача з ID ${id} не знайдено`);
    }
    return user;
  }

  async updateRole(id: string, role: Role): Promise<User> {
    const user = await this.findOne(id);
    user.role = role;
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
    return { deleted: true, id };
  }
}
