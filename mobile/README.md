# Cotizador NovaTech (app Android)

App para que los vendedores armen cotizaciones de PC de escritorio y laptops, y las envíen en PDF o por WhatsApp.
Se desarrolla en la rama `app-movil`.

## Qué hace

- **Cotizar:** se parte de un equipo base (con precio de todo el conjunto) o desde cero. Cada parte elegida aparece en la pantalla principal, en el combo de fotos y en el total. Avisa si el procesador, la tarjeta madre y la memoria no son compatibles.
- **Combo de fotos:** cada parte elegida aparece con su foto, como en un afiche. Las fotos están en `assets/partes/` y se buscan por el nombre (`lib/views/widgets/foto_parte.dart`); si en el panel se sube una foto propia, manda esa.
- **Laptops y más:** todo lo publicado en la tienda en línea (precio, foto y datos), por categorías. Se lee y queda guardado para cotizar sin internet.
- **Elegir producto:** búsqueda y filtros por marca, procesador, precio, memoria, almacenamiento, video y pantalla (`lib/models/filtros.dart`).
- **PDF:** hoja carta con el combo de fotos, los regalos, una hoja de garantías, licencias y servicio técnico (`lib/models/respaldo.dart`) y, si se quiere, el catálogo de programas con sus logos (`lib/models/programas_info.dart`).
- **Guardar PDF:** lo deja en Descargas/NovaTech y abre el chat de la tienda con la copia adjunta. **Enviar al cliente:** abre su chat con el mensaje escrito y, al volver, con el PDF adjunto (`lib/views/widgets/envio_pasos.dart`). Son dos envíos porque WhatsApp descarta el texto que acompaña a un documento.
- **Cotizado por y Tienda:** se escriben en «Datos del cliente», salen en el PDF y en el mensaje, y quedan puestos para la siguiente.
- **iPhone, iPad y Mac (preparada, sin publicar):** versión web en `/cotizador/` de la tienda; en Safari, Compartir → «Agregar a inicio». Se compila con `sh tool/web.sh`, que la deja en `app/public/cotizador`. Cuidado con los números: en el navegador `1 << 40` da 0. El último toque, «enviar», lo da siempre el vendedor: WhatsApp no permite otra cosa sin su servicio de pago. La parte de Android está en `MainActivity.kt`.
- **Regalos:** se eligen en «Datos del cliente» al cotizar laptops. Viajan como extras de precio 0 con `origenId` que empieza con `regalo-`, así que el panel no necesitó cambios.
- **Guardadas:** buscar, cambiar de estado, volver a abrir o usar como base para otra.
- **Página web:** el vendedor entra una vez con su usuario (Ajustes). Sus cotizaciones se guardan también en el panel y los precios de PC bajan solos. Sin internet sigue funcionando y envía lo pendiente después.
- **Precios:** equipos base, componentes y programas se editan en el panel («Precios de PC»). Solo si nadie entró todavía se editan en el celular.
- **Tablet:** en pantallas de 840 × 520 o más, el menú va a la izquierda, el combo y el total quedan fijos a un lado y las listas usan dos o más columnas (`lib/views/widgets/ancho.dart`). En el celular no cambia.
- **Copia de seguridad:** un archivo JSON con todo, que se puede traer a otro celular.

## Cómo está organizada (Modelo, Vista, Controlador)

| Carpeta | Qué hay |
|---|---|
| `lib/models/` | **Modelo.** Tablas del ORM (`tablas.dart`), consultas (`base_datos.dart`), la cotización que se arma (`borrador.dart`) y los datos con los que empieza la app (`datos_iniciales.dart`) |
| `lib/controllers/` | **Controlador.** Reglas de cotizar, guardar, precios y ajustes. No dibujan nada |
| `lib/views/` | **Vista.** Pantallas y piezas visuales. No tocan la base directamente |
| `lib/services/` | Conexión con la tienda, PDF y formatos |
| `test/` | Pruebas de cálculos, base de datos y recorrido completo de las pantallas |

`base_datos.g.dart` lo genera el ORM: no se edita a mano.

**Forma de trabajo:** incremental, por entregas cortas. Cada entrega deja una app instalable: se prueba, el vendedor opina y se ajusta la siguiente.

## Base de datos y otros sistemas

Se usa el ORM [Drift](https://drift.simonbinder.eu) sobre SQLite. Está pensada para poder llevar los datos a otro sistema:

- ids de texto únicos (no números que se repiten entre celulares), dinero en bolivianos enteros y fechas ISO-8601, igual que la tienda;
- las opciones se guardan por su nombre (`cpu`, `enviada`…);
- la copia JSON usa los mismos nombres de tablas y columnas, así que otro programa puede leerla.

Tablas: `componentes`, `equipos`, `equipo_partes`, `laptops`, `programas`, `cotizaciones`, `cotizacion_items`, `ajustes`.

Si cambias una tabla: sube `schemaVersion`, agrega la migración y ejecuta `dart run build_runner build`.

## Sincronización con la tienda

`POST /api/app/sync` envía las cotizaciones con `pendiente = 1` y recibe lo que cambió desde el último `cursor`, la lista de precios si tiene otra versión y la versión más nueva de la app.

- **Números:** la tienda aparta 10 por equipo para cotizar sin internet sin repetir. Por eso puede haber saltos en la numeración.
- **Dos cambios a la misma cotización:** gana el más nuevo.
- **Borrar:** se borran los datos y queda una marca hasta avisar a la tienda.
- **Acceso:** la sesión dura 180 días, y se corta al instante si el administrador quita el acceso o cambia la contraseña.

Para probar contra un servidor local: `--dart-define=TIENDA=http://localhost:3334`. La prueba de `test/vinculo_test.dart` con dos equipos necesita además la variable `CLAVE_PRUEBA` y los usuarios `prueba.ana` (VENDEDOR) y `prueba.jefe` (ADMIN) en una **copia** de la base.

## Cómo se calcula el precio

`total = (precio del equipo base + suma de cambios y agregados) × cantidad − descuento`

- Las partes del equipo base suman 0 («Incluido»).
- Al cambiar una, se suma la diferencia entre ambas. Si alguna no tiene precio, la app pregunta cuánto cambia.
- Al quitar una, se pregunta cuánto se descuenta.

## Compilar

Se necesita Flutter 3.50, Java 21 y el Android SDK.

```powershell
flutter pub get
dart run build_runner build
flutter test
flutter build apk --release --target-platform android-arm,android-arm64
```

El APK queda en `build/app/outputs/flutter-apk/app-release.apk` y sirve para todos los celulares. Se sube en el panel, en «App y vendedores».

Antes de cada versión nueva, sube `version` en `pubspec.yaml` (también el número después del `+`, siempre mayor que el anterior) y `lib/version.dart`.

### Firma

La app se firma con `android/cotizador.jks` y `android/key.properties`. **No se suben a GitHub.** Guarda una copia de ambos: sin ellos, una actualización no se puede instalar encima y habría que desinstalar la app, lo que borra las cotizaciones del celular.
