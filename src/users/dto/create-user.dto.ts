import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'john_doe', description: 'The username of the user' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({
    example: 'password123',
    description: 'The password of the user',
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    example: 'Player',
    description: 'The role of the user',
    enum: ['Player', 'Admin'],
    required: false,
  })
  @IsString()
  @IsOptional()
  role?: string;
}
