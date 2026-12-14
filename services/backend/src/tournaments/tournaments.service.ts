import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export type TournamentStatus = 'upcoming' | 'completed' | 'cancelled';

export type TournamentTeamMemberRecord = {
  id: string;
  name: string;
  role: string;
};

export type TournamentRecord = {
  id: string;
  title: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  gamesPlayed: number;
  status: TournamentStatus;
  teamMembers: TournamentTeamMemberRecord[];
  createdAt: string;
  updatedAt: string;
};

export type TournamentTeamMemberDto = {
  name: string;
  role?: string;
};

export type CreateTournamentDto = {
  title: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  gamesPlayed: number;
  teamMembers: TournamentTeamMemberDto[];
};

export type UpdateTournamentDto = Partial<CreateTournamentDto> & {
  status?: TournamentStatus;
};

@Injectable()
export class TournamentsService {
  constructor(private readonly prisma: PrismaService) {}

  async createTournament(dto: CreateTournamentDto): Promise<TournamentRecord> {
    this.validateTournament(dto);
    const tournament = await this.prisma.tournament.create({
      data: {
        title: dto.title.trim(),
        venue: dto.venue.trim(),
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        gamesPlayed: dto.gamesPlayed,
        status: 'upcoming',
        teamMembers: {
          create: dto.teamMembers.map((member) => ({
            name: member.name.trim(),
            role: member.role?.trim() || 'Player',
          })),
        },
      },
      include: { teamMembers: true },
    });
    return this.toTournamentRecord(tournament);
  }

  async listTournaments(): Promise<TournamentRecord[]> {
    const tournaments = await this.prisma.tournament.findMany({
      include: { teamMembers: true },
      orderBy: { startsAt: 'asc' },
    });
    return tournaments.map((tournament) => this.toTournamentRecord(tournament));
  }

  async listUpcomingTournaments(): Promise<TournamentRecord[]> {
    const tournaments = await this.prisma.tournament.findMany({
      where: {
        status: 'upcoming',
        startsAt: { gte: new Date() },
      },
      include: { teamMembers: true },
      orderBy: { startsAt: 'asc' },
    });
    return tournaments.map((tournament) => this.toTournamentRecord(tournament));
  }

  async updateTournament(
    id: string,
    dto: UpdateTournamentDto,
  ): Promise<TournamentRecord> {
    const existing = await this.prisma.tournament.findUnique({
      where: { id },
      include: { teamMembers: true },
    });
    if (!existing) {
      throw new NotFoundException('Tournament not found');
    }

    if (
      dto.status !== undefined &&
      dto.status !== 'upcoming' &&
      dto.status !== 'completed' &&
      dto.status !== 'cancelled'
    ) {
      throw new BadRequestException('Tournament status is invalid');
    }

    const updatedData = {
      title: dto.title ?? existing.title,
      venue: dto.venue ?? existing.venue,
      startsAt: dto.startsAt ?? existing.startsAt.toISOString(),
      endsAt: dto.endsAt ?? existing.endsAt.toISOString(),
      gamesPlayed: dto.gamesPlayed ?? existing.gamesPlayed,
      teamMembers: dto.teamMembers ?? existing.teamMembers.map((member) => ({
        name: member.name,
        role: member.role,
      })),
    };
    this.validateTournament(updatedData);

    const tournament = await this.prisma.$transaction(async (transaction) => {
      await transaction.tournament.update({
        where: { id },
        data: {
          title: updatedData.title.trim(),
          venue: updatedData.venue.trim(),
          startsAt: new Date(updatedData.startsAt),
          endsAt: new Date(updatedData.endsAt),
          gamesPlayed: updatedData.gamesPlayed,
          status: dto.status ?? existing.status,
        },
      });
      if (dto.teamMembers !== undefined) {
        await transaction.tournamentTeamMember.deleteMany({
          where: { tournamentId: id },
        });
        await transaction.tournamentTeamMember.createMany({
          data: dto.teamMembers.map((member) => ({
            tournamentId: id,
            name: member.name.trim(),
            role: member.role?.trim() || 'Player',
          })),
        });
      }
      return transaction.tournament.findUnique({
        where: { id },
        include: { teamMembers: true },
      });
    });
    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }
    return this.toTournamentRecord(tournament);
  }

  async deleteTournament(id: string): Promise<void> {
    const result = await this.prisma.tournament.deleteMany({ where: { id } });
    if (result.count === 0) {
      throw new NotFoundException('Tournament not found');
    }
  }

  private validateTournament(dto: {
    title: string;
    venue: string;
    startsAt: string;
    endsAt: string;
    gamesPlayed: number;
    teamMembers: TournamentTeamMemberDto[];
  }): void {
    if (!dto.title?.trim() || !dto.venue?.trim()) {
      throw new BadRequestException('Tournament title and venue are required');
    }
    if (!Number.isInteger(dto.gamesPlayed) || dto.gamesPlayed < 0) {
      throw new BadRequestException('Games played must be a non-negative whole number');
    }
    if (!Array.isArray(dto.teamMembers)) {
      throw new BadRequestException('Team members are required');
    }
    if (dto.teamMembers.some((member) => !member.name?.trim())) {
      throw new BadRequestException('Every team member needs a name');
    }

    const startsAt = Date.parse(dto.startsAt);
    const endsAt = Date.parse(dto.endsAt);
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
      throw new BadRequestException('Tournament end time must be after its start time');
    }
  }

  private toTournamentRecord(tournament: {
    id: string;
    title: string;
    venue: string;
    startsAt: Date;
    endsAt: Date;
    gamesPlayed: number;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    teamMembers: Array<{ id: string; name: string; role: string }>;
  }): TournamentRecord {
    return {
      id: tournament.id,
      title: tournament.title,
      venue: tournament.venue,
      startsAt: tournament.startsAt.toISOString(),
      endsAt: tournament.endsAt.toISOString(),
      gamesPlayed: tournament.gamesPlayed,
      status: tournament.status as TournamentStatus,
      teamMembers: tournament.teamMembers,
      createdAt: tournament.createdAt.toISOString(),
      updatedAt: tournament.updatedAt.toISOString(),
    };
  }
}
