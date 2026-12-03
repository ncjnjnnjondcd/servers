import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { randomUUID } from 'crypto';
import {Category} from './entities/category.entity.js'
@Injectable()
export class CategoryService {
  private categories: Category[];

  create(createCategoryDto: CreateCategoryDto): Category{
    const newCategories: Category = {
          id: randomUUID(),
          name: createCategoryDto.name,
        };
        this.categories.push(newCategories);
        return newCategories;
      }
  

  findAll(): Category[]{
    return this.categories;
  }

  findOne(id: string) {
    const category = this.categories.find((c) => c.id ===id)
    if(!category){
      throw new NotFoundException('Категорію з цим ${id} не найдено')
    }
    return category;
  }


  remove(id: string): {deleted: boolean, id: string} {
    const index = this.categories.findIndex((c) => c.id === id)
    if(index===-1){
      throw new NotFoundException('Категорію з цим ${id} не найдено')
    }
    this.categories.splice(index, 1)
    return {deleted: true, id};
  }
}
