import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import {
  AccessRequestRecord,
  AuthResponse,
  LoginDto,
  NotificationRecord,
  RegisterDto,
  RequestAccessDto,
  SafeUser,
} from './auth.types';
import { CurrentUser } from './current-user.decorator';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { UserRole } from '../common/user-role.enum';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(dto);
  }

  @Post('request-access')
  requestAccess(@Body() dto: RequestAccessDto): Promise<AccessRequestRecord> {
    return this.authService.requestAccess(dto);
  }

  @Get('access-requests')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  listAccessRequests(): AccessRequestRecord[] {
    return this.authService.listAccessRequests();
  }

  @Post('access-requests/:id/approve')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  approveAccessRequest(@Param('id') id: string): Promise<AccessRequestRecord> {
    return this.authService.approveAccessRequest(id);
  }

  @Get('notifications')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  listNotifications(): NotificationRecord[] {
    return this.authService.listNotifications();
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getCurrentUser(@CurrentUser() user: SafeUser): SafeUser {
    return user;
  }
}
