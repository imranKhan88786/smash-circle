import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export type SiteContentRecord = {
  clubName: string;
  headline: string;
  tagline: string;
  announcement: string;
  status: string;
  schedule: string;
  heroImageUrl: string | null;
};

export type UploadedImage = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

const DEFAULT_CONTENT: SiteContentRecord = {
  clubName: 'Smash Circle',
  headline: 'Find your next game',
  tagline: 'Great games start here. Explore upcoming sessions and join us on court.',
  announcement: 'Tournament info: Saturday doubles is open for sign-ups.',
  status: 'Open for play',
  schedule: 'Upcoming sessions',
  heroImageUrl: null,
};

const DEFAULT_DB_CONTENT = {
  clubName: DEFAULT_CONTENT.clubName,
  headline: DEFAULT_CONTENT.headline,
  tagline: DEFAULT_CONTENT.tagline,
  announcement: DEFAULT_CONTENT.announcement,
  status: DEFAULT_CONTENT.status,
  schedule: DEFAULT_CONTENT.schedule,
};

const CONTENT_FIELDS: (keyof Omit<SiteContentRecord, 'heroImageUrl'>)[] = [
  'clubName',
  'headline',
  'tagline',
  'announcement',
  'status',
  'schedule',
];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

@Injectable()
export class SiteContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getContent(): Promise<SiteContentRecord> {
    const content = await this.prisma.siteContent.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...DEFAULT_DB_CONTENT },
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
      create: { id: 'default', ...DEFAULT_DB_CONTENT, ...updates },
      update: updates,
    });
    return this.toRecord(content);
  }

  async uploadImage(file: UploadedImage): Promise<SiteContentRecord> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('An image file is required');
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are supported');
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new BadRequestException('Image must be 5 MB or smaller');
    }
    const imageBytes = Uint8Array.from(file.buffer);

    const content = await this.prisma.siteContent.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...DEFAULT_DB_CONTENT,
        heroImageBytes: imageBytes,
        heroImageMime: file.mimetype,
      },
      update: {
        heroImageBytes: imageBytes,
        heroImageMime: file.mimetype,
      },
    });
    return this.toRecord(content);
  }

  async deleteImage(): Promise<SiteContentRecord> {
    const content = await this.prisma.siteContent.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...DEFAULT_DB_CONTENT,
        heroImageBytes: null,
        heroImageMime: null,
      },
      update: {
        heroImageBytes: null,
        heroImageMime: null,
      },
    });
    return this.toRecord(content);
  }

  private toRecord(content: {
    clubName?: string | null;
    headline?: string | null;
    tagline?: string | null;
    announcement?: string | null;
    status?: string | null;
    schedule?: string | null;
    heroImageBytes?: Uint8Array | null;
    heroImageMime?: string | null;
  }): SiteContentRecord {
    const heroImageBytes = content.heroImageBytes;
    const heroImageMime = content.heroImageMime;
    return {
      clubName: content.clubName ?? DEFAULT_CONTENT.clubName,
      headline: content.headline ?? DEFAULT_CONTENT.headline,
      tagline: content.tagline ?? DEFAULT_CONTENT.tagline,
      announcement: content.announcement ?? DEFAULT_CONTENT.announcement,
      status: content.status ?? DEFAULT_CONTENT.status,
      schedule: content.schedule ?? DEFAULT_CONTENT.schedule,
      heroImageUrl:
        heroImageBytes && heroImageMime
          ? `data:${heroImageMime};base64,${Buffer.from(heroImageBytes).toString('base64')}`
          : null,
    };
  }
}