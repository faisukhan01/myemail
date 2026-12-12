-- CreateTable
CREATE TABLE "lp_user" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "lp_setting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "fromEmail" TEXT NOT NULL,
    "dailyCap" INTEGER NOT NULL DEFAULT 40,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "lp_setting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "lp_user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "lp_lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerName" TEXT,
    "businessName" TEXT NOT NULL,
    "niche" TEXT,
    "city" TEXT,
    "country" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "sourceUrl" TEXT,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "bouncedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "lp_campaign" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "fromEmail" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "lp_sequence_step" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT NOT NULL,
    "stepNo" INTEGER NOT NULL,
    "delayDays" INTEGER NOT NULL DEFAULT 0,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    CONSTRAINT "lp_sequence_step_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "lp_campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "lp_campaign_enrollment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leadId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "nextSendAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "lp_campaign_enrollment_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "lp_lead" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "lp_campaign_enrollment_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "lp_campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "lp_email_log" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leadId" TEXT NOT NULL,
    "campaignId" TEXT,
    "stepNo" INTEGER,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "error" TEXT,
    "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lp_email_log_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "lp_lead" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "lp_email_log_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "lp_campaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "lp_activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leadId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lp_activity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "lp_lead" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "lp_user_email_key" ON "lp_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "lp_setting_userId_key" ON "lp_setting"("userId");

-- CreateIndex
CREATE INDEX "lp_lead_status_idx" ON "lp_lead"("status");

-- CreateIndex
CREATE INDEX "lp_lead_businessName_idx" ON "lp_lead"("businessName");

-- CreateIndex
CREATE UNIQUE INDEX "lp_sequence_step_campaignId_stepNo_key" ON "lp_sequence_step"("campaignId", "stepNo");

-- CreateIndex
CREATE INDEX "lp_campaign_enrollment_campaignId_status_idx" ON "lp_campaign_enrollment"("campaignId", "status");

-- CreateIndex
CREATE INDEX "lp_campaign_enrollment_nextSendAt_idx" ON "lp_campaign_enrollment"("nextSendAt");

-- CreateIndex
CREATE UNIQUE INDEX "lp_campaign_enrollment_leadId_campaignId_key" ON "lp_campaign_enrollment"("leadId", "campaignId");

-- CreateIndex
CREATE INDEX "lp_email_log_leadId_idx" ON "lp_email_log"("leadId");

-- CreateIndex
CREATE INDEX "lp_email_log_sentAt_idx" ON "lp_email_log"("sentAt");

-- CreateIndex
CREATE INDEX "lp_activity_createdAt_idx" ON "lp_activity"("createdAt");
