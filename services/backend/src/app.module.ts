import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { MembersModule } from './members/members.module';
import { SessionsModule } from './sessions/sessions.module';
import { SiteContentModule } from './site-content/site-content.module';

@Module({
  imports: [AuthModule, MembersModule, SessionsModule, SiteContentModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
