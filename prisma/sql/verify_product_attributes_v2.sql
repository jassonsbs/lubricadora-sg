-- Verificación rápida post-migración
-- (conteos de filas con claves en JSONB)

SELECT
  COUNT(*) AS total_products,
  COUNT(*) FILTER (WHERE "attributes" ? 'dimensions') AS with_dimensions,
  COUNT(*) FILTER (WHERE "attributes" ? 'thread') AS with_thread,
  COUNT(*) FILTER (WHERE "attributes" ? 'filter_specs') AS with_filter_specs,
  COUNT(*) FILTER (WHERE "attributes"->'thread' ? 'pitch') AS with_thread_pitch
FROM "Product";

SELECT
  *
FROM "Product"
WHERE ("attributes" ? 'thread')
ORDER BY "createdAt" DESC
LIMIT 3;

