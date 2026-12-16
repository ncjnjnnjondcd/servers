import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CreateRecordDto } from './dto/create-record.dto.js';
import { RecordService } from './record.service.js';

@Controller('record')
export class RecordController {
  constructor(private readonly recordService: RecordService) {}

  @Post()
  create(@Body() createRecordDto: CreateRecordDto) {
    return this.recordService.create(createRecordDto ?? ({} as CreateRecordDto));
  }

  @Get()
  findFiltered(
    @Query('user_id') userId?: string,
    @Query('category_id') categoryId?: string,
  ) {
    const normalizedUserId = userId?.trim();
    const normalizedCategoryId = categoryId?.trim();

    if (!normalizedUserId && !normalizedCategoryId) {
      throw new BadRequestException({
        error: 'invalid_request',
        message:
          "At least one query parameter ('user_id' or 'category_id') is required for filtration",
      });
    }

    return this.recordService.findByFilter(normalizedUserId, normalizedCategoryId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.recordService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.recordService.remove(id);
  }
}
