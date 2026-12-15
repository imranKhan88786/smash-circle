import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { SiteContentService } from './site-content.service';

describe('SiteContentService', () => {
  let service: SiteContentService;
  let upsert: jest.Mock;

  beforeEach(async () => {
    upsert = jest.fn().mockImplementation(({ create, update }) => ({
      clubName: 'Smash Circle',
      headline: 'Find your next game',
      tagline: 'Great games start here.',
      announcement: 'Tournament info: Saturday doubles is open for sign-ups.',
      status: 'Open for play',
      schedule: 'Upcoming sessions',
      ...create,
      ...update,
    }));
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SiteContentService,
        { provide: PrismaService, useValue: { siteContent: { upsert } } },
      ],
    }).compile();
    service = module.get<SiteContentService>(SiteContentService);
  });

  it('creates default content on first read', async () => {
    const content = await service.getContent();

    expect(content.clubName).toBe('Smash Circle');
    expect(upsert).toHaveBeenCalledWith({
      where: { id: 'default' },
      create: expect.objectContaining({ id: 'default', clubName: 'Smash Circle' }),
      update: {},
    });
  });

  it('trims and persists admin edits', async () => {
    await service.updateContent({ headline: '  Play together  ' });

    expect(upsert).toHaveBeenCalledWith({
      where: { id: 'default' },
      create: expect.objectContaining({ headline: 'Play together' }),
      update: { headline: 'Play together' },
    });
  });

  it('rejects empty or oversized content', async () => {
    await expect(service.updateContent({ clubName: ' ' })).rejects.toThrow(
      'clubName must be a non-empty string',
    );
    await expect(service.updateContent({ tagline: 'x'.repeat(241) })).rejects.toThrow(
      'tagline must be a non-empty string',
    );
  });

  it('stores and returns an uploaded homepage image', async () => {
    const content = await service.uploadImage({
      buffer: Buffer.from('image'),
      mimetype: 'image/png',
      originalname: 'homepage.png',
      size: 5,
    });

    expect(content.heroImageUrl).toBe(
      'data:image/png;base64,aW1hZ2U=',
    );
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          heroImageBytes: expect.any(Uint8Array),
          heroImageMime: 'image/png',
        }),
      }),
    );
  });
});