import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export type SiteContentRecord = {
  clubName: string;
  headline: string;
  tagline: string;
  announcement: string;
  status: string;
  schedule: string;
};

const DEFAULT_CONTENT: SiteContentRecord = {
  clubName: 'Smash Circle',
  headline: 'Find your next game',
  tagline: 'Great games start here. Explore upcoming sessions and join us on court.',
  announcement: 'Tournament info: Saturday doubles is open for sign-ups.',
  status: 'Open for play',
  schedule: 'Upcoming sessions',
};

const CONTENT_FIELDS = Object.keys(DEFAULT_CONTENT) as (keyof SiteContentRecord)[];

@Injectable()
export class SiteContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getContent(): Promise<SiteContentRecord> {
    const content = await this.prisma.siteContent.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...DEFAULT_CONTENT },
      update: {},
    });
    return this.toRecord(content);
  }

  async updateContent(input: Partial<SiteContentRecord>): Promise<SiteContentRecord> {
    const updates: Partial<SiteContentRecord> = {};
    for (const field of CONTENT_FIELDS) {
      const value = input[field];
      if (value === undefined) continue;
      if (typeof value !== 'string' || !value.trim() || value.length > 240) {
        throw new BadRequestException(`${field} must be a non-empty string under 240 characters`);
      }
      updates[field] = value.trim();
    }

    const content = await this.prisma.siteContent.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...DEFAULT_CONTENT, ...updates },
      update: updates,
    });
    return this.toRecord(content);
  }

  private toRecord(content: Partial<SiteContentRecord>): SiteContentRecord {
    return {
      clubName: content.clubName ?? DEFAULT_CONTENT.clubName,
      headline: content.headline ?? DEFAULT_CONTENT.headline,
      tagline: content.tagline ?? DEFAULT_CONTENT.tagline,
      announcement: content.announcement ?? DEFAULT_CONTENT.announcement,
      status: content.status ?? DEFAULT_CONTENT.status,
      schedule: content.schedule ?? DEFAULT_CONTENT.schedule,
    };
  }
}