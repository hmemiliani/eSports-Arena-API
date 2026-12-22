import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tournament } from './entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { Match } from '../matches/entities/match.entity';
import { CreateTournamentDto } from './dto/create-tournament.dto';

@Injectable()
export class TournamentsService {
  constructor(
    @InjectRepository(Tournament)
    private tournamentsRepository: Repository<Tournament>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Match)
    private matchesRepository: Repository<Match>,
  ) {}

  async findAll(
    page: number,
    limit: number,
  ): Promise<{ data: Tournament[]; count: number }> {
    const [data, count] = await this.tournamentsRepository.findAndCount({
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, count };
  }

  async create(createTournamentDto: CreateTournamentDto): Promise<Tournament> {
    const { name, startDate, endDate } = createTournamentDto;

    if (startDate >= endDate) {
      throw new BadRequestException(
        'The start date must be before the end date.',
      );
    }

    if (await this.tournamentsRepository.existsBy({ name })) {
      throw new ConflictException(`The tournament ${name} already exists.`);
    }

    const tournament = this.tournamentsRepository.create(createTournamentDto);
    return this.tournamentsRepository.save(tournament);
  }

  async findOneById(id: number): Promise<Tournament> {
    const tournament = await this.tournamentsRepository.findOne({
      where: { id },
      relations: ['participants'],
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found.');
    }

    return tournament;
  }

  async remove(id: number): Promise<void> {
    const { affected } = await this.tournamentsRepository.delete(id);

    if (!affected) {
      throw new NotFoundException('Tournament not found.');
    }
  }

  async addPlayerToTournament(tournamentId: number, userId: number) {
    const tournament = await this.tournamentsRepository.findOne({
      where: { id: tournamentId },
      relations: ['participants', 'matches'],
    });
    if (!tournament) {
      throw new NotFoundException('Tournament not found.');
    }

    const isUserInTournament = tournament.participants.some(
      (user) => user.id === userId,
    );
    if (isUserInTournament) {
      throw new BadRequestException(
        'The user is already registered for this tournament.',
      );
    }

    if (tournament.matches.length > 0) {
      throw new BadRequestException(
        'The matches have already been organized, so registration is closed.',
      );
    }

    if (tournament.endDate < new Date()) {
      throw new BadRequestException('The tournament has already ended.');
    }

    if (tournament.participants.length >= tournament.maxParticipants) {
      throw new BadRequestException(
        'The tournament has reached the maximum number of participants.',
      );
    }

    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    tournament.participants.push(user);
    return this.tournamentsRepository.save(tournament);
  }

  async organizeMatches(tournamentId: number) {
    const tournament = await this.tournamentsRepository.findOne({
      where: { id: tournamentId },
      relations: ['participants', 'matches'],
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found.');
    }

    if (tournament.matches.length > 0) {
      throw new BadRequestException('The matches have already been organized.');
    }

    if (tournament.participants.length < 2) {
      throw new BadRequestException(
        'At least two participants are needed to organize matches.',
      );
    }

    const players = [...tournament.participants];

    const newMatches: Match[] = [];

    while (players.length > 1) {
      const player1 = players.splice(
        Math.floor(Math.random() * players.length),
        1,
      )[0];
      const player2 = players.splice(
        Math.floor(Math.random() * players.length),
        1,
      )[0];

      newMatches.push(
        this.matchesRepository.create({
          tournament: { id: tournament.id },
          player1,
          player2,
        }),
      );
    }

    // Saved together: either every match is created or none is.
    const matches = await this.matchesRepository.save(newMatches);

    return {
      ...tournament,
      matches,
      // With an odd number of players, one is left without a rival.
      unpairedPlayer: players[0] ?? null,
    };
  }

  async getLeaderboard(
    tournamentId: number,
  ): Promise<{ user: User; wins: number }[]> {
    const tournament = await this.tournamentsRepository.findOne({
      where: { id: tournamentId },
      relations: ['participants', 'matches'],
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found.');
    }

    const winsByUser = new Map<number, number>();
    for (const { winnerId } of tournament.matches) {
      if (winnerId) {
        winsByUser.set(winnerId, (winsByUser.get(winnerId) ?? 0) + 1);
      }
    }

    return tournament.participants
      .map((user) => ({ user, wins: winsByUser.get(user.id) ?? 0 }))
      .sort(
        (a, b) =>
          b.wins - a.wins || a.user.username.localeCompare(b.user.username),
      );
  }
}
