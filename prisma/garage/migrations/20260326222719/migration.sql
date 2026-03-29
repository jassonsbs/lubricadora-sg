-- CreateEnum
CREATE TYPE "RateRuleKind" AS ENUM ('DAY_FLAT', 'WEEK_PASS', 'MONTH_PASS');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED', 'PAUSED');

-- CreateEnum
CREATE TYPE "StayStatus" AS ENUM ('OPEN', 'CLOSED', 'VOIDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER', 'CARD');

-- CreateEnum
CREATE TYPE "CashSessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('WHATSAPP', 'EMAIL');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "GarageSite" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GarageSite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingSpot" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkingSpot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GarageCustomer" (
    "id" SERIAL NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GarageCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GarageVehicle" (
    "id" SERIAL NOT NULL,
    "plate" TEXT NOT NULL,
    "brand" TEXT,
    "model" TEXT,
    "color" TEXT,
    "customerId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GarageVehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RatePlan" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RatePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateRule" (
    "id" SERIAL NOT NULL,
    "ratePlanId" INTEGER NOT NULL,
    "kind" "RateRuleKind" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "priceCents" INTEGER,
    "minMinutes" INTEGER,
    "allowAutoConvert" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GarageSubscription" (
    "id" SERIAL NOT NULL,
    "ratePlanId" INTEGER NOT NULL,
    "vehicleId" INTEGER NOT NULL,
    "customerId" INTEGER,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "cutoffAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GarageSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingStay" (
    "id" TEXT NOT NULL,
    "siteId" INTEGER NOT NULL,
    "spotId" INTEGER,
    "vehicleId" INTEGER NOT NULL,
    "ratePlanId" INTEGER,
    "status" "StayStatus" NOT NULL DEFAULT 'OPEN',
    "enteredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "exitedAt" TIMESTAMP(3),
    "ticketId" TEXT,
    "ticketQrToken" TEXT,
    "chargedCents" INTEGER NOT NULL DEFAULT 0,
    "chargedCurrency" TEXT NOT NULL DEFAULT 'USD',
    "pricingNotes" TEXT,
    "appliedRuleKind" "RateRuleKind",
    "appliedSubscriptionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkingStay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkingPayment" (
    "id" TEXT NOT NULL,
    "stayId" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "reference" TEXT,
    "operatorUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParkingPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashSession" (
    "id" TEXT NOT NULL,
    "siteId" INTEGER NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "status" "CashSessionStatus" NOT NULL DEFAULT 'OPEN',
    "openedByUserId" TEXT,
    "closedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationOutbox" (
    "id" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "to" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "scheduledAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GarageSite_name_key" ON "GarageSite"("name");

-- CreateIndex
CREATE INDEX "ParkingSpot_siteId_isActive_idx" ON "ParkingSpot"("siteId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingSpot_siteId_code_key" ON "ParkingSpot"("siteId", "code");

-- CreateIndex
CREATE INDEX "GarageCustomer_phone_idx" ON "GarageCustomer"("phone");

-- CreateIndex
CREATE INDEX "GarageCustomer_email_idx" ON "GarageCustomer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "GarageVehicle_plate_key" ON "GarageVehicle"("plate");

-- CreateIndex
CREATE INDEX "GarageVehicle_customerId_idx" ON "GarageVehicle"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX "RatePlan_code_key" ON "RatePlan"("code");

-- CreateIndex
CREATE INDEX "RatePlan_isActive_idx" ON "RatePlan"("isActive");

-- CreateIndex
CREATE INDEX "RateRule_ratePlanId_kind_isActive_idx" ON "RateRule"("ratePlanId", "kind", "isActive");

-- CreateIndex
CREATE INDEX "RateRule_ratePlanId_priority_idx" ON "RateRule"("ratePlanId", "priority");

-- CreateIndex
CREATE INDEX "GarageSubscription_vehicleId_status_idx" ON "GarageSubscription"("vehicleId", "status");

-- CreateIndex
CREATE INDEX "GarageSubscription_endsAt_idx" ON "GarageSubscription"("endsAt");

-- CreateIndex
CREATE INDEX "GarageSubscription_ratePlanId_idx" ON "GarageSubscription"("ratePlanId");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingStay_ticketId_key" ON "ParkingStay"("ticketId");

-- CreateIndex
CREATE UNIQUE INDEX "ParkingStay_ticketQrToken_key" ON "ParkingStay"("ticketQrToken");

-- CreateIndex
CREATE INDEX "ParkingStay_siteId_status_idx" ON "ParkingStay"("siteId", "status");

-- CreateIndex
CREATE INDEX "ParkingStay_vehicleId_status_idx" ON "ParkingStay"("vehicleId", "status");

-- CreateIndex
CREATE INDEX "ParkingStay_enteredAt_idx" ON "ParkingStay"("enteredAt");

-- CreateIndex
CREATE INDEX "ParkingStay_exitedAt_idx" ON "ParkingStay"("exitedAt");

-- CreateIndex
CREATE INDEX "ParkingPayment_createdAt_idx" ON "ParkingPayment"("createdAt");

-- CreateIndex
CREATE INDEX "ParkingPayment_method_idx" ON "ParkingPayment"("method");

-- CreateIndex
CREATE INDEX "ParkingPayment_operatorUserId_idx" ON "ParkingPayment"("operatorUserId");

-- CreateIndex
CREATE INDEX "ParkingPayment_stayId_idx" ON "ParkingPayment"("stayId");

-- CreateIndex
CREATE INDEX "CashSession_siteId_status_idx" ON "CashSession"("siteId", "status");

-- CreateIndex
CREATE INDEX "CashSession_openedAt_idx" ON "CashSession"("openedAt");

-- CreateIndex
CREATE INDEX "CashSession_closedAt_idx" ON "CashSession"("closedAt");

-- CreateIndex
CREATE INDEX "NotificationOutbox_status_scheduledAt_idx" ON "NotificationOutbox"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "NotificationOutbox_channel_idx" ON "NotificationOutbox"("channel");

-- AddForeignKey
ALTER TABLE "ParkingSpot" ADD CONSTRAINT "ParkingSpot_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "GarageSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GarageVehicle" ADD CONSTRAINT "GarageVehicle_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "GarageCustomer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateRule" ADD CONSTRAINT "RateRule_ratePlanId_fkey" FOREIGN KEY ("ratePlanId") REFERENCES "RatePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GarageSubscription" ADD CONSTRAINT "GarageSubscription_ratePlanId_fkey" FOREIGN KEY ("ratePlanId") REFERENCES "RatePlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GarageSubscription" ADD CONSTRAINT "GarageSubscription_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "GarageVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GarageSubscription" ADD CONSTRAINT "GarageSubscription_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "GarageCustomer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingStay" ADD CONSTRAINT "ParkingStay_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "GarageSite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingStay" ADD CONSTRAINT "ParkingStay_spotId_fkey" FOREIGN KEY ("spotId") REFERENCES "ParkingSpot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingStay" ADD CONSTRAINT "ParkingStay_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "GarageVehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingStay" ADD CONSTRAINT "ParkingStay_ratePlanId_fkey" FOREIGN KEY ("ratePlanId") REFERENCES "RatePlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingPayment" ADD CONSTRAINT "ParkingPayment_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "ParkingStay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashSession" ADD CONSTRAINT "CashSession_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "GarageSite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
