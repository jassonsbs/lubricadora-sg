-- Etiquetas cortas en Lubricantes (UI); idempotente.
UPDATE "TypeProduct" tp
SET "name_type_product" = 'Caja (Manual/Valvulina)'
FROM "ProductCategory" pc
WHERE tp."categoryId" = pc.id
  AND pc."category_name" = 'Lubricantes'
  AND tp."name_type_product" <> 'Caja (Manual/Valvulina)'
  AND (
    tp."name_type_product" LIKE 'Caja (Manual / Valvulina)%'
    OR tp."name_type_product" = 'Caja (Manual / Valvulina)'
  );

UPDATE "TypeProduct" tp
SET "name_type_product" = 'Transmisión (Automatica/7ATF)'
FROM "ProductCategory" pc
WHERE tp."categoryId" = pc.id
  AND pc."category_name" = 'Lubricantes'
  AND tp."name_type_product" <> 'Transmisión (Automatica/7ATF)'
  AND (
    tp."name_type_product" LIKE 'Transmisión (Automática / ATF)%'
    OR tp."name_type_product" = 'Transmisión (Automática / ATF)'
  );
