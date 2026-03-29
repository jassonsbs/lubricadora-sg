-- Porcentaje de ganancia sobre costo: ((priceExcludingTax - costPrice) / costPrice) * 100
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "profit_margin_percent" DECIMAL(10, 4);

UPDATE "Product"
SET "profit_margin_percent" = CASE
  WHEN "costPrice"::numeric > 0 THEN
    ROUND(
      (
        ("priceExcludingTax"::numeric - "costPrice"::numeric)
        / "costPrice"::numeric
        * 100
      )::numeric,
      4
    )
  ELSE NULL
END;
