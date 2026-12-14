export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? '/api/v1';

export type SiteContent = {
  clubName: string;
  headline: string;
  tagline: string;
  announcement: string;
  status: string;
  schedule: string;
};

export type SessionRecord = {
  id: string;
  title: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  status: 'scheduled' | 'cancelled';
};

export const defaultContent: SiteContent = {
  clubName: 'Smash Circle',
  headline: 'Find your next game',
  tagline: 'Great games start here. Explore upcoming sessions and join us on court.',
  announcement: 'Tournament info: Saturday doubles is open for sign-ups.',
  status: 'Open for play',
  schedule: 'Upcoming sessions',
};