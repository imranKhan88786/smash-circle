import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../common/user-role.enum';
import {
  CreateTournamentDto,
  TournamentRecord,
  TournamentsService,
  UpdateTournamentDto,
} from './tournaments.service';

@Controller('tournaments')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  listTournaments(): Promise<TournamentRecord[]> {
    return this.tournamentsService.listTournaments();
  }

  @Post()
  createTournament(@Body() dto: CreateTournamentDto): Promise<TournamentRecord> {
    return this.tournamentsService.createTournament(dto);
  }

  @Patch(':id')
  updateTournament(
    @Param('id') id: string,
    @Body() dto: UpdateTournamentDto,
  ): Promise<TournamentRecord> {
    return this.tournamentsService.updateTournament(id, dto);
  }

  @Delete(':id')
  deleteTournament(@Param('id') id: string): Promise<void> {
    return this.tournamentsService.deleteTournament(id);
  }
}
