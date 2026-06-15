-- CreateEnum
CREATE TYPE "OrderConfirmationStatus" AS ENUM ('PENDING_REVIEW', 'CUSTOMER_APPROVED', 'CUSTOMER_REJECTED', 'CLARIFICATION_REQUESTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "RequestStatus" ADD VALUE 'ORDER_CONFIRMED';
ALTER TYPE "RequestStatus" ADD VALUE 'PENDING_BALANCE';
ALTER TYPE "RequestStatus" ADD VALUE 'BALANCE_PAID';

-- CreateTable
CREATE TABLE "OrderConfirmation" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "photos" JSONB NOT NULL,
    "quantityVerified" BOOLEAN NOT NULL DEFAULT false,
    "quantityNotes" TEXT,
    "supplierConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "supplierNotes" TEXT,
    "specifications" JSONB,
    "notes" TEXT,
    "uploadedBy" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "customerApprovedAt" TIMESTAMP(3),
    "customerApprovedBy" TEXT,
    "customerNotes" TEXT,
    "status" "OrderConfirmationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderConfirmation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderConfirmation_quoteId_key" ON "OrderConfirmation"("quoteId");

-- CreateIndex
CREATE INDEX "OrderConfirmation_quoteId_idx" ON "OrderConfirmation"("quoteId");

-- CreateIndex
CREATE INDEX "OrderConfirmation_requestId_idx" ON "OrderConfirmation"("requestId");

-- CreateIndex
CREATE INDEX "OrderConfirmation_status_idx" ON "OrderConfirmation"("status");
