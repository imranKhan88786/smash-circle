import { DailyGamesService } from './daily-games.service';

describe('DailyGamesService', () => {
  it('calculates the total and per-person cost for a daily game', async () => {
    const prisma = {
      dailyGame: {
        create: jest.fn().mockImplementation(({ data }) => ({
          id: 'daily-game-id',
          ...data,
          gameDate: new Date(data.gameDate),
          postedAt: null,
          createdAt: new Date('2026-12-14T12:00:00.000Z'),
          updatedAt: new Date('2026-12-14T12:00:00.000Z'),
          players: data.players.create.map(
            (player: Record<string, unknown>, index: number) => ({
              id: `player-${index}`,
              ...player,
            }),
          ),
        })),
      },
    };
    const service = new DailyGamesService(prisma as never);

    const result = await service.createDailyGame({
      gameDate: '2026-12-14T12:00:00Z',
      gameTime: 'Court 7 pre-booked + Court 6 for 1.5 hours + shuttle',
      courtCharges: [600, 450],
      shuttleCost: 220,
      players: [
        { name: 'Reshma', memberType: 'member', paymentStatus: 'paid' },
        { name: 'Imran', memberType: 'non_member', paymentStatus: 'unpaid' },
      ],
    });

    expect(result.totalCost).toBe(1270);
    expect(result.perPersonCost).toBe(635);
    expect(result.message).toContain('Total Players: 2');
    expect(result.message).toContain('Insiders (1): Reshma');
    expect(result.message).toContain('Outsiders (1): Imran');
    expect(result.message).toContain('Pending: Imran');
  });

  it('rejects an empty player list', async () => {
    const service = new DailyGamesService({} as never);

    await expect(
      service.createDailyGame({
        gameDate: '2026-12-14T12:00:00Z',
        gameTime: 'Court 6 for 1 hour',
        courtCharges: [450],
        shuttleCost: 220,
        players: [],
      }),
    ).rejects.toThrow('At least one player is required');
  });
});
