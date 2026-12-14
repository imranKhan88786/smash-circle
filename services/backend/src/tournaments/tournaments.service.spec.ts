import { TournamentsService } from './tournaments.service';

const tournament = {
  id: 'tournament-id',
  title: 'City doubles',
  venue: 'Smash Circle Arena',
  startsAt: new Date('2027-01-15T10:00:00.000Z'),
  endsAt: new Date('2027-01-15T14:00:00.000Z'),
  gamesPlayed: 3,
  status: 'upcoming',
  createdAt: new Date('2026-12-14T10:00:00.000Z'),
  updatedAt: new Date('2026-12-14T10:00:00.000Z'),
  teamMembers: [
    { id: 'member-id', name: 'Aarav Shah', role: 'Captain' },
  ],
};

describe('TournamentsService', () => {
  it('creates a tournament with a team roster', async () => {
    const prisma = {
      tournament: {
        create: jest.fn().mockResolvedValue(tournament),
      },
    };
    const service = new TournamentsService(prisma as never);

    const result = await service.createTournament({
      title: 'City doubles',
      venue: 'Smash Circle Arena',
      startsAt: '2027-01-15T10:00:00Z',
      endsAt: '2027-01-15T14:00:00Z',
      gamesPlayed: 3,
      teamMembers: [{ name: 'Aarav Shah', role: 'Captain' }],
    });

    expect(result.teamMembers).toEqual([
      expect.objectContaining({ name: 'Aarav Shah', role: 'Captain' }),
    ]);
  });

  it('returns only upcoming tournaments for the public endpoint', async () => {
    const prisma = {
      tournament: {
        findMany: jest.fn().mockResolvedValue([tournament]),
      },
    };
    const service = new TournamentsService(prisma as never);

    await service.listUpcomingTournaments();

    expect(prisma.tournament.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'upcoming',
          startsAt: expect.objectContaining({ gte: expect.any(Date) }),
        }),
      }),
    );
  });
});
