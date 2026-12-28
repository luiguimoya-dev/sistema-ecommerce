# NovaTech: contexto para Claude

Tienda online de computadoras con panel de administración y el asistente Techi. Detalle completo en `README.md`.

> **Este repositorio es público.** No escribas aquí, ni en el código, contraseñas, claves, datos de clientes ni enlaces privados.

## Cómo trabajar con el usuario

- Responde siempre en **español sencillo**. No asumas que sabe programar: da pasos cortos y explica qué hará cada cosa.
- Todo debe funcionar **gratis**. Techi se queda en modo básico (sin clave de IA) salvo que pida lo contrario.
- Prueba los cambios en el navegador (computadora y celular) antes de decir que están listos.
- Usa solo la paleta de la marca: `#0B2D5B`, `#0094B3`, `#00D1C1`, `#A7E4F5`, `#F5FAFF`.
- El diseño importa mucho: debe verse profesional y vender.
- Haz commit y push **solo cuando lo pida**.

## Reglas de seguridad

- Nunca muestres el contenido de `server/.env`.
- Nunca ejecutes `prisma migrate reset` ni borres `server/prisma/dev.db` o `server/uploads` sin permiso claro.
- Nunca subas `.env`, `*.db`, `server/backups` ni `server/uploads` (ya están en `.gitignore`).
- Antes de cambios grandes en los datos, guarda una copia de la base en `server/backups`.

## Encender la tienda

`.claude/launch.json` define dos servidores: `api` (puerto 3333) y `tienda` (puerto 5173). El panel está en `/admin`.

En una computadora nueva (Node.js 26):

1. `npm install` en `server/`, luego `npx prisma generate`.
2. `npm install` en `app/`.
3. Copiar los datos privados dentro de `server/`: `.env`, `prisma/dev.db` y `uploads/`. El usuario los tiene en `datos-privados-novatech.zip`. Si faltan, pídeselos; no crees una base nueva sin avisar.

En PowerShell, si `npm` o `npx` están bloqueados, usa `npm.cmd` y `npx.cmd`.

Revisar que todo compila: `npm run build` en `app/` y `npm run typecheck` en `server/`.

## Dos computadoras

- **Al empezar:** `git pull`. **Al terminar:** si el usuario lo pide, commit y `git push`.
- Si `package.json` cambió, repite `npm install`. Si hay migraciones nuevas, guarda una copia de la base y usa `npx prisma migrate deploy`.
- GitHub lleva solo el código. La base de datos y las fotos se pasan a mano con el ZIP, que **reemplaza** lo que haya en la otra computadora.
- Para hacer un ZIP nuevo, copia la base con `VACUUM INTO` (no copies el archivo en uso) y guárdalo en `server/backups`.

## Versiones

La versión está en `app/package.json` y `server/package.json` (van iguales). Cuando el usuario pida "una nueva versión": sube el número en ambos, compila, haz commit, crea la etiqueta `vX.Y.Z` y haz push de `main` y de la etiqueta.

## Dónde está cada cosa

| Tema | Archivos |
|---|---|
| Encabezado, menú y botón «Catálogo PDF» | `app/src/components/Layout.tsx` |
| Catálogo PDF (`GET /api/catalogo.pdf`) | `server/src/catalog/` (`pdf.ts` dibuja las páginas) |
| Dibujo y ventana de la ficha técnica | `app/src/components/TechSheet.tsx`, `app/src/lib/techSheet.ts` |
| PDF de fichas y su sección del panel | `app/src/lib/sheetPdf.tsx`, `app/src/pages/admin/TechSheets.tsx` |
| Fondo de la ficha | `app/public/ficha/plantilla-12x15.webp` |
| Techi básico y lo que aprende | `server/src/assistantBasic.ts`, `server/src/techiLearning.ts` |
| Datos de la tienda (por defecto) | `server/src/settings.ts`, `app/src/config/store.ts` |
| Actualizar laptops desde la hoja | `server/src/sheetImport.ts`, `app/src/pages/admin/SheetSync.tsx` (/admin/productos/hoja); `server/prisma/importar-laptops.ts` hace lo mismo en la base de esta PC |
| Costo en dólares y tipo de cambio | `server/src/pricing.ts`, `app/src/pages/admin/Pricing.tsx` (/admin/precios) |
| Cambiar la clave del panel si se olvidó | `server/src/clave.ts` (consola de Railway: `node dist/clave.js`; en la PC: `npm run admin:clave`). La escribe el usuario, nunca Claude |
| Publicación en internet | `Dockerfile`, `server/iniciar.sh` |

## App móvil (rama `app-movil`, carpeta `mobile/`)

- Cotizador Android para vendedores, en Flutter 3.50 con Modelo, Vista y Controlador, y el ORM Drift. Detalle en `mobile/README.md`.
- Herramientas en la PC principal: `I:\NovaTech-herramientas` (Flutter, Java, Android SDK). En Git Bash: `. /i/NovaTech-herramientas/env.sh` antes de usar `flutter`.
- **Vinculada a la web (28 dic):** la app lee `/api/products` y `/api/settings`, y sincroniza por `/api/app/*` (`server/src/cotizador/`; en la app, `lib/services/panel.dart` y `vinculo_controlador.dart`). El panel tiene Cotizaciones, Precios de PC, y App y vendedores. Si cambias esas rutas, no rompas las versiones ya instaladas. Pruebas: `npm test` en `server/`.
- Un usuario por vendedor (rol `VENDEDOR`): solo entra a la app, nunca al panel, y ve solo sus cotizaciones. Las contraseñas las escribe el usuario.
- Los precios de PC se cambian solo en el panel. La primera vez que un ADMIN entra en la app, los precios que ya tenía en ese equipo suben una vez.
- Apple (28 dic): sin app nativa, porque exige una cuenta de pago. Es la misma app en versión web, en `/cotizador/` (`mobile/tool/web.sh` la compila a `app/public/cotizador`). **El usuario decidió el 28 dic no publicarla todavía:** esa carpeta está en `.gitignore` y el panel no muestra el enlace. No la publiques sin que lo pida.
- Versión nueva de la app: sube `version` en `pubspec.yaml` y en `lib/version.dart`, genera el APK y el usuario lo sube en el panel (App y vendedores). El APK nunca va al repositorio.
- Diseño elegido (28 dic): combo de fotos de la PC que se arma arriba (`mobile/lib/views/widgets/combo_pc.dart`) y lista rápida abajo, con la foto de cada componente. Las fotos salieron de las imágenes del usuario (`mobile/assets/partes/`) y se eligen por el nombre en `foto_parte.dart`; son de referencia (p. ej. la placa A520M-HDV usa la foto de una ASUS A520M-A II). La foto exacta se sube en el panel, en Precios de PC. El PDF del cliente también lleva el combo de fotos (lo pidió el usuario), con la nota «Imágenes de referencia». Empieza con los 8 equipos de Bs 5.300 a 8.800; los componentes sueltos no traen precio: no los inventes.
- Garantías (28 dic, las dictó el usuario): laptops 1 año; PC 3 años en hardware y 1 año en software. Windows permanente y Office 1 año desde la compra. Servicio técnico propio: Worktech, 63077755. Textos en `mobile/lib/models/respaldo.dart`. La copia de cada cotización va al WhatsApp de la tienda.
- **Publicado (28 dic):** el panel del cotizador está en internet. A `main` va solo la tienda y el panel; la app (`mobile/`) y estas notas se quedan en la rama `app-movil`. Si hay migraciones pendientes, `server/iniciar.sh` guarda antes una copia en el disco (`/data/antes-de-actualizar-*.db`).
- Nunca subas `mobile/android/key.properties` ni `cotizador.jks` (la firma). Sin ellos no se puede actualizar la app instalada.

## Decisiones tomadas

- **Catálogo PDF:** solo productos visibles, con stock y con precio. Se rehace solo cuando cambian los datos. Laptops, escritorio y All in One: 1 o 2 por página. Tamaño carta. Laptops, PCs y All in One se separan por uso (Gaming, Diseño, Oficina y Empresa, Estudio y Hogar; manda el primer uso del producto), y cada sección empieza con una hoja separadora con Techi haciendo algo de ese tipo (`server/src/catalog/techi.ts`).
- **Botón del catálogo:** en la esquina superior derecha, junto al carrito. Con texto desde 1520 px (`min-[95rem]`), solo ícono en pantallas menores.
- **Ficha técnica:** 12 × 15 cm, girada, arriba o abajo a la derecha de una hoja carta. El cliente solo la ve; imprimir y descargar es del personal. El PDF puede ser de 2 por hoja carta o de 1 por página.
- **Productos con precio 0** no se pueden publicar.
- **Precios en dólares (privado):** con `costUsd`, precio Bs = costo × tipo de cambio × (1 + ganancia %), redondeado hacia arriba a 50 (termina en 00 o 50). Tipo de cambio: dólar paralelo de Binance P2P (dolarapi.com, revisado cada hora) o uno manual, nunca menor al mínimo (12,15, el de compra de la tienda). Ganancia por producto o la de por defecto. Costo, ganancia y tipo de cambio nunca van en rutas públicas: el panel usa `adminDTO`.
- **Precio oficial de la hoja (8 dic, decisión del usuario):** si la hoja trae PRECIO OFICIAL (Bs), ese es el precio y se borra `costUsd` para que el dólar no lo cambie. La columna sin título que sigue es el precio con descuento (el oficial va tachado); si es más de 10 % menor se ignora y el importador avisa.
- **Importador** (`npm run importar:laptops`): lee `LAPTOPS_SHEET_URL` de `server/.env` (desde el 8 dic, la pestaña gid 254539442). Conserva stock, fotos, textos y visibilidad. `FIXES` guarda correcciones confirmadas por la tienda: no las deshagas. Los textos de gráficas "AMD Radeon … Dedicada" se dejan como están, y los datos de Acer "Ebook Yoga" y de Lenovo V15 Athlon (2 GB) ya fueron verificados.

## Pendiente (al 26 de diciembre de 2026)

- La tienda muestra las 25 laptops reales de la hoja y 2 tablets. El 26 dic, a pedido del usuario, se **ocultaron** (no se borraron) los 16 productos de ejemplo (`p1`–`p16`), con sus reseñas, y los 3 combos. No volver a mostrarlos sin que lo pida.
- La hoja tiene dos columnas «PRECIO OFICIAL» (B, nueva y sin descuento; R, la de los precios actuales). El panel pregunta cuál usar: falta que el usuario decida.
- Stock provisional de 10 en cada laptop: falta el stock real. Faltan fotos (solo la TUF Gaming F16 tiene).
- Tablets (8 dic): Sudstar ST-MT17 Pro publicada a Bs 1.450 (falta RAM y almacenamiento). TCL TAB 10L LTE Gen 4 publicada a Bs 2.000. Sus fotos son de la caja, provisionales.
- Las categorías sin productos (tablets, escritorio, etc.) siguen en el menú.
- Cifras, testimonios y cupón de ejemplo ya se quitaron (26 dic). Las cifras reales se llenan en Configuración; vacías o en 0 no se muestran. Falta que el usuario confirme las promesas de la portada (distribuidor autorizado, servicio técnico propio, entrega en 24 h, factura).
- **Tienda publicada (26 dic):** https://sistema-ecommerce-production.up.railway.app (Railway, proyecto «sweet-passion», servicio `sistema-ecommerce`, disco en `/data`). El proyecto «patient-mercy» de esa cuenta es otra página del usuario: no tocarlo.
- **Los datos de internet son los que valen.** La base de esta PC quedó como copia de pruebas: no volver a subirla encima (borraría pedidos y cambios). `npm run importar:laptops` solo cambia la base local. En internet se actualiza desde el panel: Productos → «Actualizar desde la hoja» (muestra los cambios, se elige cuáles aplicar y antes guarda `antes-de-la-hoja.db` junto a la base). El enlace de la hoja se guarda en la base, nunca en el código.
- Un `git push` no actualiza la tienda solo (se conectó como repositorio público). Tras el push: `railway redeploy --from-source` con el proyecto y servicio de arriba.
- La prueba de Railway termina cerca del 25 de enero de 2027: hay que pasar al plan Free (1 proyecto y 1 disco en total, y la cuenta tiene dos) o al de $5.
