import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/cotizador_controlador.dart';
import '../controllers/historial_controlador.dart';
import '../controllers/vinculo_controlador.dart';
import '../models/base_datos.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import 'widgets/ancho.dart';
import 'widgets/marca.dart';

class GuardadasVista extends StatelessWidget {
  const GuardadasVista({super.key, required this.alAbrir});
  final VoidCallback alAbrir;

  Future<void> _abrir(BuildContext context, Cotizacion c, {bool copia = false}) async {
    final cot = context.read<CotizadorControlador>();
    if (cot.sinGuardar && !await confirmar(context, titulo: '¿Abrir ${codigo(c)}?', texto: 'Lo que estás armando en «Cotizar» no está guardado y se perderá.', si: 'Abrir')) return;
    if (!context.mounted) return;
    final b = await context.read<HistorialControlador>().abrir(c);
    copia ? cot.duplicar(b) : cot.abrir(b);
    alAbrir();
  }

  static String codigo(Cotizacion c) => 'COT-${c.numero.toString().padLeft(5, '0')}';

  @override
  Widget build(BuildContext context) {
    final h = context.watch<HistorialControlador>();
    final lista = h.visibles;
    return Scaffold(
      appBar: AppBar(title: const Text('Guardadas')),
      body: h.todas.isEmpty
        ? const Vacio(icono: Icons.folder_open, texto: 'Aquí verás las cotizaciones que guardes, para volver a abrirlas o enviarlas.')
        : Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(14, 14, 14, 8), child: TextField(
              onChanged: h.buscar, decoration: const InputDecoration(hintText: 'Cliente, celular o número', prefixIcon: Icon(Icons.search)))),
            SingleChildScrollView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 14), child: Row(children: [
              for (final e in [null, ...EstadoCotizacion.values]) Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
                label: Text(e?.nombre ?? 'Todas'), selected: h.filtro == e, showCheckmark: false, onSelected: (_) => h.filtrar(e),
                backgroundColor: Colors.white, selectedColor: Marca.navy, side: BorderSide(color: Marca.linea),
                labelStyle: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, color: h.filtro == e ? Colors.white : Marca.navy),
              )),
            ])),
            Expanded(child: lista.isEmpty ? const Vacio(icono: Icons.search_off, texto: 'No hay cotizaciones con ese filtro.') : ListaTarjetas(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 20), cantidad: lista.length, tarjeta: (n) => _tarjeta(context, lista[n]))),
          ]),
    );
  }

  Widget _tarjeta(BuildContext context, Cotizacion c) {
    final v = context.watch<VinculoControlador>();
    return Padding(padding: const EdgeInsets.only(bottom: 10), child: Material(
    color: Colors.white, clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: Marca.linea)),
    child: InkWell(onTap: () => _abrir(context, c), child: Padding(padding: const EdgeInsets.fromLTRB(16, 12, 4, 12), child: Row(children: [
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(c.cliente.isEmpty ? 'Sin nombre' : c.cliente, style: titulo(21)),
        const SizedBox(height: 3),
        Text(c.tipo == TipoCotizacion.laptop ? 'Productos de la tienda' : 'PC ${c.equipoNombre.isEmpty ? 'a medida' : c.equipoNombre}', style: const TextStyle(fontSize: 14.5)),
        const SizedBox(height: 3),
        Text([codigo(c), fecha(c.creada), if (v.veTodas && c.vendedor.isNotEmpty) c.vendedor].join(' · '), style: TextStyle(fontSize: 13, color: Marca.suave)),
        if (v.vinculado && c.pendiente) Padding(padding: const EdgeInsets.only(top: 3), child: Row(children: [
          const Icon(Icons.cloud_upload_outlined, size: 16, color: Marca.teal), const SizedBox(width: 5),
          Flexible(child: Text('Por enviar', style: TextStyle(fontSize: 13, color: Marca.suave))),
        ])),
      ])),
      Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Text(bs(c.total), style: titulo(21)),
        const SizedBox(height: 6),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), color: switch (c.estado) {
            EstadoCotizacion.borrador => Marca.papel, EstadoCotizacion.enviada => Marca.cielo, EstadoCotizacion.aceptada => Marca.cian, EstadoCotizacion.rechazada => Marca.linea,
          }),
          child: Text(c.estado.nombre, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
        ),
      ]),
      PopupMenuButton<String>(
        tooltip: 'Más opciones',
        onSelected: (v) async {
          final h = context.read<HistorialControlador>(), cot = context.read<CotizadorControlador>();
          if (v == 'copia') return _abrir(context, c, copia: true);
          if (v == 'borrar') {
            if (!await confirmar(context, titulo: '¿Eliminar ${codigo(c)}?', texto: context.read<VinculoControlador>().vinculado ? 'También se quita del panel de la página web. No se puede deshacer.' : 'No se puede deshacer.', si: 'Eliminar')) return;
            await h.borrar(c);
            return cot.sincronizar(c.id, borrada: true);
          }
          final e = EstadoCotizacion.values.byName(v);
          await h.cambiarEstado(c, e);
          cot.sincronizar(c.id, estado: e);
        },
        itemBuilder: (_) => [
          for (final e in EstadoCotizacion.values) if (e != c.estado && e != EstadoCotizacion.borrador) PopupMenuItem(value: e.name, child: Text('Marcar como ${e.nombre.toLowerCase()}')),
          const PopupMenuItem(value: 'copia', child: Text('Usar como base para otra')),
          const PopupMenuItem(value: 'borrar', child: Text('Eliminar')),
        ],
      ),
    ]))),
  ));
  }
}
