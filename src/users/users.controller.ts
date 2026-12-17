import { Body, Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UsersService } from './users.service.js';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('user')
  @Roles(Role.ADMIN)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get('users')
  @Roles(Role.AUDITOR, Role.ADMIN)
  findAll() {
    return this.usersService.findAll();
  }

  @Get('user/:id')
  @Roles(Role.USER, Role.AUDITOR, Role.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthUser) {
    if (currentUser.role === Role.USER && currentUser.userId !== id) {
      throw new NotFoundException(`Користувача з ID ${id} не знайдено`);
    }
    return this.usersService.findOne(id);
  }

  @Patch('user/:id/role')
  @Roles(Role.ADMIN)
  updateRole(@Param('id', ParseUUIDPipe) id: string, @Body() updateUserRoleDto: UpdateUserRoleDto) {
    return this.usersService.updateRole(id, updateUserRoleDto.role);
  }

  @Delete('user/:id')
  @Roles(Role.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
