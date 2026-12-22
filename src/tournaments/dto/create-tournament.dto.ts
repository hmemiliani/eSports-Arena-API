import { IsString, IsNotEmpty, IsInt, Min, IsDate } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateTournamentDto {
  @ApiProperty({ description: 'Tournament name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Tournament Description' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'Tournament start date (ISO 8601)',
    example: '2027-03-01',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  startDate: Date;

  @ApiProperty({
    description: 'Tournament end date (ISO 8601), after the start date',
    example: '2027-03-15',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  endDate: Date;

  @ApiProperty({ description: 'Maximum number of participants', example: 16 })
  @IsInt()
  @Min(2)
  maxParticipants: number;
}
