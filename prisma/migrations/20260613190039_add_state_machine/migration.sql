-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "QuoteStatus" ADD VALUE 'DRAFT';
ALTER TYPE "QuoteStatus" ADD VALUE 'WITHDRAWN';

-- AlterEnum
ALTER TYPE "RequestStatus" ADD VALUE 'REJECTED';

-- CreateTable
CREATE TABLE "StateTransition" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "fromState" TEXT NOT NULL,
    "toState" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "actorId" TEXT,
    "actorType" TEXT NOT NULL,
    "actorRole" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StateTransition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StateTransition_entityType_entityId_createdAt_idx" ON "StateTransition"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "StateTransition_entityType_fromState_toState_idx" ON "StateTransition"("entityType", "fromState", "toState");
