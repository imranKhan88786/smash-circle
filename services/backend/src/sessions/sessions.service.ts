import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

const DEFAULT_CLUB_SLUG = 'smash-circle';

export type SessionStatus = 'scheduled' | 'cancelled';

export type SessionRecord = {
  id: string;
  title: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateSessionDto = {
  title: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
};

export type UpdateSessionDto = Partial<CreateSessionDto> & {
  status?: SessionStatus;
};

export type SessionRegistrationRecord = {
  sessionId: string;
  status: string;
};

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async createSession(dto: CreateSessionDto): Promise<SessionRecord> {
    this.validateSession(dto);
    const club = await this.prisma.club.upsert({
      where: { slug: DEFAULT_CLUB_SLUG },
      update: {},
      create: { name: 'Smash Circle', slug: DEFAULT_CLUB_SLUG },
    });
    const session = await this.prisma.session.create({
      data: {
        title: dto.title.trim(),
        courtName: dto.courtName.trim(),
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        capacity: dto.capacity,
        status: 'scheduled',
        clubId: club.id,
      },
    });
    return this.toSessionRecord(session);
  }

  async listSessions(): Promise<SessionRecord[]> {
    const sessions = await this.prisma.session.findMany({
      where: { club: { slug: DEFAULT_CLUB_SLUG } },
      orderBy: { startsAt: 'asc' },
    });
    return sessions.map((session) => this.toSessionRecord(session));
  }

  async listUpcomingSessions(): Promise<SessionRecord[]> {
    const sessions = await this.prisma.session.findMany({
      where: {
        club: { slug: DEFAULT_CLUB_SLUG },
        status: 'scheduled',
        startsAt: { gte: new Date() },
      },
      orderBy: { startsAt: 'asc' },
    });
    return sessions.map((session) => this.toSessionRecord(session));
  }

  async listMemberRegistrations(memberId: string): Promise<SessionRegistrationRecord[]> {
    const registrations = await this.prisma.sessionRegistration.findMany({
      where: { memberId, status: 'registered' },
      select: { sessionId: true, status: true },
    });
    return registrations;
  }

  async registerMember(sessionId: string, memberId: string): Promise<SessionRegistrationRecord> {
    return this.prisma.$transaction(async (transaction) => {
      const session = await transaction.session.findUnique({ where: { id: sessionId } });
      if (!session || session.status !== 'scheduled') {
        throw new NotFoundException('Session is unavailable');
      }
      if (session.startsAt <= new Date()) {
        throw new BadRequestException('This session has already started');
      }

      const existing = await transaction.sessionRegistration.findUnique({
        where: { sessionId_memberId: { sessionId, memberId } },
      });
      if (existing?.status === 'registered') {
        return { sessionId, status: existing.status };
      }

      const registrationCount = await transaction.sessionRegistration.count({
        where: { sessionId, status: 'registered' },
      });
      if (registrationCount >= session.capacity) {
        throw new ConflictException('This session is full');
      }

      const registration = existing
        ? await transaction.sessionRegistration.update({
            where: { id: existing.id },
            data: { status: 'registered' },
          })
        : await transaction.sessionRegistration.create({
            data: { sessionId, memberId, status: 'registered' },
          });
      return { sessionId: registration.sessionId, status: registration.status };
    });
  }

  async updateSession(id: string, dto: UpdateSessionDto): Promise<SessionRecord> {
    if (
      dto.status !== undefined &&
      dto.status !== 'scheduled' &&
      dto.status !== 'cancelled'
    ) {
      throw new BadRequestException('Session status is invalid');
    }

    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    const updated = {
      title: dto.title ?? session.title,
      courtName: dto.courtName ?? session.courtName,
      startsAt: dto.startsAt ?? session.startsAt.toISOString(),
      endsAt: dto.endsAt ?? session.endsAt.toISOString(),
      capacity: dto.capacity ?? session.capacity,
    };
    this.validateSession(updated);

    const result = await this.prisma.session.update({
      where: { id },
      data: {
      title: updated.title.trim(),
      courtName: updated.courtName.trim(),
        startsAt: new Date(updated.startsAt),
        endsAt: new Date(updated.endsAt),
        capacity: updated.capacity,
        status: dto.status ?? session.status,
      },
    });
    return this.toSessionRecord(result);
  }

  async deleteSession(id: string): Promise<void> {
    const result = await this.prisma.session.deleteMany({ where: { id } });
    if (result.count === 0) {
      throw new NotFoundException('Session not found');
    }
  }

  private toSessionRecord(session: {
    id: string;
    title: string;
    courtName: string;
    startsAt: Date;
    endsAt: Date;
    capacity: number;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }): SessionRecord {
    return {
      id: session.id,
      title: session.title,
      courtName: session.courtName,
      startsAt: session.startsAt.toISOString(),
      endsAt: session.endsAt.toISOString(),
      capacity: session.capacity,
      status: session.status as SessionStatus,
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
    };
  }

  private validateSession(dto: CreateSessionDto): void {
    if (!dto.title?.trim() || !dto.courtName?.trim()) {
      throw new BadRequestException('Session title and court are required');
    }
    if (!Number.isInteger(dto.capacity) || dto.capacity < 1) {
      throw new BadRequestException('Capacity must be a positive whole number');
    }

    const startsAt = Date.parse(dto.startsAt);
    const endsAt = Date.parse(dto.endsAt);
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
      throw new BadRequestException('Session end time must be after its start time');
    }
  }
}