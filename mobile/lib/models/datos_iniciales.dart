import 'package:drift/drift.dart';

import 'base_datos.dart';
import 'tipos.dart';

/// Datos con los que empieza la app la primera vez: los 8 equipos del catálogo de escritorio
/// de la tienda con su precio total. Las partes sueltas no tienen precio hasta que se lo pongan.
class _C {
  const _C(this.id, this.tipo, this.nombre, {this.detalle = '', this.zocalo, this.ram});
  final String id, nombre, detalle;
  final TipoParte tipo;
  final String? zocalo, ram;
}

const _componentes = [
  _C('cpu-athlon', TipoParte.cpu, 'AMD Athlon', zocalo: 'AM4'),
  _C('cpu-ryzen3', TipoParte.cpu, 'AMD Ryzen 3', zocalo: 'AM4'),
  _C('cpu-5600gt', TipoParte.cpu, 'AMD Ryzen 5 5600GT', zocalo: 'AM4'),
  _C('cpu-5700g', TipoParte.cpu, 'AMD Ryzen 7 5700G', zocalo: 'AM4'),
  _C('cpu-8500g', TipoParte.cpu, 'AMD Ryzen 5 8500G', zocalo: 'AM5'),
  _C('cpu-8700g', TipoParte.cpu, 'AMD Ryzen 7 8700G', zocalo: 'AM5'),
  _C('cpu-i5-12', TipoParte.cpu, 'Intel Core i5 12va gen.', zocalo: 'LGA1700'),
  _C('cpu-i7-9', TipoParte.cpu, 'Intel Core i7 9na gen.', zocalo: 'LGA1151'),
  _C('placa-a520m', TipoParte.placa, 'A520M-HDV', detalle: 'Chip AMD', zocalo: 'AM4', ram: 'DDR4'),
  _C('placa-a620m', TipoParte.placa, 'ASUS PRIME A620M-K', detalle: 'Chip AMD', zocalo: 'AM5', ram: 'DDR5'),
  _C('placa-h610m', TipoParte.placa, 'H610M-HDV', detalle: 'Chip Intel', zocalo: 'LGA1700', ram: 'DDR4'),
  _C('placa-h310', TipoParte.placa, 'H310 PRO-VH', detalle: 'Chip Intel', zocalo: 'LGA1151', ram: 'DDR4'),
  _C('ram-8-d4', TipoParte.ram, '8 GB DDR4', detalle: '3200 MHz', ram: 'DDR4'),
  _C('ram-16-d4', TipoParte.ram, '16 GB DDR4', detalle: '3200 MHz', ram: 'DDR4'),
  _C('ram-8-d5', TipoParte.ram, '8 GB DDR5', detalle: '5600 MHz', ram: 'DDR5'),
  _C('ram-16-d5', TipoParte.ram, '16 GB DDR5', detalle: '5600 MHz', ram: 'DDR5'),
  _C('ssd-256', TipoParte.disco, '256 GB SSD SATA'),
  _C('ssd-512', TipoParte.disco, '512 GB SSD NVMe'),
  _C('ssd-1tb', TipoParte.disco, '1 TB SSD NVMe'),
  _C('video-radeon', TipoParte.video, 'AMD Radeon integrada', detalle: '4 GB compartidos'),
  _C('video-gt710', TipoParte.video, 'NVIDIA GT 710', detalle: '2 GB dedicados'),
  _C('gab-combo', TipoParte.gabinete, 'Combo RGB', detalle: 'Incluye teclado y mouse'),
  _C('mon-20', TipoParte.monitor, '20 pulgadas LED'),
  _C('mon-22', TipoParte.monitor, '22 pulgadas LED'),
  _C('tec-usb', TipoParte.teclado, 'Teclado y mouse USB'),
  _C('par-usb', TipoParte.parlantes, 'Parlantes de escritorio'),
  _C('win', TipoParte.sistema, 'Windows 10 u 11', detalle: '64 bits'),
];

const _comunes = ['ssd-256', 'gab-combo', 'win'];
const _equipos = [
  ('AMD Athlon', 5300, ['cpu-athlon', 'placa-a520m', 'ram-8-d4', 'video-radeon', 'mon-20']),
  ('AMD Ryzen 3', 5600, ['cpu-ryzen3', 'placa-a520m', 'ram-8-d4', 'video-radeon', 'mon-20']),
  ('AMD Ryzen 5 5600GT', 6800, ['cpu-5600gt', 'placa-a520m', 'ram-8-d4', 'video-radeon', 'mon-20']),
  ('AMD Ryzen 7 5700G', 7100, ['cpu-5700g', 'placa-a520m', 'ram-8-d4', 'video-radeon', 'mon-20']),
  ('Intel Core i7 9na gen.', 7200, ['cpu-i7-9', 'placa-h310', 'ram-8-d4', 'video-gt710', 'mon-22']),
  ('Intel Core i5 12va gen.', 7500, ['cpu-i5-12', 'placa-h610m', 'ram-8-d4', 'video-gt710', 'mon-20']),
  ('AMD Ryzen 5 8500G', 7800, ['cpu-8500g', 'placa-a620m', 'ram-8-d5', 'video-radeon', 'mon-20']),
  ('AMD Ryzen 7 8700G', 8800, ['cpu-8700g', 'placa-a620m', 'ram-8-d5', 'video-radeon', 'mon-20']),
];

const categoriasPrograma = ['Oficina', 'Internet', 'Reuniones', 'Diseño y video', 'Música y películas', 'Utilidades'];

const _programas = [
  ('Office', 'Oficina', 'Word para escribir, Excel para cuentas y PowerPoint para presentaciones.'),
  ('Acrobat Reader', 'Oficina', 'Abre, imprime y comenta documentos PDF.'),
  ('Nitro PDF', 'Oficina', 'Crea y edita archivos PDF o los convierte desde otros formatos.'),
  ('Google Chrome', 'Internet', 'Navegador rápido que guarda tus favoritos en tu cuenta de Google.'),
  ('Mozilla Firefox', 'Internet', 'Navegador que cuida tu privacidad y se adapta a tu gusto.'),
  ('Microsoft Edge', 'Internet', 'El navegador que viene con Windows, ligero y seguro.'),
  ('WhatsApp', 'Internet', 'Tus chats y llamadas en la pantalla grande de la computadora.'),
  ('ChatGPT', 'Internet', 'Asistente de inteligencia artificial para preguntas, textos e ideas.'),
  ('TikTok', 'Internet', 'Mira y publica videos cortos.'),
  ('Zoom', 'Reuniones', 'Clases y reuniones por video con muchas personas.'),
  ('Microsoft Teams', 'Reuniones', 'Chat, videollamadas y trabajo en equipo.'),
  ('Canva', 'Diseño y video', 'Diseña afiches, tarjetas y publicaciones con plantillas listas.'),
  ('CapCut', 'Diseño y video', 'Edita videos con música, textos y efectos.'),
  ('YouTube', 'Música y películas', 'Videos, música y clases para aprender de todo.'),
  ('Netflix', 'Música y películas', 'Series y películas con tu suscripción.'),
  ('Spotify', 'Música y películas', 'Millones de canciones y podcasts en línea.'),
  ('VLC', 'Música y películas', 'Reproduce casi cualquier video, audio o DVD.'),
  ('AIMP', 'Música y películas', 'Reproductor ligero para tu música guardada.'),
  ('WinRAR', 'Utilidades', 'Comprime y abre archivos ZIP y RAR.'),
  ('Lightshot', 'Utilidades', 'Captura una parte de la pantalla y márcala al instante.'),
  ('HWiNFO', 'Utilidades', 'Muestra las piezas de tu equipo y su temperatura.'),
  ('Wu10Man', 'Utilidades', 'Controla cuándo se actualiza Windows.'),
];

Future<void> cargarDatosIniciales(BaseDatos db) => db.batch((b) {
  b.insertAll(db.componentes, [
    for (final c in _componentes)
      ComponentesCompanion.insert(
        id: c.id, tipo: c.tipo, nombre: c.nombre, detalle: Value(c.detalle), zocalo: Value(c.zocalo), tipoRam: Value(c.ram),
      ),
  ]);
  for (final (i, (nombre, precio, partes)) in _equipos.indexed) {
    final id = 'equipo-${i + 1}';
    b.insert(db.equipos, EquiposCompanion.insert(id: id, nombre: nombre, precio: precio, orden: Value(i)));
    b.insertAll(db.equipoPartes, [
      for (final p in [...partes, ..._comunes]) EquipoPartesCompanion.insert(equipoId: id, componenteId: p),
    ]);
  }
  b.insertAll(db.programas, [
    for (final (i, (n, c, d)) in _programas.indexed)
      ProgramasCompanion.insert(id: 'prog-${i + 1}', nombre: n, categoria: c, descripcion: d, orden: Value(i)),
  ]);
});
