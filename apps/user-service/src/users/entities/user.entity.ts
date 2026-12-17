import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../../auth/roles.enum.js';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, select: false, nullable: true })
  password_hash?: string | null;

  @Column({ type: 'varchar', length: 32, default: Role.USER })
  role: Role;

  @Column({ type: 'uuid', nullable: true })
  default_currency_id: string | null;
}
