-- Tienda o sucursal escrita en cada cotización
ALTER TABLE "Quote" ADD COLUMN "storeName" TEXT NOT NULL DEFAULT '';
