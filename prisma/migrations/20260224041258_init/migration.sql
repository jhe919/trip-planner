-- CreateTable
CREATE TABLE "Trip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tripName" TEXT NOT NULL,
    "totalDays" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "spec" JSONB NOT NULL,
    "plan" JSONB NOT NULL
);
