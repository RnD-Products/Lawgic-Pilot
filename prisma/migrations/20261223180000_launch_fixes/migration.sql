-- Launch fixes: sign-in lockout, firm settings, recently deleted, intake leads, trust ledger
-- AlterTable
ALTER TABLE "Document" ADD COLUMN "deletedAt" DATETIME;

-- AlterTable
ALTER TABLE "Meeting" ADD COLUMN "deletedAt" DATETIME;

-- CreateTable
CREATE TABLE "IntakeLead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firmId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "practiceArea" TEXT,
    "otherParty" TEXT,
    "matter" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'Manual',
    "status" TEXT NOT NULL DEFAULT 'New',
    "followUpAt" DATETIME,
    "notes" TEXT,
    "caseId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IntakeLead_firmId_fkey" FOREIGN KEY ("firmId") REFERENCES "Firm" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TrustEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firmId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "caseId" TEXT,
    "amountCents" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "memo" TEXT,
    "invoiceId" TEXT,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TrustEntry_firmId_fkey" FOREIGN KEY ("firmId") REFERENCES "Firm" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrustEntry_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

ALTER TABLE "User" ADD COLUMN "failedLogins" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN "lockedUntil" DATETIME;
ALTER TABLE "User" ADD COLUMN "platformAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Firm" ADD COLUMN "address" TEXT;
ALTER TABLE "Firm" ADD COLUMN "phone" TEXT;
ALTER TABLE "Firm" ADD COLUMN "website" TEXT;
ALTER TABLE "Firm" ADD COLUMN "logoKey" TEXT;
ALTER TABLE "Firm" ADD COLUMN "hourlyRateCents" INTEGER NOT NULL DEFAULT 30000;
ALTER TABLE "Firm" ADD COLUMN "invoiceDueDays" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Firm" ADD COLUMN "invoiceNote" TEXT;
ALTER TABLE "Firm" ADD COLUMN "previewFeatures" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "IntakeLead_firmId_status_idx" ON "IntakeLead"("firmId", "status");
CREATE INDEX "TrustEntry_firmId_clientId_idx" ON "TrustEntry"("firmId", "clientId");
