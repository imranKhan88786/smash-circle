import { Injectable, NotFoundException } from '@nestjs/common';
import { SafeUser, StoredUser } from '../auth/auth.types';
import { UserRole } from '../common/user-role.enum';

export type MemberRecord = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  status: 'active' | 'inactive';
  role: UserRole;
  joinedAt: string;
  createdBy: string;
};

export type CreateMemberDto = {
  email: string;
  fullName: string;
  phone: string;
  status?: 'active' | 'inactive';
  role?: UserRole;
};

@Injectable()
export class MembersService {
  private readonly members: MemberRecord[] = [];

  createMember(dto: CreateMemberDto): MemberRecord {
    const member: MemberRecord = {
      id: `member_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      email: dto.email.trim().toLowerCase(),
      fullName: dto.fullName.trim(),
      phone: dto.phone.trim(),
      status: dto.status ?? 'active',
      role: dto.role ?? UserRole.MEMBER,
      joinedAt: new Date().toISOString(),
      createdBy: 'system',
    };

    this.members.push(member);
    return member;
  }

  listMembers(): MemberRecord[] {
    return this.members;
  }

  getMemberById(id: string): MemberRecord | undefined {
    return this.members.find((member) => member.id === id);
  }

  getMemberForUser(user: SafeUser | StoredUser): MemberRecord | undefined {
    return this.members.find((member) => member.email === user.email);
  }

  ensureMemberAccess(id: string, currentUser: SafeUser): MemberRecord {
    const member = this.getMemberById(id);

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    if (currentUser.role === UserRole.MEMBER && member.email !== currentUser.email) {
      throw new NotFoundException('Member not found');
    }

    return member;
  }
}
