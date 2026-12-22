import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterMatchResultDto {
  @ApiProperty({ description: 'Player 1 score', example: 3, minimum: 0 })
  @IsInt()
  @Min(0)
  player1Score: number;

  @ApiProperty({ description: 'Player 2 score', example: 2, minimum: 0 })
  @IsInt()
  @Min(0)
  player2Score: number;
}
