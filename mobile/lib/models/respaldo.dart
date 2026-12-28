import 'borrador.dart';
import 'tipos.dart';

/// Lo que la tienda ofrece después de la venta. Sale en el PDF, en WhatsApp y en «Datos del cliente».

/// Cubre el sistema operativo y los programas que se entregan en la PC
const garantiaSoftwareMeses = 12;

String plazo(int meses) => meses % 12 != 0 ? '$meses meses' : meses == 12 ? '1 año' : '${meses ~/ 12} años';

class PuntoRespaldo {
  const PuntoRespaldo(this.plazo, this.titulo, this.texto);
  final String plazo, titulo, texto;
}

List<PuntoRespaldo> garantiasDe(Borrador b) => b.garantiaMeses == 0 ? const [] : b.esPc
  ? [
      PuntoRespaldo(plazo(b.garantiaMeses), 'Garantía de hardware', 'Cubre cualquier desperfecto de fábrica en las piezas de tu computadora, por parte del fabricante.'),
      PuntoRespaldo(plazo(garantiaSoftwareMeses), 'Garantía de software', 'Cubre el buen funcionamiento del sistema operativo y de los programas instalados o configurados en tu equipo.'),
    ]
  : [PuntoRespaldo(plazo(b.garantiaMeses), 'Garantía de tu equipo', 'Cubre cualquier desperfecto de fábrica, por parte del fabricante.')];

String fraseGarantia(Borrador b) => b.garantiaMeses == 0 ? 'Sin garantía' : b.esPc
  ? 'Garantía: ${plazo(b.garantiaMeses)} en hardware y ${plazo(garantiaSoftwareMeses)} en software' : 'Garantía: ${plazo(b.garantiaMeses)}';

/// Las licencias van con los equipos que se entregan con Windows
bool conLicencias(Borrador b) => b.items.any((i) => !i.quitado && !i.esRegalo &&
  (i.tipo == TipoParte.sistema || i.tipo == TipoParte.laptop) && '${i.nombre} ${i.detalle}'.toLowerCase().contains('windows'));

const licencias = [
  PuntoRespaldo('Permanente', 'Licencia de Windows', 'Tu Windows queda activado para siempre.'),
  PuntoRespaldo('1 año', 'Licencia de Office', 'Word, Excel y PowerPoint, desde la fecha de compra.'),
];

/// Servicio técnico propio
abstract final class Taller {
  static const nombre = 'Worktech', whatsapp = '59163077755', telefono = '63077755';
  static const web = 'https://worktech-landpage-production.up.railway.app/';
  static const direccion = 'Villa Dolores, Galería Nuevo Megacentro, Local 16, El Alto', horario = 'Lunes a sábado de 8:30 a 20:00';
  static const texto = 'Cuando tu garantía venza o si tu equipo tiene algún problema, nuestros propios técnicos te ayudan.';
  static const servicios = [
    'Diagnóstico y reparación de fallas', 'Limpieza interna y pasta térmica', 'Pantallas, teclados y baterías', 'Más memoria RAM y disco SSD',
    'Formateo e instalación de Windows', 'Eliminación de virus', 'Impresoras: tinta y mantenimiento', 'Atención en tienda o a domicilio',
  ];
}

/// Regalos que se pueden sumar a la venta de una laptop: nombre y dibujo en assets/regalos
const regalos = {
  'mouse': 'Mouse', 'funda': 'Funda', 'mochila': 'Mochila', 'mousepad': 'Mousepad', 'audifonos': 'Audífonos', 'usb': 'Memoria USB',
};
String imagenRegalo(String id) => 'assets/regalos/${regalos.containsKey(id) ? id : 'otro'}.webp';
String dibujoRegalo(ItemCotizado i) => imagenRegalo(i.origenId!.substring(ItemCotizado.marcaRegalo.length));
