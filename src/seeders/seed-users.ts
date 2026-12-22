import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersSeeder {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly configService: ConfigService,
  ) {}

  async seed() {
    const adminRole = await this.roleRepository.findOne({
      where: { name: 'Admin' },
    });
    const playerRole = await this.roleRepository.findOne({
      where: { name: 'Player' },
    });

    if (!adminRole || !playerRole) {
      throw new Error(
        'Roles "Admin" and "Player" must exist before seeding users.',
      );
    }

    const password = await bcrypt.hash(
      this.configService.getOrThrow<string>('SEED_PASSWORD'),
      10,
    );

    const users = [
      {
        username: 'admin',
        password,
        role: adminRole,
      },
      {
        username: 'player1',
        password,
        role: playerRole,
      },
      {
        username: 'player2',
        password,
        role: playerRole,
      },
      {
        username: 'player3',
        password,
        role: playerRole,
      },
    ];

    for (const userData of users) {
      const existingUser = await this.userRepository.findOne({
        where: { username: userData.username },
      });

      if (!existingUser) {
        const newUser = this.userRepository.create(userData);
        await this.userRepository.save(newUser);
      }
    }
  }
}
