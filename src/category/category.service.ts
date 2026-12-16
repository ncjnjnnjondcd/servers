import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { Category } from './entities/category.entity.js';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async createPersonal(createCategoryDto: CreateCategoryDto, userId: string): Promise<Category> {
    const category = this.categoryRepository.create({
      name: createCategoryDto.name.trim(),
      is_global: false,
      user_id: userId,
    });
    return this.categoryRepository.save(category);
  }

  async createGlobal(createCategoryDto: CreateCategoryDto): Promise<Category> {
    const category = this.categoryRepository.create({
      name: createCategoryDto.name.trim(),
      is_global: true,
      user_id: null,
    });
    return this.categoryRepository.save(category);
  }

  async findAll(currentUser?: AuthUser): Promise<Category[]> {
    if (currentUser && currentUser.role === Role.USER) {
      return this.categoryRepository.find({
        where: [{ is_global: true }, { user_id: currentUser.userId }],
      });
    }
    return this.categoryRepository.find();
  }

  async findOne(id: string, currentUser?: AuthUser): Promise<Category> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
    }
    if (
      currentUser &&
      currentUser.role === Role.USER &&
      !category.is_global &&
      category.user_id !== currentUser.userId
    ) {
      throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
    }
    return category;
  }

  async remove(id: string, currentUser?: AuthUser): Promise<{ deleted: boolean; id: string }> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
    }

    if (currentUser && currentUser.role === Role.USER) {
      if (category.is_global) {
        throw new ForbiddenException('Only administrators can delete global categories');
      }
      if (category.user_id !== currentUser.userId) {
        throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
      }
    }

    await this.categoryRepository.remove(category);
    return { deleted: true, id };
  }
}
