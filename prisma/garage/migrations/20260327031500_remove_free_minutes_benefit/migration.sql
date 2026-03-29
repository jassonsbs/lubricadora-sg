-- Remove FREE_MINUTES from AgreementBenefitType enum safely.
-- 1) Normalize existing data (if any) to a supported value.
UPDATE "AgreementRule"
SET "benefitType" = 'FIXED_DISCOUNT'
WHERE "benefitType" = 'FREE_MINUTES';

-- 2) Recreate enum without FREE_MINUTES.
CREATE TYPE "AgreementBenefitType_new" AS ENUM ('FIXED_DISCOUNT', 'PERCENT_DISCOUNT');

ALTER TABLE "AgreementRule"
ALTER COLUMN "benefitType" TYPE "AgreementBenefitType_new"
USING ("benefitType"::text::"AgreementBenefitType_new");

DROP TYPE "AgreementBenefitType";

ALTER TYPE "AgreementBenefitType_new" RENAME TO "AgreementBenefitType";

