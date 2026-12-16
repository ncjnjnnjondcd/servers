import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { randomUUID } from 'crypto';
import { Category } from './entities/category.entity.js';
@Injectable()
export class CategoryService {
  private categories: Category[] = [];

  create(createCategoryDto: CreateCategoryDto): Category {
    const newCategory: Category = {
      id: randomUUID(),
      name: createCategoryDto.name,
    };
    this.categories.push(newCategory);
    return newCategory;
  }

  findAll(): Category[] {
    return this.categories;
  }

  findOne(id: string): Category {
    const category = this.categories.find((c) => c.id === id);
    if (!category) {
      throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
    }
    return category;
  }

  remove(id: string): { deleted: boolean; id: string } {
    const index = this.categories.findIndex((c) => c.id === id);
    if (index === -1) {
      throw new NotFoundException(`Категорію з ID ${id} не знайдено`);
    }
    this.categories.splice(index, 1);
    return { deleted: true, id };
  }
}
