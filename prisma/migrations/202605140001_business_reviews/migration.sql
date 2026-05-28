CREATE TYPE "BusinessReviewStatus" AS ENUM ('VISIBLE', 'HIDDEN');

CREATE TABLE "BusinessReview" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "authorName" TEXT,
  "comment" TEXT,
  "status" "BusinessReviewStatus" NOT NULL DEFAULT 'VISIBLE',
  "ipHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BusinessReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BusinessReview_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5)
);

CREATE INDEX "BusinessReview_businessId_status_createdAt_idx" ON "BusinessReview"("businessId", "status", "createdAt");
CREATE INDEX "BusinessReview_businessId_ipHash_createdAt_idx" ON "BusinessReview"("businessId", "ipHash", "createdAt");

ALTER TABLE "BusinessReview"
ADD CONSTRAINT "BusinessReview_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
