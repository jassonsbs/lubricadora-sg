-- CreateEnum
CREATE TYPE "VehicleSize" AS ENUM ('SMALL', 'MEDIUM', 'LARGE');

-- AlterTable
ALTER TABLE "GarageVehicle" ADD COLUMN     "size" "VehicleSize" NOT NULL DEFAULT 'MEDIUM';

-- AlterTable
ALTER TABLE "RateRule" ADD COLUMN     "vehicleSize" "VehicleSize";

-- CreateIndex
CREATE INDEX "GarageVehicle_size_idx" ON "GarageVehicle"("size");

-- CreateIndex
CREATE INDEX "RateRule_ratePlanId_kind_vehicleSize_isActive_idx" ON "RateRule"("ratePlanId", "kind", "vehicleSize", "isActive");
