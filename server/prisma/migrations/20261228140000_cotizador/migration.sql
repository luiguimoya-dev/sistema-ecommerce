-- CreateTable
CREATE TABLE "PcComponent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "price" INTEGER,
    "socket" TEXT,
    "ramType" TEXT,
    "editedAt" DATETIME
);

-- CreateTable
CREATE TABLE "PcBuild" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "warrantyMonths" INTEGER NOT NULL DEFAULT 36,
    "partIds" TEXT NOT NULL DEFAULT '[]',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "editedAt" DATETIME
);

-- CreateTable
CREATE TABLE "PcProgram" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "editedAt" DATETIME
);

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "sellerId" TEXT,
    "sellerName" TEXT NOT NULL DEFAULT '',
    "customerName" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "buildName" TEXT NOT NULL DEFAULT '',
    "basePrice" INTEGER NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "discount" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL,
    "validDays" INTEGER NOT NULL DEFAULT 7,
    "warrantyMonths" INTEGER NOT NULL,
    "showPrices" BOOLEAN NOT NULL DEFAULT false,
    "includePrograms" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL DEFAULT '',
    "items" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    "rev" INTEGER NOT NULL,
    CONSTRAINT "Quote_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Counter" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "value" INTEGER NOT NULL DEFAULT 0
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "username" TEXT,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sessions" INTEGER NOT NULL DEFAULT 0,
    "lastSeenAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_User" ("createdAt", "email", "id", "name", "passwordHash", "role", "username") SELECT "createdAt", "email", "id", "name", "passwordHash", "role", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Quote_number_key" ON "Quote"("number");

-- CreateIndex
CREATE INDEX "Quote_rev_idx" ON "Quote"("rev");

-- CreateIndex
CREATE INDEX "Quote_sellerId_idx" ON "Quote"("sellerId");


-- Lista de precios de PC con la que empieza el cotizador (la misma que trae la app)
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-athlon', 'cpu', 'AMD Athlon', '', 'AM4', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-ryzen3', 'cpu', 'AMD Ryzen 3', '', 'AM4', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-5600gt', 'cpu', 'AMD Ryzen 5 5600GT', '', 'AM4', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-5700g', 'cpu', 'AMD Ryzen 7 5700G', '', 'AM4', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-8500g', 'cpu', 'AMD Ryzen 5 8500G', '', 'AM5', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-8700g', 'cpu', 'AMD Ryzen 7 8700G', '', 'AM5', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-i5-12', 'cpu', 'Intel Core i5 12va gen.', '', 'LGA1700', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('cpu-i7-9', 'cpu', 'Intel Core i7 9na gen.', '', 'LGA1151', NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('placa-a520m', 'placa', 'A520M-HDV', 'Chip AMD', 'AM4', 'DDR4');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('placa-a620m', 'placa', 'ASUS PRIME A620M-K', 'Chip AMD', 'AM5', 'DDR5');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('placa-h610m', 'placa', 'H610M-HDV', 'Chip Intel', 'LGA1700', 'DDR4');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('placa-h310', 'placa', 'H310 PRO-VH', 'Chip Intel', 'LGA1151', 'DDR4');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ram-8-d4', 'ram', '8 GB DDR4', '3200 MHz', NULL, 'DDR4');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ram-16-d4', 'ram', '16 GB DDR4', '3200 MHz', NULL, 'DDR4');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ram-8-d5', 'ram', '8 GB DDR5', '5600 MHz', NULL, 'DDR5');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ram-16-d5', 'ram', '16 GB DDR5', '5600 MHz', NULL, 'DDR5');
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ssd-256', 'disco', '256 GB SSD SATA', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ssd-512', 'disco', '512 GB SSD NVMe', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('ssd-1tb', 'disco', '1 TB SSD NVMe', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('video-radeon', 'video', 'AMD Radeon integrada', '4 GB compartidos', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('video-gt710', 'video', 'NVIDIA GT 710', '2 GB dedicados', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('gab-combo', 'gabinete', 'Combo RGB', 'Incluye teclado y mouse', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('mon-20', 'monitor', '20 pulgadas LED', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('mon-22', 'monitor', '22 pulgadas LED', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('tec-usb', 'teclado', 'Teclado y mouse USB', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('par-usb', 'parlantes', 'Parlantes de escritorio', '', NULL, NULL);
INSERT INTO "PcComponent" ("id","type","name","detail","socket","ramType") VALUES ('win', 'sistema', 'Windows 10 u 11', '64 bits', NULL, NULL);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-1', 'AMD Athlon', 5300, '["cpu-athlon","placa-a520m","ram-8-d4","video-radeon","mon-20","ssd-256","gab-combo","win"]', 0);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-2', 'AMD Ryzen 3', 5600, '["cpu-ryzen3","placa-a520m","ram-8-d4","video-radeon","mon-20","ssd-256","gab-combo","win"]', 1);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-3', 'AMD Ryzen 5 5600GT', 6800, '["cpu-5600gt","placa-a520m","ram-8-d4","video-radeon","mon-20","ssd-256","gab-combo","win"]', 2);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-4', 'AMD Ryzen 7 5700G', 7100, '["cpu-5700g","placa-a520m","ram-8-d4","video-radeon","mon-20","ssd-256","gab-combo","win"]', 3);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-5', 'Intel Core i7 9na gen.', 7200, '["cpu-i7-9","placa-h310","ram-8-d4","video-gt710","mon-22","ssd-256","gab-combo","win"]', 4);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-6', 'Intel Core i5 12va gen.', 7500, '["cpu-i5-12","placa-h610m","ram-8-d4","video-gt710","mon-20","ssd-256","gab-combo","win"]', 5);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-7', 'AMD Ryzen 5 8500G', 7800, '["cpu-8500g","placa-a620m","ram-8-d5","video-radeon","mon-20","ssd-256","gab-combo","win"]', 6);
INSERT INTO "PcBuild" ("id","name","price","partIds","sortOrder") VALUES ('equipo-8', 'AMD Ryzen 7 8700G', 8800, '["cpu-8700g","placa-a620m","ram-8-d5","video-radeon","mon-20","ssd-256","gab-combo","win"]', 7);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-1', 'Office', 'Oficina', 'Word para escribir, Excel para cuentas y PowerPoint para presentaciones.', 0);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-2', 'Acrobat Reader', 'Oficina', 'Abre, imprime y comenta documentos PDF.', 1);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-3', 'Nitro PDF', 'Oficina', 'Crea y edita archivos PDF o los convierte desde otros formatos.', 2);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-4', 'Google Chrome', 'Internet', 'Navegador rápido que guarda tus favoritos en tu cuenta de Google.', 3);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-5', 'Mozilla Firefox', 'Internet', 'Navegador que cuida tu privacidad y se adapta a tu gusto.', 4);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-6', 'Microsoft Edge', 'Internet', 'El navegador que viene con Windows, ligero y seguro.', 5);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-7', 'WhatsApp', 'Internet', 'Tus chats y llamadas en la pantalla grande de la computadora.', 6);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-8', 'ChatGPT', 'Internet', 'Asistente de inteligencia artificial para preguntas, textos e ideas.', 7);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-9', 'TikTok', 'Internet', 'Mira y publica videos cortos.', 8);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-10', 'Zoom', 'Reuniones', 'Clases y reuniones por video con muchas personas.', 9);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-11', 'Microsoft Teams', 'Reuniones', 'Chat, videollamadas y trabajo en equipo.', 10);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-12', 'Canva', 'Diseño y video', 'Diseña afiches, tarjetas y publicaciones con plantillas listas.', 11);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-13', 'CapCut', 'Diseño y video', 'Edita videos con música, textos y efectos.', 12);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-14', 'YouTube', 'Música y películas', 'Videos, música y clases para aprender de todo.', 13);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-15', 'Netflix', 'Música y películas', 'Series y películas con tu suscripción.', 14);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-16', 'Spotify', 'Música y películas', 'Millones de canciones y podcasts en línea.', 15);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-17', 'VLC', 'Música y películas', 'Reproduce casi cualquier video, audio o DVD.', 16);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-18', 'AIMP', 'Música y películas', 'Reproductor ligero para tu música guardada.', 17);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-19', 'WinRAR', 'Utilidades', 'Comprime y abre archivos ZIP y RAR.', 18);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-20', 'Lightshot', 'Utilidades', 'Captura una parte de la pantalla y márcala al instante.', 19);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-21', 'HWiNFO', 'Utilidades', 'Muestra las piezas de tu equipo y su temperatura.', 20);
INSERT INTO "PcProgram" ("id","name","category","description","sortOrder") VALUES ('prog-22', 'Wu10Man', 'Utilidades', 'Controla cuándo se actualiza Windows.', 21);
INSERT INTO "Counter" ("id","value") VALUES ('quoteNumber', 0), ('quoteRev', 0), ('pcCatalog', 1);
