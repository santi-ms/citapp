-- Product hardening: business timezone, safer services, booking snapshots, and query indexes.

ALTER TABLE "Business"
ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires';

ALTER TABLE "Service"
ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS "bufferBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "bufferAfterMinutes" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "serviceNameSnapshot" TEXT,
ADD COLUMN IF NOT EXISTS "serviceDurationMinutesSnapshot" INTEGER,
ADD COLUMN IF NOT EXISTS "servicePriceCentsSnapshot" INTEGER,
ADD COLUMN IF NOT EXISTS "serviceCurrencySnapshot" TEXT,
ADD COLUMN IF NOT EXISTS "businessTimezone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires';

UPDATE "Booking" b
SET
  "serviceNameSnapshot" = COALESCE(b."serviceNameSnapshot", s."name"),
  "serviceDurationMinutesSnapshot" = COALESCE(b."serviceDurationMinutesSnapshot", s."durationMinutes"),
  "servicePriceCentsSnapshot" = COALESCE(b."servicePriceCentsSnapshot", s."priceCents"),
  "serviceCurrencySnapshot" = COALESCE(b."serviceCurrencySnapshot", s."currency"),
  "businessTimezone" = COALESCE(NULLIF(b."businessTimezone", ''), bu."timezone", 'America/Argentina/Buenos_Aires')
FROM "Service" s
, "Business" bu
WHERE b."serviceId" = s."id"
  AND bu."id" = b."businessId";

CREATE INDEX IF NOT EXISTS "Service_businessId_isActive_idx" ON "Service"("businessId", "isActive");
CREATE INDEX IF NOT EXISTS "Booking_businessId_status_startTime_idx" ON "Booking"("businessId", "status", "startTime");
CREATE INDEX IF NOT EXISTS "Booking_staffId_status_startTime_endTime_idx" ON "Booking"("staffId", "status", "startTime", "endTime");
