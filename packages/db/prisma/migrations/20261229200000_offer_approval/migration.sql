-- AlterTable
ALTER TABLE "Offer" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE "Offer" ADD COLUMN "approvedAt" TIMESTAMP(3);

-- Existing demo offers that already have public links stay usable in local demo databases.
UPDATE "Offer" SET "status" = 'approved', "approvedAt" = CURRENT_TIMESTAMP
WHERE "id" IN (SELECT DISTINCT "offerId" FROM "Link");
