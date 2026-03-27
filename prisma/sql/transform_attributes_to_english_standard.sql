BEGIN;

/*
  Corrige/acomoda para que `attributes` tenga también el formato "flat"
  que pide el nuevo English Standard:
  - HARDWARE: size, threadPitch, length (derivados del nested legacy)
  - FILTERS: filterCategory, oemCode (derivados del nested legacy)

  Importante: NO elimina las llaves legacy (dimensions/thread/filter_specs),
  solo agrega/expone las nuevas para compatibilidad.
*/

UPDATE "Product"
SET "attributes" =
  COALESCE("attributes", '{}'::jsonb)
  || jsonb_strip_nulls(
    jsonb_build_object(
      -- HARDWARE (Pernos/Tornillería)
      'length',
        CASE
          WHEN ("attributes"->'dimensions'->'length') IS NOT NULL
            THEN ("attributes"->'dimensions'->'length')
          ELSE NULL
        END,

      'threadPitch',
        CASE
          WHEN ("attributes"->'thread'->'pitch') IS NOT NULL
            THEN ("attributes"->'thread'->'pitch')
          ELSE NULL
        END,

      'size',
        CASE
          WHEN ("attributes"->'dimensions'->>'diameter') IS NULL
            AND ("attributes"->'thread'->>'nominalInch') IS NULL
            THEN NULL
          WHEN ("attributes"->'dimensions'->>'diameter') IS NOT NULL
            AND ("attributes"->'thread'->>'nominalInch') IS NOT NULL
            THEN
              (("attributes"->'dimensions'->>'diameter') || 'mm / ' || ("attributes"->'thread'->>'nominalInch') || ' in')
          WHEN ("attributes"->'dimensions'->>'diameter') IS NOT NULL
            THEN (("attributes"->'dimensions'->>'diameter') || 'mm')
          ELSE
            (("attributes"->'thread'->>'nominalInch') || ' in')
        END,

      -- FILTERS
      'filterCategory',
        CASE
          WHEN ("attributes"->'filter_specs'->>'role') IS NULL
            THEN NULL
          WHEN ("attributes"->'filter_specs'->>'role') = 'OIL' THEN 'Oil'
          WHEN ("attributes"->'filter_specs'->>'role') = 'AIR' THEN 'Air'
          WHEN ("attributes"->'filter_specs'->>'role') = 'CABIN' THEN 'Cabin'
          WHEN ("attributes"->'filter_specs'->>'role') = 'FUEL' THEN 'Fuel'
          ELSE ("attributes"->'filter_specs'->>'role')
        END,

      'oemCode',
        CASE
          WHEN ("attributes"->'filter_specs'->>'engineCode') IS NULL
            THEN NULL
          ELSE ("attributes"->'filter_specs'->>'engineCode')
        END
    )
  );

COMMIT;

