import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/catalogo_controlador.dart';
import '../controllers/cotizador_controlador.dart';
import '../models/base_datos.dart';
import '../models/borrador.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import 'finalizar_vista.dart';
import 'selectores.dart';
import 'widgets/ancho.dart';
import 'widgets/combo_pc.dart';
import 'widgets/foto_parte.dart';
import 'widgets/marca.dart';

/// Pantalla principal: todo lo que se elige se va agregando aquí
class CotizarVista extends StatelessWidget {
  const CotizarVista({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.watch<CotizadorControlador>();
    final b = c.b;
    final tam = MediaQuery.sizeOf(context);
    final fijo = b.esPc && tam.height > 700;
    final ancha = pantallaAncha(context);
    final lista = b.esPc ? _pc(context, b) : _laptops(context, b);
    return Scaffold(
      appBar: AppBar(
        title: Text(b.numero == null ? 'Nueva cotización' : b.codigo),
        actions: [
          if (!b.vacio) TextButton.icon(
            style: TextButton.styleFrom(foregroundColor: Colors.white),
            onPressed: () => _empezar(context, b.tipo), icon: const Icon(Icons.add), label: const Text('Nueva')),
          const SizedBox(width: 6),
        ],
      ),
      body: ancha ? LayoutBuilder(builder: (_, c) => Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(width: (c.maxWidth * .4).clamp(340, 560), child: _PanelArmado(b: b, alCambiarTipo: (t) => _empezar(context, t))),
        Expanded(child: ListView(padding: const EdgeInsets.all(20), children: lista)),
      ])) : CustomScrollView(slivers: [
        SliverPersistentHeader(pinned: fijo, delegate: _Encabezado(b: b, ancho: tam.width, fijo: fijo, alCambiarTipo: (t) => _empezar(context, t))),
        SliverPadding(padding: const EdgeInsets.fromLTRB(14, 14, 14, 20), sliver: SliverList.list(children: lista)),
      ]),
      bottomNavigationBar: ancha ? null : _BarraTotal(b: b),
    );
  }

  Future<void> _empezar(BuildContext context, TipoCotizacion tipo) async {
    final c = context.read<CotizadorControlador>();
    if (c.sinGuardar && !await confirmar(context, titulo: '¿Empezar de nuevo?', texto: 'La cotización actual no está guardada y se perderá.', si: 'Empezar')) return;
    c.nueva(tipo);
  }

  List<Widget> _pc(BuildContext context, Borrador b) {
    final cat = context.watch<CatalogoControlador>();
    final avisos = Borrador.revisar(
      cat.componente(b.parte(TipoParte.cpu)?.origenId), cat.componente(b.parte(TipoParte.placa)?.origenId), cat.componente(b.parte(TipoParte.ram)?.origenId));
    return [
      _EquipoBase(b: b),
      for (final a in avisos) _Aviso(a),
      const SizedBox(height: 10),
      _partes(b),
      const SizedBox(height: 14),
      ..._extras(context, b),
    ];
  }

  /// En la tablet acostada las partes van en dos columnas, para verlas todas sin deslizar
  Widget _partes(Borrador b) => LayoutBuilder(builder: (context, c) {
    Widget grupo(Iterable<TipoParte> ts) => _Grupo(children: [for (final t in ts) FilaParte(tipo: t, item: b.parte(t), conBase: b.precioBase > 0)]);
    const p = TipoParte.partesPc;
    if (c.maxWidth < MediaQuery.textScalerOf(context).scale(760)) return grupo(p);
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Expanded(child: grupo(p.take(6))), const SizedBox(width: 14), Expanded(child: grupo(p.skip(6))),
    ]);
  });

  List<Widget> _laptops(BuildContext context, Borrador b) {
    final laptops = b.items.where((i) => i.tipo == TipoParte.laptop).toList();
    return [
      if (laptops.isEmpty) Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Text('Elige laptops, tablets o cualquier producto publicado en la tienda. Los precios se actualizan solos desde la página web.', style: TextStyle(fontSize: 15, height: 1.45, color: Marca.suave)),
      ),
      for (final i in laptops) _TarjetaLaptop(i),
      FilledButton.icon(
        style: FilledButton.styleFrom(backgroundColor: laptops.isEmpty ? Marca.navy : Colors.white, foregroundColor: laptops.isEmpty ? Colors.white : Marca.navy, side: const BorderSide(color: Marca.navy)),
        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ElegirProducto())),
        icon: const Icon(Icons.add), label: Text(laptops.isEmpty ? 'Agregar producto' : 'Agregar otro producto'),
      ),
      const SizedBox(height: 18),
      ..._extras(context, b),
    ];
  }

  List<Widget> _extras(BuildContext context, Borrador b) => [
    _Grupo(children: [
      for (final i in b.items.where((i) => i.tipo == TipoParte.extra && !i.esRegalo)) Padding(
        padding: const EdgeInsets.fromLTRB(14, 6, 4, 6),
        child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(i.nombre, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
            Text(bs(i.subtotal), style: TextStyle(fontSize: 14, color: Marca.suave)),
          ])),
          Contador(valor: i.cantidad, alCambiar: (n) => context.read<CotizadorControlador>().cambiarCantidad(i, n)),
        ]),
      ),
      ListTile(
        minTileHeight: 58, leading: const Icon(Icons.add_box_outlined, color: Marca.teal),
        title: const Text('Agregar un extra', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
        subtitle: Text('Mochila, impresora, instalación…', style: TextStyle(color: Marca.suave, fontSize: 13)),
        onTap: () => elegirParte(context, TipoParte.extra),
      ),
    ]),
  ];
}

/// Parte azul de arriba. Al bajar por la lista el dibujo se achica pero sigue a la vista,
/// para ver cómo se arma la PC mientras se agregan partes.
class _Encabezado extends SliverPersistentHeaderDelegate {
  _Encabezado({required this.b, required this.ancho, required this.fijo, required this.alCambiarTipo});
  final Borrador b;
  final double ancho;
  final bool fijo;
  final ValueChanged<TipoCotizacion> alCambiarTipo;
  static const _botones = 52.0, _chico = 88.0;

  double get _dibujo => (ancho - 28).clamp(0, 440) / ComboPc.acostado.aspectRatio;
  @override
  double get maxExtent => b.esPc ? 2 + _botones + 14 + _dibujo + 16 : 2 + _botones + 16;
  @override
  double get minExtent => fijo ? _chico + 20 : maxExtent;

  @override
  Widget build(BuildContext context, double baja, bool _) {
    final p = maxExtent == minExtent ? 0.0 : (baja / (maxExtent - minExtent)).clamp(0.0, 1.0);
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Marca.navy, borderRadius: BorderRadius.vertical(bottom: Radius.circular(26 - 8 * p))),
      child: Stack(children: [
        if (p < 1) Positioned(top: fijo ? 2 - baja : 2, left: 16, right: 16, height: _botones, child: Opacity(opacity: 1 - p, child: _Tipos(actual: b.tipo, alCambiar: alCambiarTipo))),
        if (b.esPc) Positioned(
          left: 14, right: 14, bottom: 16 - 6 * p, height: _dibujo + (_chico - _dibujo) * p,
          child: Center(child: ComboPc(partes: partesDelCombo(b), alTocar: (t) => elegirParte(context, t))),
        ),
      ]),
    );
  }

  @override
  bool shouldRebuild(_Encabezado v) => true;
}

/// Botones «PC de escritorio» y «Laptops y más»
class _Tipos extends StatelessWidget {
  const _Tipos({required this.actual, required this.alCambiar});
  final TipoCotizacion actual;
  final ValueChanged<TipoCotizacion> alCambiar;

  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(color: Colors.white.withValues(alpha: .12), borderRadius: BorderRadius.circular(16)),
    child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final t in TipoCotizacion.values) Expanded(child: Semantics(
        selected: actual == t, button: true,
        child: Material(
          color: actual == t ? Marca.cian : Colors.transparent, borderRadius: BorderRadius.circular(16),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: actual == t ? null : () => alCambiar(t),
            child: Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Center(child: FittedBox(fit: BoxFit.scaleDown, child: Text(t.nombre, style: TextStyle(
              fontWeight: FontWeight.w700, fontSize: 15, color: actual == t ? Marca.navy : Colors.white))))),
          ),
        ),
      )),
    ]),
  );
}

/// Lado izquierdo en la tablet: el equipo que se va armando y el total, siempre a la vista
class _PanelArmado extends StatelessWidget {
  const _PanelArmado({required this.b, required this.alCambiarTipo});
  final Borrador b;
  final ValueChanged<TipoCotizacion> alCambiarTipo;

  @override
  Widget build(BuildContext context) => Container(
    color: Marca.navy, padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(height: 52, child: _Tipos(actual: b.tipo, alCambiar: alCambiarTipo)),
      const SizedBox(height: 16),
      Expanded(child: LayoutBuilder(builder: (context, c) => Center(child: b.esPc
        ? ComboPc(partes: partesDelCombo(b), vertical: c.maxHeight > c.maxWidth * .95, alTocar: (t) => elegirParte(context, t))
        : _LaptopElegida(b: b)))),
      const SizedBox(height: 10),
      _BarraTotal(b: b, padding: const EdgeInsets.symmetric(vertical: 8)),
    ]),
  );
}

/// Foto grande del último producto agregado
class _LaptopElegida extends StatelessWidget {
  const _LaptopElegida({required this.b});
  final Borrador b;

  @override
  Widget build(BuildContext context) {
    final elegidas = b.items.where((i) => i.tipo == TipoParte.laptop);
    final i = elegidas.lastOrNull;
    final unidades = elegidas.fold(0, (s, i) => s + i.cantidad);
    final l = context.watch<CatalogoControlador>().laptops.where((l) => l.id == i?.origenId).firstOrNull;
    return LayoutBuilder(builder: (_, c) => FittedBox(fit: BoxFit.scaleDown, child: SizedBox(width: c.maxWidth, child: Column(mainAxisSize: MainAxisSize.min, children: [
      if (i == null) const Icon(Icons.laptop_mac_outlined, size: 150, color: Marca.teal) else FotoProducto(l, tam: c.maxWidth.clamp(200, 420)),
      const SizedBox(height: 16),
      Text(i?.nombre ?? 'Elige un producto', textAlign: TextAlign.center, style: titulo(26, color: Colors.white)),
      if (unidades > 1) Padding(padding: const EdgeInsets.only(top: 6), child: Text('$unidades productos en esta cotización', style: const TextStyle(color: Marca.cielo, fontSize: 15))),
    ]))));
  }
}

/// Tarjeta blanca con renglones
class _Grupo extends StatelessWidget {
  const _Grupo({required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white, clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: Marca.linea)),
    child: Column(children: [
      for (final (n, w) in children.indexed) ...[if (n > 0) const Divider(), w],
    ]),
  );
}

class _EquipoBase extends StatelessWidget {
  const _EquipoBase({required this.b});
  final Borrador b;

  @override
  Widget build(BuildContext context) {
    final hay = b.precioBase > 0;
    return Material(
      color: hay ? Colors.white : Marca.cielo, clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: hay ? Marca.teal : Marca.cielo, width: hay ? 1.5 : 1)),
      child: InkWell(
        onTap: () => elegirEquipo(context),
        child: Padding(padding: const EdgeInsets.fromLTRB(16, 13, 14, 13), child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(hay ? b.equipoNombre : 'Empezar con un equipo base', style: titulo(21)),
            const SizedBox(height: 3),
            Text(hay ? 'Equipo base: ${bs(b.precioBase)}' : 'Ya viene armado y con precio; cambia lo que quieras.', style: const TextStyle(fontSize: 14)),
          ])),
          const SizedBox(width: 10),
          hay ? const Text('Cambiar', style: TextStyle(fontWeight: FontWeight.w700)) : const Icon(Icons.arrow_forward),
        ])),
      ),
    );
  }
}

class _Aviso extends StatelessWidget {
  const _Aviso(this.texto);
  final String texto;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      margin: const EdgeInsets.only(top: 10), padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Marca.navy, borderRadius: BorderRadius.circular(16)),
      child: Row(children: [
        const Icon(Icons.warning_amber_rounded, color: Marca.cian),
        const SizedBox(width: 12),
        Expanded(child: Text(texto, style: const TextStyle(color: Colors.white, height: 1.35, fontSize: 14.5))),
      ]),
    ),
  );
}

class FilaParte extends StatelessWidget {
  const FilaParte({super.key, required this.tipo, required this.item, required this.conBase});
  final TipoParte tipo;
  final ItemCotizado? item;
  final bool conBase;

  @override
  Widget build(BuildContext context) {
    final i = item;
    final puesto = i != null && !i.quitado;
    final monto = i == null ? 'Agregar' : i.incluido ? 'Incluido' : i.incluidoId != null ? cambio(i.precio) : bs(i.precio);
    return InkWell(
      onTap: () => elegirParte(context, tipo),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 300),
        color: puesto ? Marca.cielo.withValues(alpha: .2) : Colors.white,
        constraints: const BoxConstraints(minHeight: 62),
        padding: const EdgeInsets.fromLTRB(14, 9, 14, 9),
        child: Row(children: [
          CuadroParte(tam: 56, puesto ? FotoParte(tipo: tipo, nombre: i.nombre, detalle: i.detalle, origenId: i.origenId)
            : Icon(tipo.icono, color: Marca.navy.withValues(alpha: .45))),
          const SizedBox(width: 13),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(tipo.nombre, style: TextStyle(fontSize: 13, color: Marca.suave)),
            if (i != null) Text(i.nombre, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5)),
            if (i != null && i.detalle.isNotEmpty) Text(i.detalle, style: TextStyle(fontSize: 13, color: Marca.suave)),
          ])),
          const SizedBox(width: 10),
          Text(monto, style: TextStyle(
            fontWeight: i != null && i.incluido ? FontWeight.w400 : FontWeight.w700, fontSize: 14.5,
            color: i != null && i.incluido ? Marca.suave : Marca.navy)),
        ]),
      ),
    );
  }
}

class _TarjetaLaptop extends StatelessWidget {
  const _TarjetaLaptop(this.i);
  final ItemCotizado i;

  @override
  Widget build(BuildContext context) {
    final Laptop? l = context.watch<CatalogoControlador>().laptops.where((l) => l.id == i.origenId).firstOrNull;
    return Container(
      margin: const EdgeInsets.only(bottom: 12), padding: const EdgeInsets.fromLTRB(12, 12, 6, 4),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: Marca.linea)),
      child: Column(children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          FotoProducto(l, tam: 92),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(i.nombre, style: titulo(20)),
            const SizedBox(height: 4),
            Text(i.detalle, style: TextStyle(fontSize: 13, height: 1.35, color: Marca.suave)),
          ])),
        ]),
        Row(children: [
          Expanded(child: Text(bs(i.subtotal), style: titulo(23))),
          Contador(valor: i.cantidad, alCambiar: (n) => context.read<CotizadorControlador>().cambiarCantidad(i, n)),
        ]),
        if (l != null && l.precio != i.precio) Align(alignment: Alignment.centerLeft, child: TextButton(
          onPressed: () => context.read<CotizadorControlador>().cambiarPrecio(i, l.precio),
          child: Text('Hoy cuesta ${bs(l.precio)}. Actualizar'),
        )),
      ]),
    );
  }
}

class _BarraTotal extends StatelessWidget {
  const _BarraTotal({required this.b, this.padding = const EdgeInsets.fromLTRB(18, 10, 14, 10)});
  final Borrador b;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => Container(
    color: Marca.navy, padding: padding,
    child: Row(children: [
      Expanded(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(b.esPc && b.cantidad > 1 ? 'Total por ${b.cantidad} equipos' : 'Total', style: const TextStyle(color: Marca.cielo, fontSize: 13)),
        FittedBox(fit: BoxFit.scaleDown, child: TweenAnimationBuilder<double>(
          tween: Tween(end: b.total.toDouble()), duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 350),
          builder: (_, v, _) => Text(bs(v.round()), style: titulo(30, color: Colors.white)),
        )),
      ])),
      const SizedBox(width: 12),
      FilledButton(
        style: FilledButton.styleFrom(backgroundColor: Marca.cian, foregroundColor: Marca.navy, disabledBackgroundColor: Colors.white24, disabledForegroundColor: Colors.white70),
        onPressed: b.vacio ? null : () => Navigator.push(context, MaterialPageRoute(builder: (_) => const FinalizarVista())),
        child: const Text('Continuar'),
      ),
    ]),
  );
}
