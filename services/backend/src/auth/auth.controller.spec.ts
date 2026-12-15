import { randomBytes, scryptSync } from 'crypto';
import { AuthService } from './auth.service';
import { UserRole } from '../common/user-role.enum';

const hashPassword = (password: string): string => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
};

describe('AuthController', () => {
  let authService: AuthService;
  let users: Array<Record<string, any>>;

  beforeEach(async () => {
    users = [
      {
        id: 'admin-id',
        username: 'imran',
        email: 'imran@smashcircle.io',
        fullName: 'Imran Admin',
        role: UserRole.ADMIN,
        status: 'active',
        passwordHash: hashPassword('imran'),
        createdAt: new Date('2026-11-05T12:00:00.000Z'),
      },
    ];

    const prisma = {
      user: {
        findFirst: jest.fn(async ({ where }) => {
          if (!where) return null;
          const orClauses = Array.isArray(where.OR) ? where.OR : [];
          for (const criteria of orClauses) {
            const match = users.find((user) => {
              const byEmail = criteria.email ? user.email === criteria.email : false;
              const byUsername = criteria.username ? user.username === criteria.username : false;
              return byEmail || byUsername;
            });
            if (match) return match;
          }
          return null;
        }),
        create: jest.fn(async ({ data }) => {
          const user = {
            id: `user-${users.length + 1}`,
            ...data,
            status: data.status ?? 'active',
            createdAt: new Date(),
          };
          users.push(user);
          return user;
        }),
        findUnique: jest.fn(async ({ where }) => users.find((user) => user.id === where.id) ?? null),
        upsert: jest.fn(async ({ where, create, update }) => {
          const existing = users.find((user) => user.email === where.email || user.username === where.username);
          if (existing) {
            Object.assign(existing, update);
            return existing;
          }
          const user = {
            id: `user-${users.length + 1}`,
            ...create,
            status: create.status ?? 'active',
            createdAt: new Date(),
          };
          users.push(user);
          return user;
        }),
      },
    };

    authService = new AuthService(prisma as never);
  });

  it('registers a user and returns auth token', async () => {
    const result = await authService.register({
      email: 'admin@smashcircle.io',
      password: 'StrongPass123!',
      fullName: 'Admin User',
      role: UserRole.ADMIN,
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessToken: expect.any(String),
        user: expect.objectContaining({ email: 'admin@smashcircle.io' }),
      }),
    );
  });

  it('logs a user in with valid credentials', async () => {
    await authService.register({
      email: 'member@smashcircle.io',
      password: 'StrongPass123!',
      fullName: 'Member User',
      role: UserRole.MEMBER,
    });

    const result = await authService.login({
      email: 'member@smashcircle.io',
      password: 'StrongPass123!',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessToken: expect.any(String),
        user: expect.objectContaining({ email: 'member@smashcircle.io' }),
      }),
    );
  });

  it('accepts the seeded admin username and password for local web access', async () => {
    await authService.onModuleInit();

    const result = await authService.login({
      email: 'imran',
      password: 'imran',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessToken: expect.any(String),
        user: expect.objectContaining({
          username: 'imran',
          role: UserRole.ADMIN,
        }),
      }),
    );
  });

  it('provisions every requested player account with a matching login', async () => {
    await authService.onModuleInit();

    const names = [
      'Reshma',
      'Vijay',
      'Archit',
      'Rajeev',
      'Anoop',
      'Pankaj',
      'Yuvi',
      'Jagadeesh',
      'Meghana',
      'Fazil',
      'Ravi',
      'Santosh',
      'Santu',
      'Thasvanth',
      'Sukumar',
      'Anusha',
    ];

    expect(users).toHaveLength(17);
    for (const name of names) {
      const username = name.toLowerCase();
      const result = await authService.login({
        email: username,
        password: username,
      });
      expect(result.user).toEqual(
        expect.objectContaining({
          username,
          fullName: name,
          role:
            name === 'Reshma' || name === 'Santosh' || name === 'Santu'
              ? UserRole.ADMIN
              : UserRole.MEMBER,
        }),
      );
    }
  });
});
