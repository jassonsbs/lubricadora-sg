-- CreateEnum
CREATE TYPE "AgreementBenefitType" AS ENUM ('FIXED_DISCOUNT', 'PERCENT_DISCOUNT', 'FREE_MINUTES');

-- AlterTable
ALTER TABLE "ParkingStay" ADD COLUMN     "agreementDiscountUsd" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "appliedAgreementId" INTEGER;

-- CreateTable
CREATE TABLE "PartnerAgreement" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "validFrom" TIMESTAMP(3),
    "validUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerAgreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgreementRule" (
    "id" SERIAL NOT NULL,
    "agreementId" INTEGER NOT NULL,
    "benefitType" "AgreementBenefitType" NOT NULL,
    "value" DECIMAL(10,2) NOT NULL,
    "maxDiscountUsd" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgreementRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartnerAgreement_code_key" ON "PartnerAgreement"("code");

-- CreateIndex
CREATE INDEX "PartnerAgreement_isActive_validFrom_validUntil_idx" ON "PartnerAgreement"("isActive", "validFrom", "validUntil");

-- CreateIndex
CREATE INDEX "AgreementRule_agreementId_isActive_priority_idx" ON "AgreementRule"("agreementId", "isActive", "priority");

-- CreateIndex
CREATE INDEX "ParkingStay_appliedAgreementId_idx" ON "ParkingStay"("appliedAgreementId");

-- AddForeignKey
ALTER TABLE "ParkingStay" ADD CONSTRAINT "ParkingStay_appliedAgreementId_fkey" FOREIGN KEY ("appliedAgreementId") REFERENCES "PartnerAgreement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgreementRule" ADD CONSTRAINT "AgreementRule_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "PartnerAgreement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
