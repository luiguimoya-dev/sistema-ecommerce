import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// Tablet o ventana grande. Un celular acostado no cuenta: le falta altura.
bool pantallaAncha(BuildContext c) {
  final t = MediaQuery.sizeOf(c);
  return t.width >= 840 && t.height >= 520;
}

/// Limita el ancho de formularios y hojas para que no se estiren
class Centrado extends StatelessWidget {
  const Centrado({super.key, required this.child, this.maximo = 680});
  final Widget child;
  final double maximo;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.topCenter, heightFactor: 1,
    child: ConstrainedBox(constraints: BoxConstraints(maxWidth: maximo), child: child),
  );
}

/// Cuántas columnas de tarjetas caben; con letra grande caben menos
int _columnas(BuildContext c, double ancho) => math.max(1, ancho ~/ MediaQuery.textScalerOf(c).scale(400));

/// Lista de tarjetas: una columna en el celular, dos o más en la tablet
class ListaTarjetas extends StatelessWidget {
  const ListaTarjetas({super.key, required this.padding, required this.cantidad, required this.tarjeta, this.cabeza});
  final EdgeInsets padding;
  final int cantidad;
  final Widget Function(int) tarjeta;
  final Widget? cabeza;

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, c) {
    final col = _columnas(context, c.maxWidth);
    final extra = cabeza == null ? 0 : 1;
    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: padding.copyWith(bottom: padding.bottom + MediaQuery.paddingOf(context).bottom),
      itemCount: (cantidad / col).ceil() + extra,
      itemBuilder: (_, n) {
        if (n < extra) return cabeza!;
        final i = (n - extra) * col;
        if (col == 1) return tarjeta(i);
        return IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (var k = 0; k < col; k++) ...[
            if (k > 0) const SizedBox(width: 12),
            Expanded(child: i + k < cantidad ? tarjeta(i + k) : const SizedBox()),
          ],
        ]));
      },
    );
  });
}

/// Pone los grupos uno debajo del otro, o en dos columnas si hay espacio
class DosColumnas extends StatelessWidget {
  const DosColumnas({super.key, required this.izquierda, required this.derecha, this.separacion = 24});
  final List<Widget> izquierda, derecha;
  final double separacion;

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, c) {
    Widget columna(List<Widget> h) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: h);
    if (_columnas(context, c.maxWidth) < 2) return columna([...izquierda, ...derecha]);
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Expanded(child: columna(izquierda)), SizedBox(width: separacion), Expanded(child: columna(derecha)),
    ]);
  });
}
