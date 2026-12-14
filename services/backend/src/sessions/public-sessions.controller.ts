import { Controller, Get } from '@nestjs/common';
import { SessionRecord, SessionsService } from './sessions.service';

@Controller('public/sessions')
export class PublicSessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  listUpcomingSessions(): Promise<SessionRecord[]> {
    return this.sessionsService.listUpcomingSessions();
  }
}