import { Injectable } from '@nestjs/common';
import { RolesSeeder } from './seed-roles';
import { UsersSeeder } from './seed-users';
import { TournamentsSeeder } from './seed-tournaments';

@Injectable()
export class Seeder {
  constructor(
    private readonly rolesSeeder: RolesSeeder,
    private readonly usersSeeder: UsersSeeder,
    private readonly tournamentsSeeder: TournamentsSeeder,
  ) {}

  async seed() {
    await this.rolesSeeder.seed();
    await this.usersSeeder.seed();
    await this.tournamentsSeeder.seed();
  }
}
