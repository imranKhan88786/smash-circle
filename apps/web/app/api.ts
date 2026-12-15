export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? '/api/v1';

export type SiteContent = {
  clubName: string;
  headline: string;
  tagline: string;
  announcement: string;
  status: string;
  schedule: string;
  heroImageUrl: string | null;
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

export type TournamentTeamMember = {
  id: string;
  name: string;
  role: string;
};

export type TournamentRecord = {
  id: string;
  title: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  gamesPlayed: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  teamMembers: TournamentTeamMember[];
};

export type DailyGamePlayer = {
  id: string;
  name: string;
  memberType: 'member' | 'non_member';
  paymentStatus: 'paid' | 'unpaid';
};

export type DailyGameRecord = {
  id: string;
  gameDate: string;
  gameTime: string;
  courtCharges: number[];
  shuttleCost: number;
  totalCost: number;
  perPersonCost: number;
  postedAt: string | null;
  players: DailyGamePlayer[];
  message: string;
};

export const defaultContent: SiteContent = {
  clubName: 'Smash Circle',
  headline: 'Find your next game',
  tagline: 'Great games start here. Explore upcoming sessions and join us on court.',
  announcement: 'Tournament info: Saturday doubles is open for sign-ups.',
  status: 'Open for play',
  schedule: 'Upcoming sessions',
  heroImageUrl: null,
};