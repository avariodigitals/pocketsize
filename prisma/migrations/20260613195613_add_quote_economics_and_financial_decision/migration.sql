/*
  Warnings:

  - Added the required column `supplierSubtotal` to the `Quote` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Quote" ADD COLUMN     "approvalRequired" TEXT,
ADD COLUMN     "budgetVariancePercent" DECIMAL(5,2),
ADD COLUMN     "categoryMultiplier" DECIMAL(5,2) NOT NULL DEFAULT 1.0,
ADD COLUMN     "deliveryAllocation" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "netMarginPercent" DECIMAL(5,2),
ADD COLUMN     "netProfit" DECIMAL(12,2),
ADD COLUMN     "overriddenAt" TIMESTAMP(3),
ADD COLUMN     "overriddenBy" TEXT,
ADD COLUMN     "overrideReason" TEXT,
ADD COLUMN     "riskBuffer" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "riskScore" INTEGER,
ADD COLUMN     "supplierSubtotal" DECIMAL(12,2) NOT NULL;

-- CreateTable
CREATE TABLE "FinancialDecision" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "beforeState" JSONB,
    "afterState" JSONB,
    "actorId" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "rationale" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinancialDecision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FinancialDecision_transactionId_key" ON "FinancialDecision"("transactionId");

-- CreateIndex
CREATE INDEX "FinancialDecision_quoteId_idx" ON "FinancialDecision"("quoteId");

-- CreateIndex
CREATE INDEX "FinancialDecision_entityType_entityId_idx" ON "FinancialDecision"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "FinancialDecision_transactionId_idx" ON "FinancialDecision"("transactionId");

-- CreateIndex
CREATE INDEX "FinancialDecision_createdAt_idx" ON "FinancialDecision"("createdAt");

-- AddForeignKey
ALTER TABLE "FinancialDecision" ADD CONSTRAINT "FinancialDecision_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
