import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  DeleteDateColumn,
} from 'typeorm';
import { Role } from '../../roles/entities/role.entity';
import { Tournament } from '../../tournaments/entities/tournament.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  // Never selected by default, so it cannot leak through relations.
  @Column({ select: false })
  password: string;

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  role: Role;

  @ManyToMany(() => Tournament, (tournament) => tournament.participants)
  tournaments: Tournament[];

  @DeleteDateColumn()
  deletedAt?: Date;
}
