import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { MembersModule } from './members/members.module';
import { SessionsModule } from './sessions/sessions.module';
import { SiteContentModule } from './site-content/site-content.module';
import { TournamentsModule } from './tournaments/tournaments.module';
import { DailyGamesModule } from './daily-games/daily-games.module';

@Module({
  imports: [
    AuthModule,
    MembersModule,
    SessionsModule,
    SiteContentModule,
    TournamentsModule,
    DailyGamesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
