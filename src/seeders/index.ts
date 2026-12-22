import { Injectable } from '@nestjs/common';
import { RolesSeeder } from './seed-roles';
import { SeedOptions, UsersSeeder } from './seed-users';
import { TournamentsSeeder } from './seed-tournaments';

@Injectable()
export class Seeder {
  constructor(
    private readonly rolesSeeder: RolesSeeder,
    private readonly usersSeeder: UsersSeeder,
    private readonly tournamentsSeeder: TournamentsSeeder,
  ) {}

  async seed(options: SeedOptions) {
    await this.rolesSeeder.seed();
    await this.usersSeeder.seed(options);
    await this.tournamentsSeeder.seed();
  }
}
