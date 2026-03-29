-- Categoría General: un solo TypeProduct "General". Migra productos y elimina tipos duplicados del rubro mixto.

INSERT INTO "TypeProduct" ("categoryId", "name_type_product", "position")
SELECT pc.id, 'General', 10
FROM "ProductCategory" pc
WHERE pc.category_name = 'General'
ON CONFLICT ("categoryId", "name_type_product") DO NOTHING;

-- Productos en otro rubro que apuntaban al TypeProduct homónimo bajo General → fila correcta de su categoría.
UPDATE "Product" p
SET "typeProductId" = alt.id
FROM "TypeProduct" stale
JOIN "ProductCategory" pc_g ON pc_g.id = stale."categoryId" AND pc_g.category_name = 'General'
JOIN "TypeProduct" alt ON alt.name_type_product = stale.name_type_product
WHERE stale.name_type_product <> 'General'
  AND p."typeProductId" = stale.id
  AND p."categoryId" <> stale."categoryId"
  AND alt."categoryId" = p."categoryId";

UPDATE "Product" p
SET "typeProductId" = keeper.id
FROM "ProductCategory" pc
JOIN "TypeProduct" keeper
  ON keeper."categoryId" = pc.id AND keeper.name_type_product = 'General'
JOIN "TypeProduct" stale
  ON stale."categoryId" = pc.id AND stale.name_type_product <> 'General'
WHERE pc.category_name = 'General'
  AND p."typeProductId" = stale.id;

DELETE FROM "TypeProduct" tp
USING "ProductCategory" pc
WHERE pc.category_name = 'General'
  AND tp."categoryId" = pc.id
  AND tp.name_type_product <> 'General';
