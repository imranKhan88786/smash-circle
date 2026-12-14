import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export type DailyGameMemberType = 'member' | 'non_member';
export type DailyGamePaymentStatus = 'paid' | 'unpaid';

export type DailyGamePlayerDto = {
  name: string;
  memberType: DailyGameMemberType;
  paymentStatus: DailyGamePaymentStatus;
};

export type DailyGamePlayerRecord = DailyGamePlayerDto & {
  id: string;
};

export type CreateDailyGameDto = {
  gameDate: string;
  gameTime: string;
  courtCharges: number[];
  shuttleCost: number;
  players: DailyGamePlayerDto[];
};

export type UpdateDailyGameDto = Partial<CreateDailyGameDto>;

export type DailyGameRecord = {
  id: string;
  gameDate: string;
  gameTime: string;
  courtCharges: number[];
  shuttleCost: number;
  totalCost: number;
  perPersonCost: number;
  postedAt: string | null;
  players: DailyGamePlayerRecord[];
  message: string;
  createdAt: string;
  updatedAt: string;
};

@Injectable()
export class DailyGamesService {
  constructor(private readonly prisma: PrismaService) {}

  async createDailyGame(dto: CreateDailyGameDto): Promise<DailyGameRecord> {
    this.validateDailyGame(dto);
    const totals = this.calculateTotals(dto.courtCharges, dto.shuttleCost, dto.players);
    const dailyGame = await this.prisma.dailyGame.create({
      data: {
        gameDate: new Date(dto.gameDate),
        gameTime: dto.gameTime.trim(),
        courtCharges: dto.courtCharges,
        shuttleCost: dto.shuttleCost,
        totalCost: totals.totalCost,
        perPersonCost: totals.perPersonCost,
        players: {
          create: dto.players.map((player) => ({
            name: player.name.trim(),
            memberType: player.memberType,
            paymentStatus: player.paymentStatus,
          })),
        },
      },
      include: { players: true },
    });
    return this.toDailyGameRecord(dailyGame);
  }

  async listDailyGames(): Promise<DailyGameRecord[]> {
    const dailyGames = await this.prisma.dailyGame.findMany({
      include: { players: true },
      orderBy: { gameDate: 'desc' },
    });
    return dailyGames.map((dailyGame) => this.toDailyGameRecord(dailyGame));
  }

  async updateDailyGame(
    id: string,
    dto: UpdateDailyGameDto,
  ): Promise<DailyGameRecord> {
    const existing = await this.prisma.dailyGame.findUnique({
      where: { id },
      include: { players: true },
    });
    if (!existing) {
      throw new NotFoundException('Daily game not found');
    }

    const updated = {
      gameDate: dto.gameDate ?? existing.gameDate.toISOString(),
      gameTime: dto.gameTime ?? existing.gameTime,
      courtCharges: dto.courtCharges ?? existing.courtCharges,
      shuttleCost: dto.shuttleCost ?? existing.shuttleCost,
      players: dto.players ?? existing.players.map((player) => ({
        name: player.name,
        memberType: player.memberType as DailyGameMemberType,
        paymentStatus: player.paymentStatus as DailyGamePaymentStatus,
      })),
    };
    this.validateDailyGame(updated);
    const totals = this.calculateTotals(
      updated.courtCharges,
      updated.shuttleCost,
      updated.players,
    );

    const dailyGame = await this.prisma.$transaction(async (transaction) => {
      await transaction.dailyGame.update({
        where: { id },
        data: {
          gameDate: new Date(updated.gameDate),
          gameTime: updated.gameTime.trim(),
          courtCharges: updated.courtCharges,
          shuttleCost: updated.shuttleCost,
          totalCost: totals.totalCost,
          perPersonCost: totals.perPersonCost,
        },
      });
      if (dto.players !== undefined) {
        await transaction.dailyGamePlayer.deleteMany({
          where: { dailyGameId: id },
        });
        await transaction.dailyGamePlayer.createMany({
          data: updated.players.map((player) => ({
            dailyGameId: id,
            name: player.name.trim(),
            memberType: player.memberType,
            paymentStatus: player.paymentStatus,
          })),
        });
      }
      return transaction.dailyGame.findUnique({
        where: { id },
        include: { players: true },
      });
    });
    if (!dailyGame) {
      throw new NotFoundException('Daily game not found');
    }
    return this.toDailyGameRecord(dailyGame);
  }

  async markDailyGamePosted(id: string): Promise<DailyGameRecord> {
    const dailyGame = await this.prisma.dailyGame.update({
      where: { id },
      data: { postedAt: new Date() },
      include: { players: true },
    });
    return this.toDailyGameRecord(dailyGame);
  }

  async deleteDailyGame(id: string): Promise<void> {
    const result = await this.prisma.dailyGame.deleteMany({ where: { id } });
    if (result.count === 0) {
      throw new NotFoundException('Daily game not found');
    }
  }

  private validateDailyGame(dto: {
    gameDate: string;
    gameTime: string;
    courtCharges: number[];
    shuttleCost: number;
    players: DailyGamePlayerDto[];
  }): void {
    if (!Number.isFinite(Date.parse(dto.gameDate))) {
      throw new BadRequestException('Game date is invalid');
    }
    if (!dto.gameTime?.trim()) {
      throw new BadRequestException('Game time details are required');
    }
    if (
      !Array.isArray(dto.courtCharges) ||
      dto.courtCharges.length === 0 ||
      dto.courtCharges.some((charge) => !Number.isInteger(charge) || charge < 0)
    ) {
      throw new BadRequestException('Court charges must be non-negative whole numbers');
    }
    if (!Number.isInteger(dto.shuttleCost) || dto.shuttleCost < 0) {
      throw new BadRequestException('Shuttle cost must be a non-negative whole number');
    }
    if (!Array.isArray(dto.players) || dto.players.length === 0) {
      throw new BadRequestException('At least one player is required');
    }
    if (
      dto.players.some(
        (player) =>
          !player.name?.trim() ||
          (player.memberType !== 'member' && player.memberType !== 'non_member') ||
          (player.paymentStatus !== 'paid' && player.paymentStatus !== 'unpaid'),
      )
    ) {
      throw new BadRequestException(
        'Every player needs a name, member type, and payment status',
      );
    }
  }

  private calculateTotals(
    courtCharges: number[],
    shuttleCost: number,
    players: DailyGamePlayerDto[],
  ): { totalCost: number; perPersonCost: number } {
    const totalCost = courtCharges.reduce((sum, charge) => sum + charge, 0) + shuttleCost;
    return {
      totalCost,
      perPersonCost: Math.round((totalCost / players.length) * 100) / 100,
    };
  }

  private toDailyGameRecord(dailyGame: {
    id: string;
    gameDate: Date;
    gameTime: string;
    courtCharges: number[];
    shuttleCost: number;
    totalCost: number;
    perPersonCost: number;
    postedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    players: Array<{
      id: string;
      name: string;
      memberType: string;
      paymentStatus: string;
    }>;
  }): DailyGameRecord {
    const players = dailyGame.players.map((player) => ({
      id: player.id,
      name: player.name,
      memberType: player.memberType as DailyGameMemberType,
      paymentStatus: player.paymentStatus as DailyGamePaymentStatus,
    }));
    return {
      id: dailyGame.id,
      gameDate: dailyGame.gameDate.toISOString(),
      gameTime: dailyGame.gameTime,
      courtCharges: dailyGame.courtCharges,
      shuttleCost: dailyGame.shuttleCost,
      totalCost: dailyGame.totalCost,
      perPersonCost: dailyGame.perPersonCost,
      postedAt: dailyGame.postedAt?.toISOString() ?? null,
      players,
      message: this.buildMessage(
        dailyGame.gameDate,
        dailyGame.gameTime,
        dailyGame.courtCharges,
        dailyGame.shuttleCost,
        dailyGame.totalCost,
        dailyGame.perPersonCost,
        players,
      ),
      createdAt: dailyGame.createdAt.toISOString(),
      updatedAt: dailyGame.updatedAt.toISOString(),
    };
  }

  private buildMessage(
    gameDate: Date,
    gameTime: string,
    courtCharges: number[],
    shuttleCost: number,
    totalCost: number,
    perPersonCost: number,
    players: DailyGamePlayerRecord[],
  ): string {
    const members = players.filter((player) => player.memberType === 'member');
    const nonMembers = players.filter((player) => player.memberType === 'non_member');
    const paid = players.filter((player) => player.paymentStatus === 'paid');
    const unpaid = players.filter((player) => player.paymentStatus === 'unpaid');
    const date = gameDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).replace(/ /g, '-');
    const courtText = courtCharges.map((charge) => `₹${charge}`).join('+');
    const totalText = `${courtCharges.map((charge) => `₹${charge}`).join('+')}+ ₹${shuttleCost}=₹${totalCost}`;
    const lines = [
      `📍 Today’s Game Update (${date})`,
      '',
      `Total Players: ${players.length}`,
      '',
      `Insiders (${members.length}): ${members.map((player) => player.name).join(', ') || 'None'}`,
      '',
      `Outsiders (${nonMembers.length}): ${nonMembers.map((player) => player.name).join(', ') || 'None'}`,
      '',
      '⏱️ Total Game Time:',
      gameTime,
      '',
      '💰 Cost Breakdown:',
      `Court charges: ${courtText}`,
      `Shuttle charges: ₹${shuttleCost}`,
      '',
      `Total: ${totalText}`,
      '',
      `Per person: ₹${totalCost} ÷ ${players.length}= ₹${perPersonCost}`,
    ];
    if (paid.length > 0) {
      lines.push('', `✅ Paid: ${paid.map((player) => player.name).join(', ')}`);
    }
    if (unpaid.length > 0) {
      lines.push('', `⏳ Pending: ${unpaid.map((player) => player.name).join(', ')}`);
    }
    return lines.join('\n');
  }
}
