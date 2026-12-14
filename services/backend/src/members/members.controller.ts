import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SafeUser } from '../auth/auth.types';
import { UserRole } from '../common/user-role.enum';
import { CreateMemberDto, MembersService, MemberRecord } from './members.service';

@Controller('members')
@UseGuards(AuthGuard)
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  listMembers(): MemberRecord[] {
    return this.membersService.listMembers();
  }

  @Get('me')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.MEMBER)
  getMyProfile(@CurrentUser() user: SafeUser): MemberRecord | undefined {
    return this.membersService.getMemberForUser(user);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.MEMBER)
  getMember(@Param('id') id: string, @CurrentUser() user: SafeUser): MemberRecord {
    return this.membersService.ensureMemberAccess(id, user);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createMember(@Body() dto: CreateMemberDto): MemberRecord {
    return this.membersService.createMember(dto);
  }
}
