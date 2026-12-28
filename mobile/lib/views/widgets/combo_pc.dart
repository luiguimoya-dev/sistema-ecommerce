import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';

import '../../models/borrador.dart';
import '../../models/tipos.dart';
import 'foto_parte.dart';
import 'marca.dart';

/// Lo que se ve en el combo por cada parte elegida
Map<TipoParte, ItemCotizado> partesDelCombo(Borrador b) {
  final gabinete = b.parte(TipoParte.gabinete);
  return {
    // Los combos traen teclado y mouse
    if (gabinete != null && !gabinete.quitado && gabinete.detalle.toLowerCase().contains('teclado'))
      TipoParte.teclado: const ItemCotizado(tipo: TipoParte.teclado, nombre: 'Teclado y mouse', precio: 0),
    for (final i in b.items) if (!i.quitado && TipoParte.partesPc.contains(i.tipo)) i.tipo: i,
  };
}

/// La PC como un combo de fotos: cada parte elegida aparece en su lugar.
/// Los lugares vacíos muestran qué falta, y al tocar cualquiera se elige o se cambia.
class ComboPc extends StatelessWidget {
  const ComboPc({super.key, required this.partes, this.alTocar, this.vertical = false});
  final Map<TipoParte, ItemCotizado> partes;
  final ValueChanged<TipoParte>? alTocar;
  final bool vertical;

  static const acostado = Size(640, 400), parado = Size(500, 660);

  // De atrás hacia adelante
  static const _acostado = {
    TipoParte.gabinete: Rect.fromLTWH(452, 10, 178, 262),
    TipoParte.monitor: Rect.fromLTWH(12, 12, 222, 190),
    TipoParte.placa: Rect.fromLTWH(244, 10, 118, 150),
    TipoParte.cpu: Rect.fromLTWH(344, 104, 142, 156),
    TipoParte.sistema: Rect.fromLTWH(378, 18, 62, 62),
    TipoParte.fuente: Rect.fromLTWH(244, 174, 92, 76),
    TipoParte.teclado: Rect.fromLTWH(12, 214, 218, 78),
    TipoParte.parlantes: Rect.fromLTWH(14, 302, 104, 84),
    TipoParte.ram: Rect.fromLTWH(134, 318, 186, 58),
    TipoParte.disco: Rect.fromLTWH(336, 284, 108, 102),
    TipoParte.video: Rect.fromLTWH(460, 290, 168, 90),
  };
  static const _parado = {
    TipoParte.gabinete: Rect.fromLTWH(262, 12, 222, 312),
    TipoParte.cpu: Rect.fromLTWH(94, 100, 196, 206),
    TipoParte.sistema: Rect.fromLTWH(18, 18, 74, 74),
    TipoParte.fuente: Rect.fromLTWH(382, 334, 102, 84),
    TipoParte.placa: Rect.fromLTWH(16, 270, 148, 186),
    TipoParte.video: Rect.fromLTWH(178, 330, 192, 92),
    TipoParte.ram: Rect.fromLTWH(178, 434, 196, 56),
    TipoParte.disco: Rect.fromLTWH(384, 428, 100, 92),
    TipoParte.monitor: Rect.fromLTWH(14, 468, 206, 180),
    TipoParte.parlantes: Rect.fromLTWH(238, 500, 100, 78),
    TipoParte.teclado: Rect.fromLTWH(236, 584, 250, 66),
  };

  @override
  Widget build(BuildContext context) {
    final tam = vertical ? parado : acostado;
    final quieto = MediaQuery.disableAnimationsOf(context);
    return AspectRatio(aspectRatio: tam.aspectRatio, child: FittedBox(child: Container(
      width: tam.width, height: tam.height, clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(26)),
      child: Stack(children: [
        Positioned.fill(child: CustomPaint(painter: _Fondo(vertical))),
        for (final MapEntry(key: t, value: zona) in (vertical ? _parado : _acostado).entries)
          Positioned.fromRect(rect: zona, child: Semantics(
            button: alTocar != null, excludeSemantics: true, onTap: alTocar == null ? null : () => alTocar!(t),
            label: partes[t] == null ? 'Agregar ${t.nombre.toLowerCase()}' : '${t.nombre}: ${partes[t]!.nombre}',
            child: GestureDetector(
              behavior: HitTestBehavior.opaque, onTap: alTocar == null ? null : () => alTocar!(t),
              child: AnimatedSwitcher(
                duration: quieto ? Duration.zero : const Duration(milliseconds: 420),
                switchInCurve: Curves.easeOutBack, switchOutCurve: Curves.easeIn,
                transitionBuilder: (w, a) => ScaleTransition(
                  scale: Tween(begin: .7, end: 1.0).animate(a),
                  child: FadeTransition(opacity: a.drive(Animatable.fromCallback((v) => v.clamp(0.0, 1.0))), child: w)),
                child: partes[t] == null
                  ? (alTocar == null ? const SizedBox.expand() : _Vacio(t, key: ValueKey('$t-')))
                  : SizedBox.expand(key: ValueKey('$t${partes[t]!.nombre}'), child: FotoParte(
                      tipo: t, nombre: partes[t]!.nombre, detalle: partes[t]!.detalle, origenId: partes[t]!.origenId)),
              ),
            ),
          )),
      ]),
    )));
  }
}

/// Lugar donde todavía no se eligió nada
class _Vacio extends StatelessWidget {
  const _Vacio(this.tipo, {super.key});
  final TipoParte tipo;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.all(5), padding: const EdgeInsets.all(8), alignment: Alignment.center,
    decoration: BoxDecoration(color: Marca.papel.withValues(alpha: .86), borderRadius: BorderRadius.circular(16), border: Border.all(color: Marca.teal.withValues(alpha: .45), width: 2)),
    child: FittedBox(child: Icon(tipo.icono, size: 40, color: Marca.teal)),
  );
}

/// Curvas de la marca detrás de las fotos
class _Fondo extends CustomPainter {
  const _Fondo(this.vertical);
  final bool vertical;

  @override
  void paint(Canvas canvas, Size s) {
    canvas.drawRect(Offset.zero & s, Paint()..color = Marca.papel);
    canvas.drawCircle(Offset(s.width * .86, s.height * (vertical ? .22 : .3)), s.width * .44, Paint()..color = Marca.cielo.withValues(alpha: .6));
    canvas.drawCircle(Offset(s.width * .12, s.height * 1.08), s.width * .34, Paint()..color = Marca.cian.withValues(alpha: .28));
  }

  @override
  bool shouldRepaint(_Fondo v) => v.vertical != vertical;
}

/// El mismo combo como imagen, para el PDF. [propias] son las fotos subidas en el panel.
Future<Uint8List> imagenCombo(Map<TipoParte, ItemCotizado> partes, {Map<TipoParte, Uint8List> propias = const {}}) async {
  const ancho = 770.0, alto = 450.0, escala = 2.0;
  final rec = ui.PictureRecorder();
  final canvas = Canvas(rec)..scale(escala);
  // Fondo claro con borde curvo: las piezas son oscuras y no se verían sobre el azul
  final claro = Path()..moveTo(96, 0)..quadraticBezierTo(-60, alto / 2, 96, alto)..lineTo(ancho, alto)..lineTo(ancho, 0)..close();
  canvas
    ..clipPath(claro)
    ..drawRect(const Rect.fromLTWH(0, 0, ancho, alto), Paint()..color = Marca.papel)
    ..drawCircle(const Offset(640, 130), 270, Paint()..color = Marca.cielo.withValues(alpha: .6))
    ..drawCircle(const Offset(150, 480), 190, Paint()..color = Marca.cian.withValues(alpha: .28))
    ..translate(108, 25);
  // Sin monitor u otra parte grande, lo demás se agranda para llenar el espacio
  final zonas = [for (final MapEntry(key: t, value: z) in ComboPc._acostado.entries) if (partes.containsKey(t)) z];
  if (zonas.isNotEmpty) {
    final uso = zonas.reduce((a, b) => a.expandToInclude(b)), f = math.min(1.3, math.min(640 / uso.width, 400 / uso.height));
    canvas..translate(320, 200)..scale(f)..translate(-uso.center.dx, -uso.center.dy);
  }
  for (final MapEntry(key: t, value: normal) in ComboPc._acostado.entries) {
    // El teclado toma el lugar del monitor cuando no va
    final zona = t == TipoParte.teclado && !partes.containsKey(TipoParte.monitor) ? const Rect.fromLTWH(4, 90, 236, 150) : normal;
    final p = partes[t];
    if (p == null) continue;
    final incluida = fotoIncluida(t, p.nombre, p.detalle);
    final bytes = propias[t] ?? (incluida == null ? null : (await rootBundle.load(incluida)).buffer.asUint8List());
    if (bytes == null) continue;
    final img = (await (await ui.instantiateImageCodec(bytes)).getNextFrame()).image;
    paintImage(canvas: canvas, rect: zona, image: img, fit: BoxFit.contain, filterQuality: FilterQuality.high);
  }
  final img = await rec.endRecording().toImage((ancho * escala).round(), (alto * escala).round());
  return (await img.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List();
}
