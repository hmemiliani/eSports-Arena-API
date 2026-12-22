import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { DataSource, LessThan } from 'typeorm';
import { Seeder } from '../seeders/index';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { User } from '../users/entities/user.entity';

export const DEMO_PLAYERS = ['Nova', 'Rayo', 'Lince', 'Puma', 'Eco', 'Vega'];

const ONE_HOUR = 60 * 60 * 1000;

@Injectable()
export class DemoService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly seeder: Seeder,
    private readonly jwtService: JwtService,
  ) {}

  /** Empties the database and loads the sample data. */
  async reset() {
    const [{ name }] = await this.dataSource.query(
      'SELECT current_database() AS name',
    );
    if (!name.endsWith('_demo')) {
      throw new Error(
        `DEMO=true empties the database, so its name must end in "_demo" (got "${name}").`,
      );
    }

    await this.dataSource.synchronize(true);
    // Nobody knows this password: visitors get temporary tokens instead.
    const password = randomBytes(24).toString('hex');
    await this.seeder.seed({ players: DEMO_PLAYERS, password });
  }

  /** Temporary tokens to try the API as an administrator and as each player. */
  async createSession() {
    await this.dataSource
      .getRepository(Tournament)
      .delete({ createdAt: LessThan(new Date(Date.now() - ONE_HOUR)) });

    const users = await this.dataSource
      .getRepository(User)
      .find({ order: { id: 'ASC' } });

    const sessions = users.map(({ id, username, role }) => ({
      username,
      role: role.name,
      token: this.jwtService.sign({ sub: id, username, role: role.name }),
    }));

    return {
      admin: sessions.find(({ role }) => role === 'Admin'),
      players: sessions.filter(({ role }) => role === 'Player'),
    };
  }
}
