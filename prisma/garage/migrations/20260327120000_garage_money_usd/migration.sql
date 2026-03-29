-- RateRule: centavos -> USD
ALTER TABLE "RateRule" ADD COLUMN "priceUsd" DECIMAL(10, 2);

UPDATE "RateRule" SET "priceUsd" = ("priceCents"::numeric / 100.0) WHERE "priceCents" IS NOT NULL;

ALTER TABLE "RateRule" DROP COLUMN "priceCents";

-- ParkingStay
ALTER TABLE "ParkingStay" ADD COLUMN "chargedUsd" DECIMAL(12, 2) NOT NULL DEFAULT 0;

UPDATE "ParkingStay" SET "chargedUsd" = ("chargedCents"::numeric / 100.0);

ALTER TABLE "ParkingStay" DROP COLUMN "chargedCents";

-- ParkingPayment
ALTER TABLE "ParkingPayment" ADD COLUMN "amountUsd" DECIMAL(12, 2);

UPDATE "ParkingPayment" SET "amountUsd" = ("amountCents"::numeric / 100.0);

ALTER TABLE "ParkingPayment" ALTER COLUMN "amountUsd" SET NOT NULL;

ALTER TABLE "ParkingPayment" DROP COLUMN "amountCents";
