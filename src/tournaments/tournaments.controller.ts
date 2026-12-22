import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Query,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TournamentsService } from './tournaments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ListTournamentsDto } from './dto/list-tournaments.dto';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';

@ApiTags('Tournaments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @ApiOperation({ summary: 'Get all tournaments' })
  @ApiResponse({
    status: 200,
    description: 'Tournament list obtained successfully.',
  })
  @Get()
  findAll(@Query() { page, limit }: ListTournamentsDto) {
    return this.tournamentsService.findAll(page, limit);
  }

  @ApiOperation({ summary: 'Create a new tournament' })
  @ApiResponse({ status: 201, description: 'Tournament created successfully.' })
  @Roles('Admin')
  @Post()
  async create(@Body() createTournamentDto: CreateTournamentDto) {
    return this.tournamentsService.create(createTournamentDto);
  }

  @ApiOperation({ summary: 'Get details of a tournament' })
  @ApiParam({ name: 'id', description: 'Tournament ID' })
  @ApiResponse({
    status: 200,
    description: 'Tournament details obtained successfully.',
  })
  @ApiResponse({ status: 404, description: 'Tournament not found.' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tournamentsService.findOneById(id);
  }

  @ApiOperation({ summary: 'Delete a tournament' })
  @ApiParam({ name: 'id', description: 'Tournament ID' })
  @ApiResponse({ status: 200, description: 'Tournament successfully removed.' })
  @ApiResponse({ status: 404, description: 'Tournament not found.' })
  @Roles('Admin')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.tournamentsService.remove(id);
    return { message: 'Tournament successfully removed.' };
  }

  @ApiOperation({ summary: 'Join a tournament' })
  @ApiParam({ name: 'id', description: 'Tournament ID' })
  @ApiResponse({
    status: 201,
    description: 'User joined the tournament successfully.',
  })
  @ApiResponse({ status: 404, description: 'Tournament or user not found.' })
  @Post(':id/join')
  async joinTournament(
    @Param('id', ParseIntPipe) tournamentId: number,
    @Request() req,
  ) {
    return this.tournamentsService.addPlayerToTournament(
      tournamentId,
      req.user.userId,
    );
  }

  @ApiOperation({ summary: 'Organizing matches in a tournament' })
  @ApiParam({ name: 'id', description: 'Tournament ID' })
  @ApiResponse({
    status: 201,
    description: 'Matches organized correctly.',
  })
  @ApiResponse({ status: 404, description: 'Tournament not found.' })
  @Roles('Admin')
  @Post(':id/organize-matches')
  async organizeMatches(@Param('id', ParseIntPipe) tournamentId: number) {
    return this.tournamentsService.organizeMatches(tournamentId);
  }

  @ApiOperation({ summary: 'Get the tournament ranking' })
  @ApiParam({ name: 'id', description: 'Tournament ID' })
  @ApiResponse({
    status: 200,
    description: 'Tournament ranking obtained successfully.',
  })
  @ApiResponse({ status: 404, description: 'Tournament not found.' })
  @Get(':id/leaderboard')
  async getLeaderboard(@Param('id', ParseIntPipe) tournamentId: number) {
    return this.tournamentsService.getLeaderboard(tournamentId);
  }
}
