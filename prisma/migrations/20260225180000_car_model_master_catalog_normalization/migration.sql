-- Normalización CarModelMaster: Brand, ViscosityGrade, BrakeFluidSpec + bujía/batería.
-- Backfill desde columnas legado brand, viscosity, brakeFluidType.

CREATE TABLE "Brand" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

CREATE TABLE "ViscosityGrade" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "ViscosityGrade_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ViscosityGrade_code_key" ON "ViscosityGrade"("code");

CREATE TABLE "BrakeFluidSpec" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "BrakeFluidSpec_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BrakeFluidSpec_code_key" ON "BrakeFluidSpec"("code");

ALTER TABLE "CarModelMaster" ADD COLUMN "brandId" INTEGER;
ALTER TABLE "CarModelMaster" ADD COLUMN "viscosityGradeId" INTEGER;
ALTER TABLE "CarModelMaster" ADD COLUMN "brakeFluidSpecId" INTEGER;
ALTER TABLE "CarModelMaster" ADD COLUMN "sparkPlugReference" TEXT;
ALTER TABLE "CarModelMaster" ADD COLUMN "batteryGroupSize" TEXT;

INSERT INTO "Brand" ("name")
SELECT DISTINCT TRIM("brand")
FROM "CarModelMaster"
WHERE TRIM("brand") <> '';

INSERT INTO "Brand" ("name")
SELECT 'SIN_MARCA'
WHERE NOT EXISTS (SELECT 1 FROM "Brand" WHERE "name" = 'SIN_MARCA');

UPDATE "CarModelMaster" AS c
SET "brandId" = b."id"
FROM "Brand" AS b
WHERE TRIM(c."brand") = b."name";

UPDATE "CarModelMaster"
SET "brandId" = (SELECT "id" FROM "Brand" WHERE "name" = 'SIN_MARCA' LIMIT 1)
WHERE "brandId" IS NULL;

INSERT INTO "ViscosityGrade" ("code")
SELECT DISTINCT TRIM("viscosity")
FROM "CarModelMaster"
WHERE TRIM("viscosity") <> '';

INSERT INTO "ViscosityGrade" ("code")
SELECT 'SIN_DEFINIR'
WHERE NOT EXISTS (SELECT 1 FROM "ViscosityGrade" WHERE "code" = 'SIN_DEFINIR');

UPDATE "CarModelMaster" AS c
SET "viscosityGradeId" = v."id"
FROM "ViscosityGrade" AS v
WHERE TRIM(c."viscosity") = v."code";

UPDATE "CarModelMaster"
SET "viscosityGradeId" = (SELECT "id" FROM "ViscosityGrade" WHERE "code" = 'SIN_DEFINIR' LIMIT 1)
WHERE "viscosityGradeId" IS NULL;

INSERT INTO "BrakeFluidSpec" ("code")
SELECT DISTINCT TRIM("brakeFluidType")
FROM "CarModelMaster"
WHERE "brakeFluidType" IS NOT NULL AND TRIM("brakeFluidType") <> '';

UPDATE "CarModelMaster" AS c
SET "brakeFluidSpecId" = bf."id"
FROM "BrakeFluidSpec" AS bf
WHERE c."brakeFluidType" IS NOT NULL AND TRIM(c."brakeFluidType") = bf."code";

ALTER TABLE "CarModelMaster" DROP COLUMN "brand";
ALTER TABLE "CarModelMaster" DROP COLUMN "viscosity";
ALTER TABLE "CarModelMaster" DROP COLUMN "brakeFluidType";

ALTER TABLE "CarModelMaster" ALTER COLUMN "brandId" SET NOT NULL;
ALTER TABLE "CarModelMaster" ALTER COLUMN "viscosityGradeId" SET NOT NULL;

ALTER TABLE "CarModelMaster" ADD CONSTRAINT "CarModelMaster_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CarModelMaster" ADD CONSTRAINT "CarModelMaster_viscosityGradeId_fkey" FOREIGN KEY ("viscosityGradeId") REFERENCES "ViscosityGrade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CarModelMaster" ADD CONSTRAINT "CarModelMaster_brakeFluidSpecId_fkey" FOREIGN KEY ("brakeFluidSpecId") REFERENCES "BrakeFluidSpec"("id") ON DELETE SET NULL ON UPDATE CASCADE;
