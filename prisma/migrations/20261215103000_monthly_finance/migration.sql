-- CreateTable
CREATE TABLE "MonthlyFinance" (
    "id" TEXT NOT NULL,
    "monthStart" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "openingBalancePaise" INTEGER NOT NULL DEFAULT 0,
    "openingCashPaise" INTEGER NOT NULL DEFAULT 0,
    "totalIncomePaise" INTEGER NOT NULL DEFAULT 0,
    "totalExpensePaise" INTEGER NOT NULL DEFAULT 0,
    "remainingBalancePaise" INTEGER NOT NULL DEFAULT 0,
    "pendingCollectionsPaise" INTEGER NOT NULL DEFAULT 0,
    "refundsPaise" INTEGER NOT NULL DEFAULT 0,
    "closingBalancePaise" INTEGER NOT NULL DEFAULT 0,
    "projectedExpensePaise" INTEGER NOT NULL DEFAULT 0,
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "reopenedAt" TIMESTAMP(3),
    "reopenedReason" TEXT,
    "createdById" TEXT NOT NULL,
    "approvedById" TEXT,
    "closedById" TEXT,
    "reopenedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyFinance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyIncome" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "userId" TEXT,
    "playerName" TEXT,
    "sourceType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "transactionReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'received',
    "remarks" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyIncome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyExpense" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "sessionId" TEXT,
    "allocationMethod" TEXT NOT NULL DEFAULT 'equal',
    "allocationRule" JSONB,
    "receiptUrl" TEXT,
    "remarks" TEXT,
    "reversedAt" TIMESTAMP(3),
    "reversedReason" TEXT,
    "reversedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpenseAllocation" (
    "id" TEXT NOT NULL,
    "expenseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "allocationMethod" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExpenseAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyParticipation" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "overrideReason" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyParticipation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyProjection" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "courtBookingPaise" INTEGER NOT NULL DEFAULT 0,
    "shuttlecockPaise" INTEGER NOT NULL DEFAULT 0,
    "extraCourtPaise" INTEGER NOT NULL DEFAULT 0,
    "otherPaise" INTEGER NOT NULL DEFAULT 0,
    "extraCourtHourlyRatePaise" INTEGER NOT NULL DEFAULT 0,
    "expectedPlayingDays" INTEGER NOT NULL DEFAULT 0,
    "averageExtraCourtHoursHundredths" INTEGER NOT NULL DEFAULT 0,
    "confirmedPlayerCount" INTEGER NOT NULL DEFAULT 0,
    "totalProjectedExpensePaise" INTEGER NOT NULL DEFAULT 0,
    "perPlayerPaise" INTEGER NOT NULL DEFAULT 0,
    "roundingDifferencePaise" INTEGER NOT NULL DEFAULT 0,
    "allocations" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyProjection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyPlayerSettlement" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "participationStatus" TEXT NOT NULL,
    "openingBalancePaise" INTEGER NOT NULL DEFAULT 0,
    "amountPaidPaise" INTEGER NOT NULL DEFAULT 0,
    "actualExpensePaise" INTEGER NOT NULL DEFAULT 0,
    "refundsPaise" INTEGER NOT NULL DEFAULT 0,
    "closingBalancePaise" INTEGER NOT NULL DEFAULT 0,
    "nextMonthProjectedPaise" INTEGER NOT NULL DEFAULT 0,
    "nextMonthPayablePaise" INTEGER NOT NULL DEFAULT 0,
    "refundPayablePaise" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyPlayerSettlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "userId" TEXT,
    "playerName" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "transactionReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'received',
    "remarks" TEXT,
    "idempotencyKey" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "refundDate" TIMESTAMP(3),
    "paymentMethod" TEXT,
    "transactionReference" TEXT,
    "approvedById" TEXT,
    "processedById" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlySettlementHistory" (
    "id" TEXT NOT NULL,
    "monthlyFinanceId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reason" TEXT,
    "snapshot" JSONB NOT NULL,
    "changedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlySettlementHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceAuditLog" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyFinance_monthStart_key" ON "MonthlyFinance"("monthStart");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyIncome_idempotencyKey_key" ON "MonthlyIncome"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseAllocation_expenseId_userId_key" ON "ExpenseAllocation"("expenseId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyParticipation_monthlyFinanceId_userId_key" ON "MonthlyParticipation"("monthlyFinanceId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyProjection_monthlyFinanceId_key" ON "MonthlyProjection"("monthlyFinanceId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyPlayerSettlement_monthlyFinanceId_userId_key" ON "MonthlyPlayerSettlement"("monthlyFinanceId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_monthlyFinanceId_userId_key" ON "Refund"("monthlyFinanceId", "userId");

-- CreateIndex
CREATE INDEX "FinanceAuditLog_entityType_entityId_idx" ON "FinanceAuditLog"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "MonthlyIncome" ADD CONSTRAINT "MonthlyIncome_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyIncome" ADD CONSTRAINT "MonthlyIncome_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyExpense" ADD CONSTRAINT "MonthlyExpense_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "MonthlyExpense"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyParticipation" ADD CONSTRAINT "MonthlyParticipation_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyParticipation" ADD CONSTRAINT "MonthlyParticipation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyProjection" ADD CONSTRAINT "MonthlyProjection_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyPlayerSettlement" ADD CONSTRAINT "MonthlyPlayerSettlement_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyPlayerSettlement" ADD CONSTRAINT "MonthlyPlayerSettlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlySettlementHistory" ADD CONSTRAINT "MonthlySettlementHistory_monthlyFinanceId_fkey" FOREIGN KEY ("monthlyFinanceId") REFERENCES "MonthlyFinance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

