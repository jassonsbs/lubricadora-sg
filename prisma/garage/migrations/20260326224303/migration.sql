-- AlterTable
ALTER TABLE "ParkingPayment" ADD COLUMN     "cashSessionId" TEXT;

-- CreateIndex
CREATE INDEX "ParkingPayment_cashSessionId_idx" ON "ParkingPayment"("cashSessionId");

-- AddForeignKey
ALTER TABLE "ParkingPayment" ADD CONSTRAINT "ParkingPayment_cashSessionId_fkey" FOREIGN KEY ("cashSessionId") REFERENCES "CashSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
