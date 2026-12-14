import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { SessionsService } from './sessions.service';

describe('SessionsService', () => {
  let service: SessionsService;
  let prisma: {
    club: { upsert: jest.Mock };
    $transaction: jest.Mock;
    session: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      deleteMany: jest.Mock;
    };
    sessionRegistration: {
      findMany: jest.Mock;
    };
  };

  const sessionRow = (overrides = {}) => ({
    id: 'session-id',
    title: 'Open play',
    courtName: 'Court 1',
    startsAt: new Date('2099-11-06T18:00:00.000Z'),
    endsAt: new Date('2099-11-06T20:00:00.000Z'),
    capacity: 12,
    status: 'scheduled',
    createdAt: new Date('2026-11-05T12:00:00.000Z'),
    updatedAt: new Date('2026-11-05T12:00:00.000Z'),
    ...overrides,
  });

  beforeEach(async () => {
    prisma = {
      club: { upsert: jest.fn().mockResolvedValue({ id: 'club-id' }) },
      $transaction: jest.fn(),
      session: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      sessionRegistration: { findMany: jest.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<SessionsService>(SessionsService);
  });

  const sessionInput = {
    title: 'Open play',
    courtName: 'Court 1',
    startsAt: '2099-11-06T18:00:00.000Z',
    endsAt: '2099-11-06T20:00:00.000Z',
    capacity: 12,
  };

  it('creates sessions in the default club', async () => {
    prisma.session.create.mockResolvedValue(sessionRow());

    const session = await service.createSession(sessionInput);

    expect(session.title).toBe('Open play');
    expect(prisma.club.upsert).toHaveBeenCalledWith({
      where: { slug: 'smash-circle' },
      update: {},
      create: { name: 'Smash Circle', slug: 'smash-circle' },
    });
    expect(prisma.session.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: 'Open play',
        clubId: 'club-id',
        status: 'scheduled',
      }),
    });
  });

  it('lists sessions ordered by start time', async () => {
    prisma.session.findMany.mockResolvedValue([sessionRow()]);

    const sessions = await service.listSessions();

    expect(sessions.map((session) => session.title)).toEqual(['Open play']);
    expect(prisma.session.findMany).toHaveBeenCalledWith({
      where: { club: { slug: 'smash-circle' } },
      orderBy: { startsAt: 'asc' },
    });
  });

  it('lists only upcoming scheduled sessions publicly', async () => {
    prisma.session.findMany.mockResolvedValue([sessionRow()]);

    const sessions = await service.listUpcomingSessions();

    expect(sessions.map((session) => session.title)).toEqual(['Open play']);
    expect(prisma.session.findMany).toHaveBeenCalledWith({
      where: {
        club: { slug: 'smash-circle' },
        status: 'scheduled',
        startsAt: { gte: expect.any(Date) },
      },
      orderBy: { startsAt: 'asc' },
    });
  });

  it('reserves a place only when the session has capacity', async () => {
    const transaction = {
      session: { findUnique: jest.fn().mockResolvedValue(sessionRow()) },
      sessionRegistration: {
        findUnique: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(11),
        create: jest.fn().mockResolvedValue({ sessionId: 'session-id', status: 'registered' }),
        update: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(transaction));

    const result = await service.registerMember('session-id', 'member-id');

    expect(result).toEqual({ sessionId: 'session-id', status: 'registered' });
    expect(transaction.sessionRegistration.create).toHaveBeenCalledWith({
      data: { sessionId: 'session-id', memberId: 'member-id', status: 'registered' },
    });
  });

  it('rejects reservations when the session is full', async () => {
    const transaction = {
      session: { findUnique: jest.fn().mockResolvedValue(sessionRow()) },
      sessionRegistration: {
        findUnique: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(12),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(transaction));

    await expect(service.registerMember('session-id', 'member-id')).rejects.toThrow(
      'This session is full',
    );
    expect(transaction.sessionRegistration.create).not.toHaveBeenCalled();
  });

  it('rejects invalid time ranges and capacities before writing', async () => {
    await expect(
      service.createSession({
        ...sessionInput,
        endsAt: sessionInput.startsAt,
      }),
    ).rejects.toThrow('Session end time must be after its start time');
    await expect(
      service.createSession({ ...sessionInput, capacity: 0 }),
    ).rejects.toThrow('Capacity must be a positive whole number');
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('updates and deletes a persisted session', async () => {
    prisma.session.findUnique.mockResolvedValue(sessionRow());
    prisma.session.update.mockResolvedValue(sessionRow({ status: 'cancelled' }));
    prisma.session.deleteMany.mockResolvedValue({ count: 1 });

    const updated = await service.updateSession('session-id', { status: 'cancelled' });

    expect(updated.status).toBe('cancelled');
    await service.deleteSession('session-id');
    expect(prisma.session.deleteMany).toHaveBeenCalledWith({
      where: { id: 'session-id' },
    });
  });

  it('rejects unknown session statuses', async () => {
    await expect(
      service.updateSession('session-id', { status: 'pending' as 'scheduled' }),
    ).rejects.toThrow('Session status is invalid');
    expect(prisma.session.update).not.toHaveBeenCalled();
  });
});