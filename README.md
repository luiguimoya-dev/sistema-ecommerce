# NovaTech: tienda de computadoras multiplataforma

Tienda online para vender laptops, computadoras de escritorio, All in One, impresoras y accesorios,
con **panel de administración** para productos, inventario, pedidos y reseñas.
Hay un solo código para web, Android, iOS y Windows.

> "NovaTech", los productos, los precios y las reseñas son **de ejemplo**. Los datos de la empresa y de
> cobro se editan en el panel: **/admin → Configuración**; el catálogo, en **/admin → Productos**.

```
Sistema Ecommerce/
├── app/      ← tienda + panel de administración (React + Vite + Tailwind)
├── mobile/   ← app Android para cotizar (Flutter), en la rama app-movil
└── server/   ← API (Node.js + Fastify + Prisma, SQLite en desarrollo / PostgreSQL en producción)
```

## Cómo ejecutarla (desarrollo)

Necesitas dos terminales:

```powershell
cd server
npm install
npx prisma migrate dev   # crea la base de datos y carga los datos de ejemplo
npm run dev              # API en http://localhost:3333
```

```powershell
cd app
npm install
npm run dev              # tienda en http://localhost:5173 · panel en http://localhost:5173/admin
```

**Acceso al panel:** se entra con **usuario y contraseña**. El usuario inicial es `admin` (`ADMIN_USERNAME`) y la contraseña está en `ADMIN_PASSWORD`, ambos en `server/.env`
(este archivo se generó con una contraseña aleatoria y **no** debe subirse a git). Cámbiala desde el
panel con el botón "Mi cuenta", donde también puedes cambiar tu usuario.

## Qué hace el backend

| Área | Detalle |
|---|---|
| **Catálogo** | Búsqueda, filtros (categoría, marca, uso, presupuesto), orden y paginación en el servidor |
| **Precios seguros** | El servidor recalcula cada precio (base + variantes); nunca confía en lo que envía el navegador |
| **Combos** | Si el carrito trae todos los productos de un combo, el descuento se aplica automáticamente |
| **Stock** | Se descuenta al comprar de forma atómica (dos clientes no pueden llevarse la última unidad). Al cancelar un pedido, se devuelve |
| **Pedidos** | Código para el cliente (`NT-…`), estados Pendiente → Pagado → Enviado → Entregado / Cancelado |
| **Seguimiento** | El cliente consulta su pedido en `/pedido` con código + celular |
| **Reseñas** | Los clientes escriben reseñas; se publican solo al aprobarlas y la valoración se recalcula sola |
| **Boletín** | Guarda los correos de quienes piden el cupón; se exportan a CSV desde el panel |
| **Imágenes** | Subida desde el panel (JPG/PNG/WEBP/AVIF, máx. 5 MB) a `server/uploads` |
| **Seguridad** | Login con JWT (12 h), contraseñas con bcrypt, roles ADMIN/STAFF, límite de intentos en login, pedidos y reseñas, validación de todos los datos con Zod |

### Panel de administración (`/admin`)
- **Panel:** ventas, pedidos, ticket promedio, ventas de los últimos 14 días, stock bajo, más vendidos.
- **Pedidos:** filtros por estado, búsqueda, detalle, cambio de estado y botón de WhatsApp al cliente.
- **Productos:** stock y visibilidad editables desde la lista; formulario completo con fotos, **video opcional**
  (YouTube, TikTok o Vimeo se ven dentro de la ficha; Facebook/Instagram con botón), variantes, etiquetas y vista
  previa de la tarjeta. Las **especificaciones** traen campos sugeridos según la categoría (laptops, tablets,
  proyectores, impresoras…), definidos en `app/src/config/specTemplates.ts`. El campo "Regalo por tu compra" se
  destaca junto al precio.
- **Reseñas** (moderación) y **Suscriptores** (exportar CSV).
- **Configuración:** WhatsApp, dirección, horario, mapa, redes sociales, envío, garantía, anuncios y
  **métodos de pago** (QR con imagen, transferencia con datos de cuenta, contra entrega). Al guardar, la
  tienda se actualiza sola; al confirmar un pedido el cliente ve cómo pagar y un botón para enviar el
  comprobante por WhatsApp.

### Techi, el asesor con IA
El chat de Techi (botón flotante y "Pregúntale a Techi" en el inicio) responde preguntas abiertas con el catálogo
real: precios, stock, especificaciones, regalos, envío, garantía y formas de pago. Recomienda productos con tarjeta
y botón de compra, y sabe qué ficha está mirando el cliente. Código: `server/src/assistant.ts`.

- **Activar la IA:** crea una clave en https://platform.claude.com y pégala en `server/.env` como
  `ANTHROPIC_API_KEY="..."`; luego reinicia la API. Usa Claude Opus 5.5 con esfuerzo bajo (respuestas rápidas) y
  la respuesta llega en streaming. Tiene activado el respaldo del servidor (`fallbacks: "default"`): si el modelo
  declina una pregunta, la API la reintenta con otro modelo.
- **Sin clave (gratis)**, o si la API falla, Techi responde en **modo básico** (`server/src/assistantBasic.ts`),
  sin costo y en milisegundos. Entiende:
  - productos por nombre aunque estén mal escritos ("mackbook", "lapto", "baterya") y "este equipo" en una ficha;
  - comparaciones ("compara la ROG con la MacBook", "¿cuál de esas me conviene?");
  - batería, peso, potencia, pantalla, RAM/almacenamiento, ofertas, lo más barato, presupuesto ("5 mil",
    "entre 3000 y 6000"), uso y tipo de equipo; si hay pocas opciones, sugiere una que supera un poco el presupuesto;
  - preguntas de seguimiento ("¿y la más barata?" recuerda el uso y el presupuesto dichos antes);
  - términos técnicos con explicación y recomendación: RAM, SSD, i5 vs i7, gráficas, OLED/Hz, Mac vs Windows,
    laptop vs escritorio, tinta continua vs láser, lúmenes;
  - pagos, envío, garantía, dirección, horario y contacto (con los datos de Configuración).
  Si no entiende, lo dice y ofrece el asesor humano. Para agregar términos al glosario, edita `TOPICS` en ese archivo.
- **Techi aprende gratis** (`/admin → Techi`, código en `server/src/techiLearning.ts`): las preguntas que no entendió
  se guardan (solo el texto, agrupadas y ordenadas por frecuencia; máximo 500). Con **"Enseñar respuesta"** escribes
  palabras clave y la respuesta (puedes agregar tarjetas de productos); desde ese momento Techi la usa con todos los
  clientes, aunque pregunten con otras palabras. Estas respuestas se revisan **antes que todo** (también si algún día
  activas la IA, y así ahorras consultas).
- Límite: 30 preguntas por minuto por visitante; se envían como máximo los últimos 12 mensajes.

### Optimizaciones gratuitas incluidas
| Qué | Beneficio |
|---|---|
| **Fotos a WebP de máx. 1600 px** al subirlas (con `sharp`) | Pesan hasta 10 veces menos: la tienda carga más rápido y gastas menos almacenamiento y datos. El QR y el logo se guardan sin pérdida. Rechaza archivos que no son imágenes reales |
| **Compresión brotli/gzip** | La API y la tienda viajan ~70 % más livianas |
| **Caché de 1 año** para archivos con huella e imágenes | Las visitas repetidas casi no descargan nada |
| **Vista previa al compartir** (WhatsApp, Facebook) | Cada producto muestra una tarjeta con foto, nombre y precio: `/api/og/<slug>.jpg` |
| **Botón "Compartir"** en cada ficha | Tus clientes difunden tus productos gratis |
| **SEO**: título y descripción por producto, datos estructurados, `/sitemap.xml`, `/robots.txt` | Google puede mostrar precio y stock en los resultados. Registra el sitemap en Google Search Console (gratis) |
| **Aviso de pedidos nuevos** en el panel | Sonido, aviso y número en la pestaña cada vez que entra un pedido (revisa cada 20 s); con "Activar avisos", también notificación del navegador. Sin correo ni SMS |

Para las vistas previas y el sitemap en producción, define `SITE_URL="https://tu-dominio"` en `server/.env`.

### API principal

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/products?category=&q=&brand=&use=&max=&sort=&page=` | Catálogo paginado |
| GET | `/api/products/:slug` | Ficha + reseñas aprobadas + relacionados |
| GET | `/api/categories`, `/api/brands`, `/api/bundles` | Datos de navegación |
| POST | `/api/cart/quote` | Totales reales del carrito (combos, envío) |
| POST | `/api/orders` · GET `/api/orders/track` | Crear y seguir pedidos |
| POST | `/api/auth/login` | Acceso al panel |
| * | `/api/admin/...` | Panel (requiere token) |

## Producción (Railway)

Un solo servicio entrega la API y la tienda (`Dockerfile`). La base SQLite y las fotos viven en un
disco permanente (*volume*) montado en `/data`: nunca pasan por GitHub.

1. En Railway: **New Project → GitHub Repository** y elige este repositorio.
2. No hace falta configurar variables: ya vienen en el `Dockerfile`, y la clave de sesiones se crea sola en el disco.
3. Agrega un **Volume** con ruta `/data`. Sin él, los datos se pierden en cada actualización.
4. **Settings → Networking → Generate Domain** para tener el enlace público.
5. Sube los datos con la CLI de Railway (`tienda.db` y `uploads` a la raíz del volume) y reinicia el servicio.

Tras un `git push`, actualiza la tienda con `railway redeploy --from-source` (o conecta la app de GitHub de Railway para que sea automático). Los datos de internet y los de la PC son **independientes**: una vez
publicada, los cambios de productos se hacen en el panel de internet.

### Multiplataforma

| Plataforma | Cómo |
|---|---|
| **Web / PWA** | Desde el navegador: "Instalar app" (Android, iOS, Windows) |
| **Android / iOS** (tiendas) | Capacitor: `npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios`, `npx cap init`, compila con `VITE_API_URL=https://tu-api.com npm run build`, `npx cap add android` / `ios` |
| **Windows (.exe)** | Tauri apuntando a `app/dist`, con `VITE_API_URL` igual que arriba |

## Estructura

```
app/src/
├── config/        ← datos de la tienda (store.ts) y listas (usos, etiquetas)
├── lib/api.ts     ← cliente HTTP (token, errores, URL de la API)
├── services/      ← catalog.ts (tienda) y admin.ts (panel): ÚNICO punto de acceso a la API
├── store/         ← carrito/favoritos/comparador (shop.ts) y sesión del panel (admin.ts)
├── components/    ← Layout, ProductCard, ProductVisual, ui
└── pages/         ← tienda + pages/admin/ (Dashboard, Orders, Products, ProductForm, Reviews)

server/
├── prisma/        ← schema.prisma (modelo de datos), migraciones, seed.ts
└── src/
    ├── app.ts     ← arranque de Fastify, CORS, errores, archivos estáticos
    ├── orders.ts  ← precios, combos, stock y estados (lógica de negocio)
    └── routes/    ← public.ts (tienda) y admin.ts (panel + login)
```

## Qué tomé de las páginas de referencia

Patrones adaptados de Bushbalm, ColourPop, Fenty Beauty, Glossier y Anyday:
- barra de anuncios rotativa;
- progreso hacia el envío gratis;
- estrellas y número de reseñas en cada tarjeta;
- etiquetas (Más vendido, Nuevo, Oferta…);
- precio tachado con %;
- combos con ahorro;
- selector de variantes;
- quiz asesor;
- franja de confianza y métodos de pago;
- captura de correo con incentivo.

**Extras para tecnología:** comparador, favoritos, "vistos recientemente", venta cruzada, pedidos por
WhatsApp, seguimiento de pedidos, cuotas, fecha estimada de entrega y retiro en tienda.

## Próximos pasos sugeridos

1. **Contenido real:** fotos, logo y datos de la tienda; reemplazar los productos y las reseñas de ejemplo.
2. **Confirmación automática de pagos QR** (QR dinámico de tu banco con aviso de pago). Hoy el cliente
   envía el comprobante por WhatsApp y tú marcas el pedido como "Pagado". El punto de integración es
   `createOrder` en `server/src/orders.ts`.
3. **Notificaciones:** correo/WhatsApp automático al cliente cuando cambia el estado del pedido, y envío
   del cupón del boletín (hoy la lista se exporta a mano).
4. **Gestión de usuarios y categorías** desde el panel (hoy: un admin vía seed; categorías vía seed).
5. **Cuentas de cliente** con historial de pedidos.
6. **SEO:** si Google es un canal clave, migrar la tienda web a Next.js reutilizando componentes.
7. **Tipos compartidos** entre `app` y `server` en un paquete común (monorepo) y pruebas automáticas.
