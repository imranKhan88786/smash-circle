import { Test, TestingModule } from '@nestjs/testing';
import { MembersModule } from './members.module';
import { MembersService } from './members.service';
import { UserRole } from '../common/user-role.enum';

describe('MembersService', () => {
  let service: MembersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [MembersModule],
    }).compile();

    service = module.get<MembersService>(MembersService);
  });

  it('creates a member record for an admin', async () => {
    const member = await service.createMember({
      email: 'player@example.com',
      fullName: 'Player One',
      phone: '+123456789',
      status: 'active',
      role: UserRole.MEMBER,
    });

    expect(member).toEqual(
      expect.objectContaining({
        email: 'player@example.com',
        fullName: 'Player One',
      }),
    );
  });

  it('lists members in the registry', async () => {
    await service.createMember({
      email: 'player2@example.com',
      fullName: 'Player Two',
      phone: '+123456780',
      status: 'active',
      role: UserRole.MEMBER,
    });

    const members = await service.listMembers();
    expect(members.length).toBeGreaterThanOrEqual(1);
  });
});
