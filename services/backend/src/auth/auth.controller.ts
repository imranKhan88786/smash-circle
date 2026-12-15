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
  UpdateUserDto,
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

  @Post('access-requests/:id/reject')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  rejectAccessRequest(@Param('id') id: string): Promise<AccessRequestRecord> {
    return this.authService.rejectAccessRequest(id);
  }

  @Get('notifications')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  listNotifications(): NotificationRecord[] {
    return this.authService.listNotifications();
  }

  @Get('users')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  listUsers(): Promise<SafeUser[]> {
    return this.authService.listUsers();
  }

  @Patch('users/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: SafeUser,
  ): Promise<SafeUser> {
    return this.authService.updateUser(id, dto, user.id);
  }

  @Delete('users/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  deleteUser(
    @Param('id') id: string,
    @CurrentUser() user: SafeUser,
  ): Promise<void> {
    return this.authService.deleteUser(id, user.id);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getCurrentUser(@CurrentUser() user: SafeUser): SafeUser {
    return user;
  }
}
