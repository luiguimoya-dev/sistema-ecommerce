import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/ajustes_controlador.dart';
import '../controllers/catalogo_controlador.dart';
import '../controllers/vinculo_controlador.dart';
import '../models/base_datos.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import '../services/pdf.dart';
import 'editores.dart';
import 'pdf_vista.dart';
import 'selectores.dart';
import 'widgets/ancho.dart';
import 'widgets/foto_parte.dart';
import 'widgets/marca.dart';

/// Lista de precios y catálogo de programas
class PreciosVista extends StatelessWidget {
  const PreciosVista({super.key});

  @override
  Widget build(BuildContext context) => DefaultTabController(length: 4, child: Scaffold(
    appBar: AppBar(
      title: const Text('Precios'),
      bottom: const PreferredSize(preferredSize: Size.fromHeight(kTextTabBarHeight), child: Align(alignment: Alignment.centerLeft, child: TabBar(
        isScrollable: true, tabAlignment: TabAlignment.start, labelColor: Marca.cian, unselectedLabelColor: Colors.white, indicatorColor: Marca.cian, dividerHeight: 0,
        labelStyle: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w700, fontSize: 15),
        tabs: [Tab(text: 'Equipos'), Tab(text: 'Componentes'), Tab(text: 'Tienda'), Tab(text: 'Programas')],
      ))),
    ),
    body: const TabBarView(children: [_Equipos(), _Componentes(), _Tienda(), _Programas()]),
  ));
}

Widget _tarjeta(Widget hijo) => Material(
  color: Colors.white, clipBehavior: Clip.antiAlias,
  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: Marca.linea)), child: hijo);

const _borde = EdgeInsets.fromLTRB(14, 14, 14, 24);

bool _delPanel(BuildContext c) => c.watch<VinculoControlador>().preciosDelPanel;
Widget _notaPanel(String texto) => Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(texto, style: TextStyle(height: 1.45, color: Marca.suave, fontSize: 14.5)));
const _donde = 'Se cambian en el panel de la página web, en «Precios de PC», y llegan solos aquí.';

class _Equipos extends StatelessWidget {
  const _Equipos();

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final panel = _delPanel(context);
    return ListaTarjetas(
      padding: _borde, cantidad: cat.equipos.length,
      cabeza: panel ? _notaPanel(_donde) : Padding(padding: const EdgeInsets.only(bottom: 12), child: OutlinedButton.icon(
        onPressed: () => editarEquipo(context), icon: const Icon(Icons.add), label: const Text('Nuevo equipo base'))),
      tarjeta: (n) { final e = cat.equipos[n]; return Padding(padding: const EdgeInsets.only(bottom: 10), child: _tarjeta(InkWell(
        onTap: panel ? null : () => editarEquipo(context, e),
        child: Padding(padding: const EdgeInsets.fromLTRB(16, 12, 14, 12), child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(e.nombre, style: titulo(20)),
            const SizedBox(height: 3),
            Text(cat.partesDe(e).map((p) => p.nombre).skip(1).join(' · '), style: TextStyle(fontSize: 13, height: 1.35, color: Marca.suave)),
          ])),
          const SizedBox(width: 12),
          Text(bs(e.precio), style: titulo(20)),
        ])),
      ))); },
    );
  }
}

class _Componentes extends StatelessWidget {
  const _Componentes();

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final panel = _delPanel(context);
    final faltan = cat.componentes.where((c) => c.precio == null).length;
    Widget grupo(TipoParte t) => Padding(padding: const EdgeInsets.only(bottom: 16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Expanded(child: Text(t == TipoParte.extra ? 'Extras' : t.nombre, style: titulo(21))),
        if (!panel) IconButton(tooltip: 'Agregar ${t.nombre.toLowerCase()}', onPressed: () => editarComponente(context, tipo: t), icon: const Icon(Icons.add_circle_outline)),
      ]),
      _tarjeta(Column(children: [
        if (cat.deTipo(t).isEmpty) ListTile(title: Text('Nada todavía', style: TextStyle(color: Marca.suave, fontSize: 15))),
        for (final (n, c) in cat.deTipo(t).indexed) ...[
          if (n > 0) const Divider(),
          ListTile(
            leading: CuadroParte(tam: 52, FotoParte(tipo: t, nombre: c.nombre, detalle: c.detalle, origenId: c.id)), title: Text(c.nombre, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5)),
            subtitle: c.detalle.isEmpty ? null : Text(c.detalle, style: TextStyle(fontSize: 13, color: Marca.suave)),
            trailing: Text(c.precio == null ? 'Sin precio' : bs(c.precio!), style: TextStyle(fontSize: 14.5, color: Marca.navy, fontWeight: c.precio == null ? FontWeight.w400 : FontWeight.w700)),
            onTap: panel ? null : () => editarComponente(context, tipo: t, actual: c),
          ),
        ],
      ])),
    ]));
    const tipos = TipoParte.componentes;
    return ListView(padding: _borde, children: [
      if (panel) _notaPanel(faltan == 0 ? _donde : '$_donde A $faltan ${faltan == 1 ? 'le' : 'les'} falta el precio.')
      else if (faltan > 0) Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(
        '$faltan componentes no tienen precio. Tócalos para ponerlo; así la app calcula sola los cambios.', style: TextStyle(height: 1.4, color: Marca.suave, fontSize: 15))),
      DosColumnas(izquierda: [for (final t in tipos.take(5)) grupo(t)], derecha: [for (final t in tipos.skip(5)) grupo(t)]),
    ]);
  }
}

class _Tienda extends StatelessWidget {
  const _Tienda();

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final aj = context.watch<AjustesControlador>();
    final u = aj.ultimaActualizacion;
    return RefreshIndicator(
      color: Marca.teal,
      onRefresh: () async {
        final e = await aj.actualizarTienda();
        if (context.mounted) avisar(context, e ?? 'Productos actualizados');
      },
      child: ListaTarjetas(
        padding: _borde, cantidad: cat.laptops.length, tarjeta: (n) => TarjetaCatalogo(cat.laptops[n]),
        cabeza: Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(
          'Los precios vienen de la página web y se cambian en su panel.\n'
          '${aj.actualizando ? 'Actualizando…' : u == null ? 'Desliza hacia abajo para traerlos.' : 'Actualizados el ${fecha(u)} a las ${u.hour}:${u.minute.toString().padLeft(2, '0')}. Desliza hacia abajo para actualizar.'}',
          style: TextStyle(height: 1.45, color: Marca.suave, fontSize: 14.5))),
      ),
    );
  }
}

class _Programas extends StatelessWidget {
  const _Programas();

  Future<void> _pdf(BuildContext context) async {
    final cat = context.read<CatalogoControlador>();
    if (cat.programasActivos.isEmpty) return avisar(context, 'Enciende al menos un programa.');
    final bytes = await context.read<ServicioPdf>().catalogoProgramas(cat.programasActivos, context.read<AjustesControlador>().tienda);
    if (!context.mounted) return;
    await Navigator.push(context, MaterialPageRoute(builder: (_) => PdfVista(titulo: 'Programas', archivo: 'Catálogo de programas NovaTech', bytes: bytes,
      mensaje: 'Hola, te comparto el catálogo de programas que instalamos en tu computadora. ${context.read<AjustesControlador>().tienda.nombre}.')));
  }

  @override
  Widget build(BuildContext context) {
    final cat = context.watch<CatalogoControlador>();
    final panel = _delPanel(context);
    final mitad = (cat.programas.length / 2).ceil();
    return ListView(padding: _borde, children: [
      DosColumnas(separacion: 12, izquierda: [FilledButton.icon(onPressed: () => _pdf(context), icon: const Icon(Icons.picture_as_pdf_outlined), label: const Text('Ver catálogo de programas')), const SizedBox(height: 10)],
        derecha: [if (!panel) OutlinedButton.icon(onPressed: () => editarPrograma(context), icon: const Icon(Icons.add), label: const Text('Agregar programa'))]),
      const SizedBox(height: 14),
      _notaPanel(panel ? 'Los programas encendidos salen en el catálogo. $_donde' : 'Los programas encendidos salen en el catálogo.'),
      DosColumnas(separacion: 12, izquierda: [_grupo(context, cat, cat.programas.take(mitad), panel), const SizedBox(height: 12)], derecha: [_grupo(context, cat, cat.programas.skip(mitad), panel)]),
    ]);
  }

  Widget _grupo(BuildContext context, CatalogoControlador cat, Iterable<Programa> programas, bool panel) => _tarjeta(Column(children: [
        for (final (n, p) in programas.indexed) ...[
          if (n > 0) const Divider(),
          ListTile(
            contentPadding: const EdgeInsets.fromLTRB(16, 4, 10, 4),
            title: Text(p.nombre, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5)),
            subtitle: Text(p.descripcion, style: TextStyle(fontSize: 13, height: 1.35, color: Marca.suave)),
            trailing: Switch(value: p.activo, onChanged: panel ? null : (v) => cat.activarPrograma(p.id, v)),
            onTap: panel ? null : () => editarPrograma(context, p),
          ),
        ],
      ]));
}
