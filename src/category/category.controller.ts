import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CategoryService } from './category.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';

@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post('global')
  @Roles(Role.ADMIN)
  createGlobal(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.createGlobal(createCategoryDto);
  }

  @Post()
  @Roles(Role.USER, Role.ADMIN)
  create(@Body() createCategoryDto: CreateCategoryDto, @CurrentUser() currentUser: AuthUser) {
    return this.categoryService.createPersonal(createCategoryDto, currentUser.userId);
  }

  @Get()
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findAll(@CurrentUser() currentUser: AuthUser) {
    return this.categoryService.findAll(currentUser);
  }

  @Get(':id')
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthUser) {
    return this.categoryService.findOne(id, currentUser);
  }

  @Delete(':id')
  @Roles(Role.USER, Role.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthUser) {
    return this.categoryService.remove(id, currentUser);
  }
}
