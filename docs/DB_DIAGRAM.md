# Diagrama y esquema de base de datos

Referencia rápida del modelo de datos. El **origen de verdad** es siempre `prisma/schema.prisma` en la raíz del proyecto; aquí se replica el contenido para consultas sin abrir el IDE.

---

## Relaciones (vista lógica)

```mermaid
erDiagram
  Customer ||--o{ Vehicle : owns
  Customer ||--o{ Appointment : books
  CarModelMaster ||--o{ Vehicle : catalog
  Vehicle ||--o{ ServiceOrder : has
  Vehicle ||--o{ Appointment : has
  Technician ||--o{ ServiceOrder : assigned
  ServiceOrder |o--o| ServiceBay : current_in_bay
  ServiceBay ||--o{ Appointment : optional_bay
  Order ||--o{ OrderItem : contains
  Product ||--o{ OrderItem : line
  Customer {
    int id PK
    string idNumber UK
    string phone UK
  }
  Vehicle {
    string id PK
    string plate UK
    int customerId FK
    string modelMasterId FK
  }
  ServiceOrder {
    string id PK
    string vehicleId FK
    string technicianId FK
  }
  ServiceBay {
    string id PK
    string currentOrderId FK_UK
  }
  Appointment {
    string id PK
    int customerId FK
    string vehicleId FK
    string bayId FK
  }
  Product {
    string id PK
    string sku UK
  }
```

---

## Código Prisma (`schema.prisma`)

> Copiar/actualizar este bloque cuando se modifique el schema en el repo.

```prisma
// IVA: precios sin IVA en Product; taxRate por ítem (contabilidad). Cruce filtros: oemReference + filterRole + CarModelMaster

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

/// Cédula natural (10 dígitos) vs RUC (13 dígitos) — validar longitud en aplicación
enum IdKind {
  Cedula
  Ruc
}

enum FuelType {
  Diesel
  Gasoline
}

enum ServiceOrderKind {
  Wash
  OilChange
}

enum ServiceOrderStatus {
  Pending
  InProgress
  Completed
  Cancelled
}

/// Turnos / citas (cola y agenda; n8n recordatorios, no-show, etc.)
enum AppointmentStatus {
  SCHEDULED
  CONFIRMED
  CHECKED_IN
  IN_PROGRESS
  COMPLETED
  CANCELLED
  NO_SHOW
}

/// Categoría de negocio del artículo (lubricantes, bujías, servicios, etc.)
enum ProductType {
  LUBRICANT
  FILTER
  SPARK_PLUG
  HARDWARE
  ELECTRICAL
  CHEMICAL
  SERVICE
  GENERAL_PART
}

/// Subtipo cuando type = FILTER (cruce OEM con CarModelMaster)
enum FilterRole {
  Oil
  Air
  Cabin
  Fuel
}

model Customer {
  id           Int      @id @default(autoincrement())
  idKind       IdKind
  idNumber     String   @unique
  firstName    String
  lastName     String
  phone        String   @unique
  email        String?
  birthday     DateTime?
  customerType String   @default("Local")
  address      String?
  vehicles      Vehicle[]
  appointments  Appointment[]
  createdAt     DateTime @default(now())
}

/// Catálogo técnico por modelo/generación: filtros OEM, fluidos, cilindrada, años y notas SOP
model CarModelMaster {
  id                    String    @id @default(uuid())
  brand                 String
  model                 String
  engineCode            String?
  /// Cilindrada en centímetros cúbicos (ej. 1500)
  displacementCc        Int?
  oilFilterOemReference String?
  airFilterReference    String?
  cabinFilterReference  String?
  fuelFilterReference   String?
  oilCapacityQuarts     Float
  viscosity             String
  coolantType           String?
  brakeFluidType        String?
  transmissionFluidType String?
  differentialFluidType String?
  yearStart             Int?
  yearEnd               Int?
  fuelType              FuelType?
  technicalNotes        String?   @db.Text
  vehicles              Vehicle[]

  @@index([engineCode])
  @@index([oilFilterOemReference])
  @@index([airFilterReference])
  @@index([cabinFilterReference])
  @@index([fuelFilterReference])
  @@index([yearStart, yearEnd])
}

model Vehicle {
  id               String         @id @default(uuid())
  plate            String         @unique
  year             Int?
  color            String?
  currentMileage   Int?
  avgDailyKm       Decimal?       @db.Decimal(10, 2)
  chassisNumber    String?
  alias            String?
  lastServiceDate  DateTime?
  isTaxi           Boolean        @default(false)
  customer         Customer       @relation(fields: [customerId], references: [id], onDelete: Cascade)
  customerId       Int
  modelMaster      CarModelMaster @relation(fields: [modelMasterId], references: [id])
  modelMasterId    String
  services         ServiceOrder[]
  appointments     Appointment[]
  createdAt        DateTime       @default(now())

  @@index([isTaxi])
  @@index([lastServiceDate])
}

model Technician {
  id            String         @id @default(uuid())
  fullName      String
  phone         String?
  email         String?
  employeeCode  String?        @unique
  active        Boolean        @default(true)
  createdAt     DateTime       @default(now())
  serviceOrders ServiceOrder[]

  @@index([active])
}

model ServiceOrder {
  id                 String             @id @default(uuid())
  kind               ServiceOrderKind
  status             ServiceOrderStatus @default(Pending)
  vehicle            Vehicle            @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  vehicleId          String
  notes              String?
  mileageIn          Int                @default(0)
  nextServiceMileage Int?
  scheduledDate      DateTime?
  checklistData      Json?
  technician         Technician?        @relation(fields: [technicianId], references: [id], onDelete: SetNull)
  technicianId       String?
  mediaUrls          String[]           @default([])
  totalAmount        Decimal            @default(0) @db.Decimal(12, 4)
  pointsGenerated    Int                @default(0)
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  @@index([status, kind])
  @@index([scheduledDate])
  @@index([technicianId])

  /// Pozo/rampa que tiene esta orden como trabajo en curso (1:1)
  currentServiceBay ServiceBay? @relation("ServiceBayCurrentOrder")
}

/// Pozo, rampa o área de lavado — recurso físico limitado
model ServiceBay {
  id               String           @id @default(uuid())
  name             String
  /// Lavado vs cambio de aceite (mismo criterio que ServiceOrder.kind)
  type             ServiceOrderKind
  isActive         Boolean          @default(true)
  /// Orden de servicio activa en este pozo (una orden solo en un pozo a la vez)
  currentOrderId   String?          @unique
  currentOrder     ServiceOrder?    @relation("ServiceBayCurrentOrder", fields: [currentOrderId], references: [id], onDelete: SetNull)
  appointments     Appointment[]
  createdAt        DateTime         @default(now())

  @@index([type, isActive])
}

model Appointment {
  id                  String            @id @default(uuid())
  scheduledAt         DateTime
  estimatedDuration   Int
  status              AppointmentStatus @default(SCHEDULED)
  customerId          Int
  customer            Customer          @relation(fields: [customerId], references: [id], onDelete: Cascade)
  vehicleId           String
  vehicle             Vehicle           @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  bayId               String?
  bay                 ServiceBay?       @relation(fields: [bayId], references: [id], onDelete: SetNull)
  notes               String?
  createdAt           DateTime          @default(now())

  @@index([scheduledAt])
  @@index([status])
  @@index([bayId])
  @@index([customerId])
  @@index([vehicleId])
}

/// Pedido / factura (líneas en OrderItem)
model Order {
  id        String      @id @default(uuid())
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt
  items     OrderItem[]
}

model OrderItem {
  id        String   @id @default(uuid())
  orderId   String
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id])
  quantity  Int      @default(1)
  unitPrice Decimal  @db.Decimal(12, 4)
  createdAt DateTime @default(now())

  @@index([orderId])
  @@index([productId])
}

/// Inventario y catálogo (repuestos y servicios catalogados)
model Product {
  id                String      @id @default(uuid())
  name              String
  sku               String?     @unique
  brand             String?
  /// Default solo para migraciones / filas legacy; nuevos ítems deben categorizar bien
  category          String      @default("General")
  type              ProductType @default(GENERAL_PART)
  isService         Boolean     @default(false)
  filterRole        FilterRole?
  technicalSpecs    Json?
  threadDiameterMm   Decimal?    @db.Decimal(8, 3)
  threadPitchMm      Decimal?    @db.Decimal(8, 3)
  fastenerLengthMm   Decimal?    @db.Decimal(8, 2)
  threadNominalInch  Decimal?    @db.Decimal(8, 4)
  threadsPerInch     Decimal?    @db.Decimal(6, 2)
  threadDesignation  String?
  /// Default 0 en DB para `db push` con filas existentes; corregir costo real en datos vivos
  costPrice         Decimal     @default(0) @db.Decimal(10, 2)
  priceExcludingTax Decimal     @db.Decimal(10, 2)
  taxRate           Decimal     @default(0.15) @db.Decimal(5, 2)
  stock             Int         @default(0)
  minStock          Int         @default(10)
  location          String?
  /// Cruce con CarModelMaster (filtros / repuestos catalogados por OEM)
  oemReference      String?
  engineCode        String?
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  orderItems        OrderItem[]

  @@index([oemReference, filterRole])
  @@index([engineCode])
  @@index([category, type])
  @@index([type, threadDiameterMm])
}
```

---

## Nota de mantenimiento

Si actualizas `prisma/schema.prisma`, **sincroniza** este archivo (o al menos el bloque de código y el diagrama mermaid) para que la documentación del semestre coincida con el repo.
