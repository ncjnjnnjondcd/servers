import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCurrencyDto } from './dto/create-currency.dto.js';
import { Currency } from './entities/currency.entity.js';

@Injectable()
export class CurrencyService {
  constructor(
    @InjectRepository(Currency)
    private readonly currencyRepository: Repository<Currency>,
  ) {}

  async create(createCurrencyDto: CreateCurrencyDto): Promise<Currency> {
    const code = createCurrencyDto.code.trim().toUpperCase();
    const existing = await this.currencyRepository.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException(`Currency with code '${code}' already exists`);
    }

    const currency = this.currencyRepository.create({
      code,
      rate: createCurrencyDto.rate,
    });
    return this.currencyRepository.save(currency);
  }

  async findAll(): Promise<Currency[]> {
    return this.currencyRepository.find();
  }

  async findOne(id: string): Promise<Currency> {
    const currency = await this.currencyRepository.findOne({ where: { id } });
    if (!currency) {
      throw new NotFoundException(`Валюту з ID ${id} не знайдено`);
    }
    return currency;
  }

  async findByCode(code: string): Promise<Currency> {
    const normalized = code.trim().toUpperCase();
    const currency = await this.currencyRepository.findOne({ where: { code: normalized } });
    if (!currency) {
      throw new NotFoundException(`Валюту з кодом ${normalized} не знайдено`);
    }
    return currency;
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const currency = await this.findOne(id);
    await this.currencyRepository.remove(currency);
    return { deleted: true, id };
  }
}
