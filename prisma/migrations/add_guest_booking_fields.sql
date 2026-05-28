-- Make clientId nullable for guest bookings
ALTER TABLE "Booking" ALTER COLUMN "clientId" DROP NOT NULL;

-- Update FK to SET NULL instead of CASCADE so deleting a user doesn't delete their guest-associated bookings
ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS "Booking_clientId_fkey";
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Add guest fields
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "guestName"  TEXT;
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "guestPhone" TEXT;
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "guestEmail" TEXT;
