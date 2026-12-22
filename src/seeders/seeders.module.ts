import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesSeeder } from './seed-roles';
import { UsersSeeder } from './seed-users';
import { TournamentsSeeder } from './seed-tournaments';
import { Seeder } from './index';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { Tournament } from '../tournaments/entities/tournament.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Role, Tournament])],
  providers: [RolesSeeder, UsersSeeder, TournamentsSeeder, Seeder],
  exports: [Seeder],
})
export class SeedersModule {}
