-- Team roles, invites, case access and platform admin fields
ALTER TABLE "Firm" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'Trial';
ALTER TABLE "Firm" ADD COLUMN "restrictCaseAccess" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Firm" ADD COLUMN "suspendedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "User" ADD COLUMN "inviteTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN "invitedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "lastActiveAt" DATETIME;
CREATE UNIQUE INDEX "User_inviteTokenHash_key" ON "User"("inviteTokenHash");

CREATE TABLE "CaseMember" (
    "caseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    PRIMARY KEY ("caseId", "userId"),
    CONSTRAINT "CaseMember_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CaseMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "CaseMember_userId_idx" ON "CaseMember"("userId");
