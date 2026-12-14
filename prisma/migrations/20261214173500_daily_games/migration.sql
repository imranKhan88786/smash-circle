-- CreateTable
CREATE TABLE "DailyGame" (
    "id" TEXT NOT NULL,
    "gameDate" TIMESTAMP(3) NOT NULL,
    "gameTime" TEXT NOT NULL,
    "courtCharges" INTEGER[],
    "shuttleCost" INTEGER NOT NULL,
    "totalCost" INTEGER NOT NULL,
    "perPersonCost" DOUBLE PRECISION NOT NULL,
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyGamePlayer" (
    "id" TEXT NOT NULL,
    "dailyGameId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "memberType" TEXT NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyGamePlayer_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "DailyGamePlayer"
ADD CONSTRAINT "DailyGamePlayer_dailyGameId_fkey"
FOREIGN KEY ("dailyGameId") REFERENCES "DailyGame"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
