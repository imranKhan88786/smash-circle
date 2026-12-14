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
});