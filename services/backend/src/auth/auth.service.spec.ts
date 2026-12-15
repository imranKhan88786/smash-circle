import { AuthService } from './auth.service';
import { UserRole } from '../common/user-role.enum';

describe('AuthService', () => {
  it('always assigns public registrations the member role', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) => ({
          id: 'member-id',
          ...data,
          createdAt: new Date('2026-11-05T12:00:00.000Z'),
        })),
      },
    };
    const service = new AuthService(prisma as never);

    const response = await service.register({
      username: 'new-player',
      email: 'player@example.com',
      fullName: 'New Player',
      password: 'a-strong-password',
      role: UserRole.ADMIN,
    });

    expect(response.user.role).toBe(UserRole.MEMBER);
  });

  it('reserves the default admin identity and blocks changes to it', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
    };
    const service = new AuthService(prisma as never);

    await expect(
      service.register({
        username: 'imran',
        email: 'imran@smashcircle.io',
        fullName: 'Imran Admin',
        password: 'a-strong-password',
      }),
    ).rejects.toThrow('Default admin identity is reserved');

    await expect(
      service.register({
        username: 'someone-else',
        email: 'imran@smashcircle.io',
        fullName: 'New Player',
        password: 'a-strong-password',
      }),
    ).rejects.toThrow('Default admin identity is reserved');
  });

  it('creates and approves access requests with admin notifications', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) => ({
          id: 'member-id',
          ...data,
          createdAt: new Date('2026-11-05T12:00:00.000Z'),
        })),
      },
    };
    const service = new AuthService(prisma as never);

    const request = await service.requestAccess({
      fullName: 'New prospect',
      email: 'prospect@example.com',
      phone: '9738948943',
      purpose: 'Tournament entry',
    });

    expect(request.status).toBe('pending');

    const approved = await service.approveAccessRequest(request.id);
    expect(approved.status).toBe('approved');
    expect(service.listNotifications().some((item) => item.message.includes('approved'))).toBe(true);
  });

  it('allows admins to update and soft-delete user accounts', async () => {
    const users = [
      {
        id: 'member-id',
        username: 'member',
        email: 'member@example.com',
        fullName: 'Member',
        role: UserRole.MEMBER,
        status: 'active',
        passwordHash: 'hash',
        createdAt: new Date('2026-11-05T12:00:00.000Z'),
        deletedAt: null,
      },
    ];
    const prisma = {
      user: {
        findMany: jest.fn().mockImplementation(async () => users),
        findUnique: jest.fn().mockImplementation(async ({ where }) =>
          users.find((user) => user.id === where.id),
        ),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const user = users.find((item) => item.id === where.id);
          if (!user) throw new Error('User not found');
          Object.assign(user, data);
          return user;
        }),
      },
    };
    const service = new AuthService(prisma as never);

    await expect(
      service.updateUser('member-id', { role: UserRole.ADMIN }, 'admin-id'),
    ).resolves.toEqual(
      expect.objectContaining({ role: UserRole.ADMIN }),
    );
    await expect(
      service.updateUser('member-id', { status: 'inactive' }, 'member-id'),
    ).rejects.toThrow('You cannot change your own role or status');
    await expect(service.deleteUser('member-id', 'admin-id')).resolves.toBeUndefined();
    expect(users[0].deletedAt).toBeInstanceOf(Date);
    expect(users[0].status).toBe('inactive');
  });
});