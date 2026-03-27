BEGIN;

-- Migra campos legacy de `Product` hacia `Product.attributes` (JSONB) con el anidamiento requerido.
-- No elimina columnas legacy; solo preserva el histórico en JSON para evitar pérdida de datos.

ALTER TABLE "Product"
ADD COLUMN IF NOT EXISTS "attributes" JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE "Product"
SET "attributes" =
  COALESCE("attributes", '{}'::jsonb)
  || jsonb_strip_nulls(
    jsonb_build_object(
      -- Pernos / tornillería
      'dimensions',
        CASE
          WHEN "fastenerLengthMm" IS NULL AND "threadDiameterMm" IS NULL
            THEN NULL
          ELSE jsonb_strip_nulls(
            jsonb_build_object(
              'length', to_jsonb("fastenerLengthMm"),
              'diameter', to_jsonb("threadDiameterMm"),
              'unit', 'mm'
            )
          )
        END,

      'thread',
        CASE
          WHEN
            "threadPitchMm" IS NULL
            AND "threadDesignation" IS NULL
            AND "threadDiameterMm" IS NULL
            AND "threadNominalInch" IS NULL
            AND "threadsPerInch" IS NULL
          THEN NULL
          ELSE jsonb_strip_nulls(
            jsonb_build_object(
              'pitch', to_jsonb("threadPitchMm"),
              'designation', "threadDesignation",
              'nominalInch', to_jsonb("threadNominalInch"),
              'tpi', to_jsonb("threadsPerInch")
            )
          )
        END,

      -- Filtros (ejemplo de contrato: attributes.filter_specs.*)
      'filter_specs',
        CASE
          WHEN "filterRole" IS NULL AND "engineCode" IS NULL
            THEN NULL
          ELSE jsonb_strip_nulls(
            jsonb_build_object(
              'role',
                CASE
                  WHEN "filterRole" IS NULL THEN NULL
                  ELSE upper("filterRole"::text)
                END,
              'engineCode', "engineCode",
              -- tu ejemplo usa `thread_size`; lo mapeamos desde legacy `threadDesignation`
              'thread_size', "threadDesignation"
            )
          )
        END
    )
  );

COMMIT;

