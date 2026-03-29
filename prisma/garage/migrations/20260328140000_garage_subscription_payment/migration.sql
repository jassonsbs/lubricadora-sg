-- CreateTable
CREATE TABLE "GarageSubscriptionPayment" (
    "id" TEXT NOT NULL,
    "vehicleId" INTEGER NOT NULL,
    "subscriptionId" INTEGER,
    "period" TEXT NOT NULL,
    "amountUsd" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "method" "PaymentMethod" NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "operatorUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GarageSubscriptionPayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GarageSubscriptionPayment_vehicleId_createdAt_idx" ON "GarageSubscriptionPayment"("vehicleId", "createdAt");

CREATE INDEX "GarageSubscriptionPayment_subscriptionId_idx" ON "GarageSubscriptionPayment"("subscriptionId");

ALTER TABLE "GarageSubscriptionPayment" ADD CONSTRAINT "GarageSubscriptionPayment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "GarageVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GarageSubscriptionPayment" ADD CONSTRAINT "GarageSubscriptionPayment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "GarageSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;
