import { Controller, Get } from '@nestjs/common';
import { TournamentRecord, TournamentsService } from './tournaments.service';

@Controller('public/tournaments')
export class PublicTournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  listUpcomingTournaments(): Promise<TournamentRecord[]> {
    return this.tournamentsService.listUpcomingTournaments();
  }
}
