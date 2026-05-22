-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'idle',
    "title" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "VoiceTurn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "inputMode" TEXT NOT NULL DEFAULT 'text',
    "transcript" TEXT NOT NULL,
    "intent" TEXT,
    "targetPerson" TEXT,
    "relationshipType" TEXT,
    "sensitivity" TEXT,
    "emotionPrimary" TEXT,
    "emotionJson" TEXT,
    "safetyMode" TEXT NOT NULL DEFAULT 'normal',
    "riskLevel" TEXT,
    "riskJson" TEXT,
    "deliveryGoal" TEXT,
    "deliveryStrategy" TEXT,
    "firstMove" TEXT,
    "voiceReplyText" TEXT,
    "voiceReplyAudioKey" TEXT,
    "sendableTitle" TEXT,
    "sendableText" TEXT,
    "sendableMicrocopy" TEXT,
    "qualityJson" TEXT,
    "oneLineRead" TEXT,
    "uiMood" TEXT,
    "userAudioKey" TEXT,
    "durationMs" INTEGER,
    "copiedAt" DATETIME,
    "savedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VoiceTurn_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EventLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT,
    "name" TEXT NOT NULL,
    "payload" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EventLog_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "VoiceTurn_sessionId_idx" ON "VoiceTurn"("sessionId");

-- CreateIndex
CREATE INDEX "VoiceTurn_createdAt_idx" ON "VoiceTurn"("createdAt");

-- CreateIndex
CREATE INDEX "EventLog_sessionId_idx" ON "EventLog"("sessionId");

-- CreateIndex
CREATE INDEX "EventLog_name_idx" ON "EventLog"("name");
