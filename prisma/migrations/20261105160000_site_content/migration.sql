CREATE TABLE "SiteContent" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "clubName" TEXT NOT NULL DEFAULT 'Smash Circle',
    "headline" TEXT NOT NULL DEFAULT 'Find your next game',
    "tagline" TEXT NOT NULL DEFAULT 'Great games start here. Explore upcoming sessions and join us on court.',
    "status" TEXT NOT NULL DEFAULT 'Open for play',
    "schedule" TEXT NOT NULL DEFAULT 'Upcoming sessions',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("id")
);