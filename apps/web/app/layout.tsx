import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Smash Circle | Badminton Club',
  description: 'Find upcoming badminton sessions and manage club operations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
