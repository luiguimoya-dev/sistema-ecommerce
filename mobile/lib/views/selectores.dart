import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/ajustes_controlador.dart';
import '../controllers/catalogo_controlador.dart';
import '../controllers/cotizador_controlador.dart';
import '../controllers/vinculo_controlador.dart';
import '../models/base_datos.dart';
import '../models/borrador.dart';
import '../models/filtros.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import '../services/tienda.dart';
import 'editores.dart';
import 'widgets/ancho.dart';
import 'widgets/combo_pc.dart';
import 'widgets/foto_parte.dart';
import 'widgets/marca.dart';

/// En el celular sube desde abajo; en la tablet se abre como ventana
Future<void> _hoja(BuildContext context, Widget hijo) => pantallaAncha(context) ? showDialog(
  context: context,
  builder: (c) => Dialog(
    clipBehavior: Clip.antiAlias, insetPadding: const EdgeInsets.all(24),
    child: ConstrainedBox(
      constraints: BoxConstraints(maxWidth: 600, maxHeight: MediaQuery.sizeOf(c).height * .85),
      child: Stack(children: [
        Padding(padding: const EdgeInsets.only(top: 18), child: hijo),
        Positioned(top: 8, right: 8, child: IconButton(tooltip: 'Cerrar', onPressed: () => Navigator.pop(c), icon: const Icon(Icons.close))),
      ]),
    ),
  ),
) : showModalBottomSheet(
  context: context, isScrollControlled: true, useSafeArea: true,
  builder: (_) => ConstrainedBox(constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .82), child: hijo),
);

/// Lista de equipos armados
Future<void> elegirEquipo(BuildContext context) => _hoja(context, Builder(builder: (hoja) {
  final cat = hoja.watch<CatalogoControlador>();
  final c = hoja.read<CotizadorControlador>();
  return ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(16, 0, 16, 20), children: [
    Text('Elige un equipo base', style: titulo(26)),
    const SizedBox(height: 10),
    if (cat.equipos.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 20), child: Text('Todavía no hay equipos. Créalos en «Precios».')),
    for (final e in cat.equipos) Padding(padding: const EdgeInsets.only(bottom: 10), child: Material(
      color: Marca.papel, clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: Marca.linea)),
      child: InkWell(
        onTap: () {
          c.usarEquipo(e, cat.partesDe(e));
          Navigator.pop(hoja);
        },
        child: Padding(padding: const EdgeInsets.all(12), child: Row(children: [
          SizedBox(width: 128, child: ComboPc(partes: partesDelCombo(Borrador()..items.addAll([
            for (final p in cat.partesDe(e)) ItemCotizado(tipo: p.tipo, nombre: p.nombre, detalle: p.detalle, precio: 0, origenId: p.id),
          ])))),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(e.nombre, style: titulo(20)),
            const SizedBox(height: 3),
            Text(cat.partesDe(e).where((p) => const [TipoParte.ram, TipoParte.disco, TipoParte.monitor].contains(p.tipo)).map((p) => p.nombre).join(' · '),
              style: TextStyle(fontSize: 13.5, color: Marca.suave)),
          ])),
          const SizedBox(width: 10),
          Text(bs(e.precio), style: titulo(20)),
        ])),
      ),
    )),
  ]);
}));

/// Lista de componentes para un lugar de la PC (o de extras)
Future<void> elegirParte(BuildContext context, TipoParte tipo) => _hoja(context, _SelectorParte(tipo));

class _SelectorParte extends StatefulWidget {
  const _SelectorParte(this.tipo);
  final TipoParte tipo;
  @override
  State<_SelectorParte> createState() => _SelectorParteState();
}

class _SelectorParteState extends State<_SelectorParte> {
  String _q = '';
  TipoParte get tipo => widget.tipo;

  /// Cuánto suma al total, si se puede saber sin preguntar
  int? _monto(Componente c, ItemCotizado? actual, CatalogoControlador cat) {
    final inc = actual?.incluidoId;
    if (inc == null) return c.precio;
    if (inc == c.id) return 0;
    final ref = cat.componente(inc)?.precio;
    return ref != null && c.precio != null ? c.precio! - ref : null;
  }

  Future<void> _elegir(Componente c, ItemCotizado? actual) async {
    final cat = context.read<CatalogoControlador>();
    final cot = context.read<CotizadorControlador>();
    var monto = _monto(c, actual, cat);
    if (monto == null) {
      final inc = actual?.incluidoId;
      if (inc != null) {
        final antes = cat.componente(inc)?.nombre ?? 'lo que incluye el equipo';
        monto = await pedirDiferencia(context, titulo: c.nombre, texto: 'Reemplaza a $antes, que ya está en el precio del equipo. ¿Cuánto cambia el precio?');
      } else {
        final r = await pedirPrecio(context, titulo: c.nombre, guardar: !context.read<VinculoControlador>().preciosDelPanel);
        monto = r?.$1;
        if (r != null && r.$2) await cat.ponerPrecio(c.id, r.$1);
      }
    }
    if (monto == null || !mounted) return;
    tipo == TipoParte.extra ? cot.agregarExtra(c, monto) : cot.ponerParte(c, monto);
    Navigator.pop(context);
  }

  Future<void> _quitar(ItemCotizado actual) async {
    final cot = context.read<CotizadorControlador>();
    var descuento = 0;
    if (actual.incluidoId != null) {
      final ref = context.read<CatalogoControlador>().componente(actual.incluidoId)?.precio;
      final r = await pedirPrecio(context, titulo: 'Sin ${tipo.nombre.toLowerCase()}', etiqueta: '¿Cuánto le descuentas?', inicial: ref ?? 0, guardar: false);
      if (r == null || !mounted) return;
      descuento = r.$1;
    }
    cot.quitarParte(tipo, descuento: descuento);
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final b = context.watch<CotizadorControlador>().b;
    final actual = tipo == TipoParte.extra ? null : b.parte(tipo);
    final panel = context.watch<VinculoControlador>().preciosDelPanel;
    final todos = cat.deTipo(tipo);
    final q = sinTildes(_q);
    final lista = todos.where((c) => sinTildes('${c.nombre} ${c.detalle}').contains(q)).toList();
    Componente? de(TipoParte t) => cat.componente(b.parte(t)?.origenId);

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(8, 0, 8, 16), children: [
        Padding(padding: const EdgeInsets.fromLTRB(10, 0, 10, 8), child: Text(tipo == TipoParte.extra ? 'Agregar un extra' : tipo.nombre, style: titulo(26))),
        if (todos.length > 6) Padding(padding: const EdgeInsets.fromLTRB(8, 4, 8, 8), child: TextField(
          onChanged: (t) => setState(() => _q = t),
          decoration: const InputDecoration(hintText: 'Buscar', prefixIcon: Icon(Icons.search)),
        )),
        if (lista.isEmpty) Padding(padding: const EdgeInsets.all(10), child: Text(
          todos.isEmpty ? 'Aún no hay nada en esta lista. ${panel ? 'Escribe el que necesitas.' : 'Crea el primero y quedará guardado.'}' : 'No hay resultados para «$_q».', style: TextStyle(color: Marca.suave, fontSize: 15, height: 1.4))),
        for (final c in lista) Builder(builder: (_) {
          final elegido = actual?.origenId == c.id;
          final monto = _monto(c, actual, cat);
          final choque = Borrador.revisar(
            tipo == TipoParte.cpu ? c : de(TipoParte.cpu), tipo == TipoParte.placa ? c : de(TipoParte.placa), tipo == TipoParte.ram ? c : de(TipoParte.ram));
          final avisa = const [TipoParte.cpu, TipoParte.placa, TipoParte.ram].contains(tipo) && choque.isNotEmpty;
          final sub = [if (c.detalle.isNotEmpty) c.detalle, if (avisa) 'No es compatible con lo que elegiste'].join('\n');
          return ListTile(
            minTileHeight: 82, contentPadding: const EdgeInsets.symmetric(horizontal: 10),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            tileColor: elegido ? Marca.cielo.withValues(alpha: .4) : null,
            leading: SizedBox.square(dimension: 68, child: Stack(children: [
              CuadroParte(tam: 68, FotoParte(tipo: tipo, nombre: c.nombre, detalle: c.detalle, origenId: c.id)),
              if (elegido || avisa) Positioned(right: 0, bottom: 0, child: Container(
                padding: const EdgeInsets.all(2), decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                child: Icon(elegido ? Icons.check_circle : Icons.warning_amber_rounded, size: 22, color: Marca.teal))),
            ])),
            title: Text(c.nombre, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5)),
            subtitle: sub.isEmpty ? null : Text(sub, style: TextStyle(color: Marca.suave, fontSize: 13)),
            trailing: Text(
              actual?.incluidoId == c.id ? 'Incluido' : monto == null ? 'Poner precio' : actual?.incluidoId != null ? cambio(monto) : bs(monto),
              style: TextStyle(fontSize: 14.5, fontWeight: monto == null || actual?.incluidoId == c.id ? FontWeight.w400 : FontWeight.w700, color: Marca.navy)),
            onTap: () => elegido ? Navigator.pop(context) : _elegir(c, actual),
          );
        }),
        const Divider(height: 18),
        ListTile(
          leading: const Icon(Icons.add_circle_outline, color: Marca.teal), title: Text(panel ? 'Escribir otro' : 'Crear uno nuevo', style: const TextStyle(fontWeight: FontWeight.w600)),
          subtitle: panel ? Text('Solo para esta cotización', style: TextStyle(color: Marca.suave, fontSize: 13)) : null,
          onTap: () async {
            final n = await editarComponente(context, tipo: tipo, soloEsta: panel);
            if (n != null && mounted) await _elegir(n, actual);
          },
        ),
        if (actual != null && !actual.incluido) ListTile(
          leading: const Icon(Icons.edit_outlined, color: Marca.teal),
          title: const Text('Cambiar el precio solo en esta cotización', style: TextStyle(fontWeight: FontWeight.w600)),
          onTap: () async {
            final cot = context.read<CotizadorControlador>();
            final n = actual.incluidoId != null
                ? await pedirDiferencia(context, titulo: actual.nombre, texto: '¿Cuánto cambia el precio del equipo?', inicial: actual.precio)
                : (await pedirPrecio(context, titulo: actual.nombre, inicial: actual.precio, guardar: false))?.$1;
            if (n == null || !context.mounted) return;
            cot.cambiarPrecio(actual, n);
            Navigator.pop(context);
          },
        ),
        if (actual != null && !actual.quitado) ListTile(
          leading: const Icon(Icons.delete_outline, color: Marca.teal), title: const Text('Quitar de la cotización', style: TextStyle(fontWeight: FontWeight.w600)),
          onTap: () => _quitar(actual),
        ),
      ]),
    );
  }
}

/// Pide un precio. Devuelve el monto y si hay que guardarlo en la lista.
Future<(int, bool)?> pedirPrecio(BuildContext context, {required String titulo, String etiqueta = 'Precio', int? inicial, bool guardar = true}) {
  final t = TextEditingController(text: inicial == null ? '' : miles(inicial));
  var recordar = true;
  return showDialog<(int, bool)>(context: context, builder: (c) => StatefulBuilder(builder: (c, pintar) {
    final n = CampoMonto.leer(t.text);
    return AlertDialog(
      title: Text(titulo),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        CampoMonto(control: t, etiqueta: etiqueta, autofocus: true, alCambiar: (_) => pintar(() {})),
        if (guardar) SwitchListTile(
          contentPadding: const EdgeInsets.only(top: 6), value: recordar, onChanged: (v) => pintar(() => recordar = v),
          title: const Text('Recordar este precio', style: TextStyle(fontSize: 15)),
        ),
      ]),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancelar')),
        FilledButton(onPressed: n == null ? null : () => Navigator.pop(c, (n, guardar && recordar)), child: const Text('Listo')),
      ],
    );
  }));
}

/// Pide cuánto sube o baja el precio de un equipo base
Future<int?> pedirDiferencia(BuildContext context, {required String titulo, required String texto, int inicial = 0}) {
  final t = TextEditingController(text: inicial == 0 ? '' : miles(inicial.abs()));
  var baja = inicial < 0;
  return showDialog<int>(context: context, builder: (c) => StatefulBuilder(builder: (c, pintar) => AlertDialog(
    title: Text(titulo),
    content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(texto, style: const TextStyle(height: 1.4)),
      const SizedBox(height: 14),
      SegmentedButton<bool>(
        showSelectedIcon: false, segments: const [ButtonSegment(value: false, label: Text('Sube')), ButtonSegment(value: true, label: Text('Baja'))],
        selected: {baja}, onSelectionChanged: (s) => pintar(() => baja = s.first),
      ),
      const SizedBox(height: 14),
      CampoMonto(control: t, etiqueta: 'Monto', ayuda: 'Déjalo vacío si cuesta lo mismo.', autofocus: true),
    ])),
    actions: [
      TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancelar')),
      FilledButton(onPressed: () => Navigator.pop(c, (CampoMonto.leer(t.text) ?? 0) * (baja ? -1 : 1)), child: const Text('Listo')),
    ],
  )));
}

class FotoProducto extends StatelessWidget {
  const FotoProducto(this.p, {super.key, required this.tam});
  final Laptop? p;
  final double tam;

  @override
  Widget build(BuildContext context) {
    final url = p?.imagen;
    final sin = Icon(p?.icono ?? Icons.inventory_2_outlined, size: tam * .45, color: Marca.teal);
    return Container(
      width: tam, height: tam * .8, clipBehavior: Clip.antiAlias, alignment: Alignment.center,
      decoration: BoxDecoration(color: Marca.papel, borderRadius: BorderRadius.circular(12)),
      child: url == null ? sin : Image.network(url, fit: BoxFit.contain, cacheWidth: (tam * 3).round(), excludeFromSemantics: true, errorBuilder: (_, _, _) => sin),
    );
  }
}

/// Productos de la tienda, con buscador y categorías
class ElegirProducto extends StatefulWidget {
  const ElegirProducto({super.key});
  @override
  State<ElegirProducto> createState() => _ElegirProductoState();
}

class _ElegirProductoState extends State<ElegirProducto> {
  String _q = '';
  String? _categoria;
  Eleccion _elegido = {};

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final aj = context.watch<AjustesControlador>();
    final hay = cat.laptops.map((l) => l.categoria).toSet();
    final categorias = [...categoriasTienda.keys.where(hay.contains), ...hay.where((c) => !categoriasTienda.containsKey(c))];
    final base = cat.laptops.where((l) => _categoria == null || !hay.contains(_categoria) || l.categoria == _categoria).toList();
    final lista = base.where((l) => pasa(l, _elegido, _q)).toList();
    final filtros = Filtro.values.where((f) => _elegido.containsKey(f) || f.opciones(base).length > 1);
    return Scaffold(
      appBar: AppBar(title: const Text('Elegir producto')),
      body: Column(children: [
        Padding(padding: const EdgeInsets.fromLTRB(14, 14, 14, 6), child: TextField(
          onChanged: (t) => setState(() => _q = t),
          decoration: const InputDecoration(hintText: 'Marca, procesador, RTX, 16 GB…', prefixIcon: Icon(Icons.search)),
        )),
        if (categorias.length > 1) Align(alignment: Alignment.centerLeft, child: SingleChildScrollView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 14), child: Row(children: [
          for (final c in [null, ...categorias]) Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
            label: Text(c == null ? 'Todo' : categoriasTienda[c]?.$1 ?? 'Otros'), selected: _categoria == c, showCheckmark: false, onSelected: (_) => setState(() => _categoria = c),
            backgroundColor: Colors.white, selectedColor: Marca.navy, side: BorderSide(color: Marca.linea),
            labelStyle: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, color: _categoria == c ? Colors.white : Marca.navy),
          )),
        ]))),
        if (filtros.isNotEmpty) Align(alignment: Alignment.centerLeft, child: SingleChildScrollView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(14, 4, 14, 4), child: Row(children: [
          if (_elegido.isNotEmpty) Padding(padding: const EdgeInsets.only(right: 8), child: ActionChip(
            avatar: const Icon(Icons.close, size: 18, color: Marca.navy), label: const Text('Quitar filtros'), backgroundColor: Marca.cian, side: BorderSide.none,
            labelStyle: const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, color: Marca.navy), onPressed: () => setState(() => _elegido = {}))),
          for (final f in filtros) Padding(padding: const EdgeInsets.only(right: 8), child: _BotonFiltro(f, _elegido[f] ?? const {}, alTocar: () => _hoja(context, _OpcionesFiltro(
            filtro: f, base: base, busqueda: _q, elegido: _elegido, alCambiar: (e) => setState(() => _elegido = e))))),
        ]))),
        if (_elegido.isNotEmpty && lista.isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(16, 4, 16, 0), child: Align(alignment: Alignment.centerLeft, child: Text(
          lista.length == 1 ? '1 producto' : '${lista.length} productos', style: TextStyle(fontSize: 14, color: Marca.suave)))),
        Expanded(child: cat.laptops.isEmpty
          ? Vacio(
              icono: Icons.cloud_download_outlined, texto: 'Conéctate a internet para traer los productos de la tienda. Después podrás cotizar sin conexión.',
              accion: FilledButton(onPressed: aj.actualizando ? null : () async {
                final e = await aj.actualizarTienda();
                if (e != null && context.mounted) avisar(context, e);
              }, child: Text(aj.actualizando ? 'Actualizando…' : 'Traer productos')))
          : lista.isEmpty ? Vacio(icono: Icons.search_off, texto: _q.trim().isEmpty ? 'No hay productos con esos filtros.' : 'No hay productos que coincidan con «$_q».',
              accion: _elegido.isEmpty ? null : FilledButton(onPressed: () => setState(() => _elegido = {}), child: const Text('Ver todos')))
          : ListaTarjetas(padding: const EdgeInsets.fromLTRB(14, 6, 14, 20), cantidad: lista.length, tarjeta: (n) => TarjetaCatalogo(lista[n], alTocar: () {
              context.read<CotizadorControlador>().agregarLaptop(lista[n]);
              Navigator.pop(context);
            }))),
      ]),
    );
  }
}

class _BotonFiltro extends StatelessWidget {
  const _BotonFiltro(this.filtro, this.puestos, {required this.alTocar});
  final Filtro filtro;
  final Set<String> puestos;
  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) {
    final activo = puestos.isNotEmpty, color = activo ? Colors.white : Marca.navy;
    return ActionChip(
      onPressed: alTocar, tooltip: 'Filtrar por ${filtro.nombre.toLowerCase()}',
      backgroundColor: activo ? Marca.teal : Colors.white, side: BorderSide(color: activo ? Marca.teal : Marca.linea),
      label: Row(mainAxisSize: MainAxisSize.min, children: [
        Text(switch (puestos.length) { 0 => filtro.nombre, 1 => puestos.first, final n => '${filtro.nombre} ($n)' },
          style: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, color: color)),
        Icon(Icons.arrow_drop_down, size: 22, color: color),
      ]),
    );
  }
}

/// Opciones de un filtro, con cuántos productos hay de cada una
class _OpcionesFiltro extends StatefulWidget {
  const _OpcionesFiltro({required this.filtro, required this.base, required this.busqueda, required this.elegido, required this.alCambiar});
  final Filtro filtro;
  final List<Laptop> base;
  final String busqueda;
  final Eleccion elegido;
  final ValueChanged<Eleccion> alCambiar;
  @override
  State<_OpcionesFiltro> createState() => _OpcionesFiltroState();
}

class _OpcionesFiltroState extends State<_OpcionesFiltro> {
  late final Set<String> _puestos = {...?widget.elegido[widget.filtro]};
  Eleccion get _otros => {...widget.elegido}..remove(widget.filtro);

  @override
  Widget build(BuildContext context) {
    final f = widget.filtro;
    final posibles = widget.base.where((l) => pasa(l, _otros, widget.busqueda)).toList();
    final total = posibles.where((l) => _puestos.isEmpty || _puestos.contains(f.de(l))).length;
    return Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Padding(padding: const EdgeInsets.fromLTRB(20, 0, 60, 6), child: Text(f.nombre, style: titulo(26))),
      Flexible(child: ListView(shrinkWrap: true, children: [
        for (final o in {...f.opciones(widget.base), ..._puestos}) CheckboxListTile(
          value: _puestos.contains(o), activeColor: Marca.teal, contentPadding: const EdgeInsets.symmetric(horizontal: 20),
          title: Text(o, style: const TextStyle(fontWeight: FontWeight.w600)),
          secondary: Text('${posibles.where((l) => f.de(l) == o).length}', style: TextStyle(fontSize: 15, color: Marca.suave)),
          controlAffinity: ListTileControlAffinity.leading,
          onChanged: (v) {
            setState(() => v! ? _puestos.add(o) : _puestos.remove(o));
            widget.alCambiar({..._otros, if (_puestos.isNotEmpty) f: {..._puestos}});
          },
        ),
      ])),
      Padding(padding: const EdgeInsets.fromLTRB(20, 10, 20, 18), child: FilledButton(
        onPressed: () => Navigator.pop(context), child: Text(total == 1 ? 'Ver 1 producto' : 'Ver $total productos'))),
    ]);
  }
}

class TarjetaCatalogo extends StatelessWidget {
  const TarjetaCatalogo(this.l, {super.key, this.alTocar});
  final Laptop l;
  final VoidCallback? alTocar;

  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Material(
    color: Colors.white, clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: Marca.linea)),
    child: InkWell(onTap: alTocar, child: Padding(padding: const EdgeInsets.all(12), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      FotoProducto(l, tam: 92),
      const SizedBox(width: 12),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(l.nombreCompleto, style: titulo(20)),
        const SizedBox(height: 3),
        Text(l.resumen, style: TextStyle(fontSize: 13, height: 1.35, color: Marca.suave)),
        const SizedBox(height: 6),
        Row(children: [
          Text(bs(l.precio), style: titulo(21)),
          if (l.precioAntes != null) Padding(padding: const EdgeInsets.only(left: 8), child: Text(bs(l.precioAntes!), style: TextStyle(fontSize: 13, color: Marca.suave, decoration: TextDecoration.lineThrough))),
          const Spacer(),
          if (l.stock == 0) const Text('Agotado', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
        ]),
      ])),
    ]))),
  ));
}
