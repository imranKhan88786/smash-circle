import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { DailyGamesController } from './daily-games.controller';
import { DailyGamesService } from './daily-games.service';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [DailyGamesController],
  providers: [DailyGamesService],
})
export class DailyGamesModule {}
