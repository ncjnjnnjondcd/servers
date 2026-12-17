import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CurrencyService } from './currency.service.js';
import { CreateCurrencyDto } from './dto/create-currency.dto.js';

@Controller('currency')
export class CurrencyController {
  constructor(private readonly currencyService: CurrencyService) {}

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() createCurrencyDto: CreateCurrencyDto) {
    return this.currencyService.create(createCurrencyDto);
  }

  @Get()
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findAll() {
    return this.currencyService.findAll();
  }

  @Get(':id')
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.currencyService.findOne(id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.currencyService.remove(id);
  }
}
