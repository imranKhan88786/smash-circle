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
  CreateDailyGameDto,
  DailyGameRecord,
  DailyGamesService,
  UpdateDailyGameDto,
} from './daily-games.service';

@Controller('daily-games')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class DailyGamesController {
  constructor(private readonly dailyGamesService: DailyGamesService) {}

  @Get()
  listDailyGames(): Promise<DailyGameRecord[]> {
    return this.dailyGamesService.listDailyGames();
  }

  @Post()
  createDailyGame(@Body() dto: CreateDailyGameDto): Promise<DailyGameRecord> {
    return this.dailyGamesService.createDailyGame(dto);
  }

  @Patch(':id')
  updateDailyGame(
    @Param('id') id: string,
    @Body() dto: UpdateDailyGameDto,
  ): Promise<DailyGameRecord> {
    return this.dailyGamesService.updateDailyGame(id, dto);
  }

  @Post(':id/post')
  markDailyGamePosted(@Param('id') id: string): Promise<DailyGameRecord> {
    return this.dailyGamesService.markDailyGamePosted(id);
  }

  @Delete(':id')
  deleteDailyGame(@Param('id') id: string): Promise<void> {
    return this.dailyGamesService.deleteDailyGame(id);
  }
}
