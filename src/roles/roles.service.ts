import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './entities/role.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
  ) {}

  findAll(): Promise<Role[]> {
    return this.rolesRepository.find();
  }

  async create(role: Role): Promise<Role> {
    const existing = await this.rolesRepository.findOne({
      where: { name: role.name },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException(`The role ${role.name} already exists.`);
    }
    return this.rolesRepository.save(role);
  }

  async findOneByName(name: string): Promise<Role> {
    const role = await this.rolesRepository.findOneBy({ name });
    if (!role) {
      throw new NotFoundException(`Role ${name} not found.`);
    }
    return role;
  }

  async remove(id: number): Promise<{ message: string }> {
    const result = await this.rolesRepository.softDelete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Role with ID ${id} not found.`);
    }
    return { message: 'Role successfully deleted.' };
  }
}
