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
import { CurrentUser } from '../auth/current-user.decorator';
import { SafeUser } from '../auth/auth.types';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../common/user-role.enum';
import {
  CreateSessionDto,
  SessionRecord,
  SessionRegistrationRecord,
  SessionsService,
  UpdateSessionDto,
} from './sessions.service';

@Controller('sessions')
@UseGuards(AuthGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  listSessions(): Promise<SessionRecord[]> {
    return this.sessionsService.listSessions();
  }

  @Get('me/registrations')
  listMyRegistrations(
    @CurrentUser() user: SafeUser,
  ): Promise<SessionRegistrationRecord[]> {
    return this.sessionsService.listMemberRegistrations(user.id);
  }

  @Post(':id/registrations')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MEMBER)
  registerForSession(
    @Param('id') id: string,
    @CurrentUser() user: SafeUser,
  ): Promise<SessionRegistrationRecord> {
    return this.sessionsService.registerMember(id, user.id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createSession(@Body() dto: CreateSessionDto): Promise<SessionRecord> {
    return this.sessionsService.createSession(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateSession(
    @Param('id') id: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<SessionRecord> {
    return this.sessionsService.updateSession(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  deleteSession(@Param('id') id: string): Promise<void> {
    return this.sessionsService.deleteSession(id);
  }
}