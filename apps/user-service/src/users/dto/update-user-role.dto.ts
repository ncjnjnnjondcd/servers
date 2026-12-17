import { IsEnum } from 'class-validator';
import { Role } from '../../auth/roles.enum.js';

export class UpdateUserRoleDto {
  @IsEnum(Role)
  role: Role;
}
