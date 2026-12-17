import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CreateRecordDto } from './dto/create-record.dto.js';
import { RecordService } from './record.service.js';

@Controller('record')
export class RecordController {
  constructor(private readonly recordService: RecordService) {}

  @Post()
  @Roles(Role.USER, Role.ADMIN)
  create(@Body() createRecordDto: CreateRecordDto, @CurrentUser() currentUser: AuthUser) {
    if (currentUser.role === Role.USER && createRecordDto.user_id !== currentUser.userId) {
      throw new NotFoundException(`Користувача з ID ${createRecordDto.user_id} не знайдено`);
    }
    return this.recordService.create(createRecordDto, currentUser.accessToken);
  }

  @Get()
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findFiltered(
    @CurrentUser() currentUser: AuthUser,
    @Query('user_id') userId?: string,
    @Query('category_id') categoryId?: string,
  ) {
    const normalizedUserId = userId?.trim();
    const normalizedCategoryId = categoryId?.trim();

    if (!normalizedUserId && !normalizedCategoryId) {
      throw new BadRequestException({
        error: 'invalid_request',
        message: "At least one query parameter ('user_id' or 'category_id') is required for filtration",
      });
    }

    if (currentUser.role === Role.USER) {
      if (normalizedUserId && normalizedUserId !== currentUser.userId) {
        throw new NotFoundException(`Користувача з ID ${normalizedUserId} не знайдено`);
      }
      return this.recordService.findByFilter(currentUser.userId, normalizedCategoryId);
    }

    return this.recordService.findByFilter(normalizedUserId, normalizedCategoryId);
  }

  @Get(':id')
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  async findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthUser) {
    const record = await this.recordService.findOne(id);
    if (currentUser.role === Role.USER && record.user_id !== currentUser.userId) {
      throw new NotFoundException(`Запис з ID ${id} не знайдено`);
    }
    return record;
  }

  @Delete(':id')
  @Roles(Role.USER, Role.ADMIN)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthUser) {
    const record = await this.recordService.findOne(id);
    if (currentUser.role === Role.USER && record.user_id !== currentUser.userId) {
      throw new NotFoundException(`Запис з ID ${id} не знайдено`);
    }
    return this.recordService.remove(id);
  }
}
