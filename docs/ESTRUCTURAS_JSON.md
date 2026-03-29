# Estructuras JSON (con referencias)

Este documento resume las estructuras tipo JSON (objetos serializados) que maneja el proyecto. Cuando el contrato proviene de un `type`/función del repo, se incluye la referencia directa al archivo correspondiente.

## 1) `Product.attributes` (JSONB en Prisma)

La columna `Product.attributes` se guarda como JSONB en la base de datos y en el frontend/backend se trata como objetos con el estándar definido en `src/types/product-attributes.ts`.

Referencia principal:
- `src/types/product-attributes.ts`
- Migraciones/lectura legacy para filtros: `src/lib/filter-crossover.ts`

### 1.1) `Product.attributes` por categoría (mapeo real del modal)

El JSONB `Product.attributes` **no incluye** `category` ni un wrapper `{ attributes: ... }`.
Solo se guarda el objeto de claves que construye el modal y se envía como `attributes` en `createProduct`.

Referencia (dónde se construye):
- Modal: `src/app/(erp)/inventario/inventario-product-form.tsx` (`attributesDraft` + `cleanAttributes`)
- Persistencia: `src/services/inventario.service.ts` (`createProduct` guarda `params.attributes` directo)

Nota sobre tipos:
- El modal guarda valores como `string` (aunque conceptualmente sean “numéricos” en algunos campos). Por eso, en el JSON de `attributes` esos campos suelen verse como `string`.

#### `Product.category = "Lubricantes"`

```json
{
  "viscosity": "5W-30",
  "baseType": "Sintético",
  "containerSize": "Galón",
  "useType": "Motor"
}
```

Campos del modal:
- `viscosity`
- `baseType`
- `containerSize`
- `useType`

#### `Product.category = "Filtros"`

```json
{
  "filterCategory": "Oil",
  "oemCode": "15400-PLM-A01",
  "crossReference": "PH2835, W712, C-111"
}
```

Campos del modal:
- `filterCategory`
- `oemCode`
- `crossReference`

#### `Product.category = "Pernos y Tornillería"`

```json
{
  "size": "10mm / 3/8",
  "threadPitch": "1.25 / 1.50 / UNC",
  "length": "50mm / 2 in",
  "grade": "8.8",
  "headType": "Hex"
}
```

Campos del modal:
- `size`
- `threadPitch`
- `length`
- `grade`
- `headType`

#### `Product.category = "Aditivos y Químicos"`

```json
{
  "function": "Injector Cleaner",
  "application": "Fuel Tank",
  "volume": "250ml / 12oz",
  "useType": "Motor"
}
```

Campos del modal:
- `function`
- `application`
- `volume` (se guarda como string desde el input) / `Contenido`
- `useType` (texto largo: instrucciones de uso)

#### `Product.category = "Repuestos"`

```json
{
  "compatibility": "Aveo Family / Tucson IX",
  "position": "Front / Rear / Left / Right",
  "techSpecs": "Ceramic / Iridium / 6-Ribs",
  "subSystem": "Brakes / Suspension / Engine"
}
```

Campos del modal:
- `compatibility`
- `position`
- `techSpecs`
- `subSystem`

#### `Product.category = "Eléctrico"`

Mismo bloque de atributos que Repuestos (modal compartido en el alta):

```json
{
  "compatibility": "Según aplicación por vehículo",
  "position": "Óptica delantera / Caja de fusibles",
  "techSpecs": "H7 55W / 12V 40A",
  "subSystem": "Iluminación / Eléctrico"
}
```

Campos del modal:
- `compatibility`
- `position`
- `techSpecs`
- `subSystem`

#### `Product.category = "Limpieza"`

```json
{
  "saleFormat": "Unit / Pack / Pound",
  "material": "Microfiber / Cotton / Sponge",
  "scent": "Lemon / New Car / None"
}
```

Campos del modal:
- `saleFormat`
- `material`
- `scent`

#### `Product.category = "Servicio"`

Para este tipo, el modal no solicita atributos adicionales; `Product.attributes` puede quedar vacío u omitido:
- `{}` (objeto vacío)

Campos del modal:
- ninguno

### 1.2) Compatibilidad legacy para filtros (`filter-crossover`)

En `src/lib/filter-crossover.ts`, al resolver alternativas de filtros se leen **dos formatos** dentro del mismo objeto `Product.attributes`:

1) **Nuevo formato “flat”** (migrado):
- `filterCategory` (string)
- `oemCode` (string)

2) **Legacy migrado (nested)**:
- `filter_specs.role` (string)
- `filter_specs.engineCode` (string)

Ejemplo legacy:

```json
{
  "filter_specs": {
    "role": "OIL",
    "engineCode": "EC-123"
  }
}
```

Referencia:
- `src/lib/filter-crossover.ts` (función `getFilterSpecs`)

## 2) Respuestas JSON de servicios (server actions / endpoints)

Aquí se documentan los objetos que se retornan desde funciones `export async function ...` en `src/services/*` y `src/services/*.actions.ts`. Aunque no sean endpoints REST, el resultado se serializa y se usa desde el frontend.

### 2.1) Inventario: `listProductsTable`

Referencia:
- `src/services/inventario.service.ts`
- Consumido por: `src/app/(erp)/inventario/inventario-table.tsx`

Retorno:

```json
{
  "rows": [
    {
      "id": "string",
      "name": "string",
      "sku": "string | null",
      "brand": "string | null",
      "category": "string",
      "type": "ProductType",
      "stock": 0,
      "minStock": 0,
      "location": "string | null",
      "priceExcludingTax": 0,
      "oemReference": "string | null"
    }
  ],
  "total": 0
}
```

Tipos/nota:
- `priceExcludingTax` se devuelve como `number` (se fuerza con `Number(...)`).

### 2.2) Clientes: `listCustomersTable`

Referencia:
- `src/services/cliente.service.ts`
- Consumido por: `src/app/(erp)/clientes/clientes-table.tsx`

Retorno:

```json
{
  "rows": [
    {
      "id": 0,
      "idKind": "Cedula | Ruc",
      "idNumber": "string",
      "fullName": "string",
      "phone": "string",
      "email": "string | null",
      "customerType": "string"
    }
  ],
  "total": 0
}
```

### 2.3) Puntos: `placeholderPuntosService`

Referencia:
- `src/services/puntos.service.ts`

Retorno:

```json
{ "ok": true }
```

### 2.4) Cruce de filtros: `getFilterAlternativesForVehicleByFilterRole`

Referencia:
- `src/lib/filter-crossover.ts`

Retorna uno de estos contratos:

Caso OK:
```json
{
  "ok": true,
  "items": [
    {
      "id": "string",
      "name": "string",
      "sku": "string | null",
      "brand": "string | null",
      "oemReference": "string | null",
      "stock": 0,
      "priceExcludingTax": "string",
      "priceWithTaxIncluded": 0
    }
  ]
}
```

Caso error:
```json
{
  "ok": false,
  "reason": "string"
}
```

Nota:
- `priceExcludingTax` se guarda como string (`toString()`), mientras `priceWithTaxIncluded` es `number`.

### 2.5) Webhook n8n: `POST /api/webhooks/n8n`

Referencia:
- `src/app/api/webhooks/n8n/route.ts`

Retornos posibles:

401 (no autorizado):
```json
{ "ok": false, "error": "Unauthorized" }
```

400 (JSON inválido):
```json
{ "ok": false, "error": "Invalid JSON" }
```

200 (ok):
```json
{
  "ok": true,
  "received": true,
  "echo": {}
}
```

El body del request se trata como `unknown` y se devuelve en `echo`.

## 3) Ejemplos de respuestas en `taller.actions.ts` (ok/error)

Referencia:
- `src/services/taller.actions.ts`

### 3.1) `searchVehicleByPlate`

Caso no encontrado:
```json
{ "found": false, "plate": "string" }
```

Caso encontrado:
```json
{
  "found": true,
  "vehicle": {
    "id": "string",
    "plate": "string",
    "year": 0,
    "color": "string | null",
    "currentMileage": 0,
    "avgDailyKm": 0,
    "chassisNumber": "string | null",
    "alias": "string | null",
    "lastServiceDate": "ISO string | null",
    "isTaxi": false,
    "customer": {
      "idKind": "Cedula | Ruc",
      "idNumber": "string",
      "firstName": "string",
      "lastName": "string",
      "phone": "string",
      "customerType": "string"
    },
    "modelMaster": {
      "brand": "string",
      "model": "string",
      "engineCode": "string | null",
      "displacementCc": 0,
      "oilFilterOemReference": "string | null",
      "airFilterReference": "string | null",
      "cabinFilterReference": "string | null",
      "fuelFilterReference": "string | null",
      "oilCapacityQuarts": 0,
      "viscosity": "string | null",
      "coolantType": "string | null",
      "brakeFluidType": "string | null",
      "transmissionFluidType": "string | null",
      "differentialFluidType": "string | null",
      "yearStart": 0,
      "yearEnd": 0,
      "fuelType": "FuelType | null",
      "technicalNotes": "string | null"
    }
  }
}
```

### 3.2) `registerCustomerAndVehicle`

OK:
```json
{ "ok": true }
```

Error:
```json
{ "ok": false, "error": "string" }
```

