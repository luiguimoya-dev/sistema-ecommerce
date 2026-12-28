import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/ajustes_controlador.dart';
import '../controllers/catalogo_controlador.dart';
import '../controllers/cotizador_controlador.dart';
import '../models/borrador.dart';
import '../models/respaldo.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import '../services/pdf.dart';
import '../services/tienda.dart';
import 'pdf_vista.dart';
import 'widgets/ancho.dart';
import 'widgets/combo_pc.dart';
import 'widgets/marca.dart';

/// Datos del cliente y últimos ajustes antes del PDF
class FinalizarVista extends StatefulWidget {
  const FinalizarVista({super.key});
  @override
  State<FinalizarVista> createState() => _FinalizarVistaState();
}

class _FinalizarVistaState extends State<FinalizarVista> {
  late final _c = context.read<CotizadorControlador>();
  late final _aj = context.read<AjustesControlador>();
  late final _cliente = TextEditingController(text: _c.b.cliente);
  late final _telefono = TextEditingController(text: _c.b.telefono);
  late final _vendedor = TextEditingController(text: _c.b.vendedor.isEmpty ? _aj.vendedor : _c.b.vendedor);
  late final _tienda = TextEditingController(text: _c.b.tienda.isEmpty ? _aj.sucursal : _c.b.tienda);
  late final _notas = TextEditingController(text: _c.b.notas);
  late final _descuento = TextEditingController(text: _c.b.descuento == 0 ? '' : miles(_c.b.descuento));
  bool _ocupado = false;

  Future<void> _guardar({required bool pdf}) async {
    if (_ocupado) return;
    setState(() => _ocupado = true);
    final nav = Navigator.of(context);
    try {
      final aj = context.read<AjustesControlador>(), cat = context.read<CatalogoControlador>(), servicio = context.read<ServicioPdf>();
      _c.b..vendedor = _vendedor.text.trim()..tienda = _tienda.text.trim();
      await _aj.recordarCotizador(_c.b.vendedor, _c.b.tienda);
      await _c.guardar();
      final b = _c.b;
      if (!pdf) {
        if (mounted) avisar(context, '${b.codigo} guardada');
        return nav.pop();
      }
      final fotos = <String, Uint8List>{}, propias = <TipoParte, Uint8List>{};
      await Future.wait([
        for (final i in b.items.where((i) => i.tipo == TipoParte.laptop))
          () async {
            final url = cat.laptops.where((l) => l.id == i.origenId).firstOrNull?.imagen;
            final f = url == null ? null : await ServicioPdf.aPng(await aj.servicio.foto(url));
            if (f != null) fotos[i.origenId!] = f;
          }(),
        // Fotos exactas de los componentes, si se subieron en el panel
        if (b.esPc) for (final MapEntry(key: tipo, value: i) in partesDelCombo(b).entries)
          () async {
            final url = cat.componente(i.origenId)?.imagen;
            final f = url == null ? null : await aj.servicio.foto(url);
            if (f != null) propias[tipo] = f;
          }(),
      ]);
      final bytes = await servicio.cotizacion(b, aj.tienda, dibujo: b.esPc ? await imagenCombo(partesDelCombo(b), propias: propias) : null, fotos: fotos, programas: cat.programasActivos);
      if (!mounted) return;
      await nav.push(MaterialPageRoute(builder: (_) => PdfVista(
        titulo: b.codigo, archivo: '${b.codigo}${b.cliente.isEmpty ? '' : ' ${b.cliente}'}', bytes: bytes,
        telefono: b.telefono, mensaje: _mensaje(aj.tienda), respaldo: _respaldo(),
        alEnviar: () { if (b.estado == EstadoCotizacion.borrador) _c.guardar(estado: EstadoCotizacion.enviada); },
      )));
    } catch (e) {
      debugPrint('$e');
      if (mounted) avisar(context, 'No se pudo preparar la cotización. Inténtalo otra vez.');
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  String _que(Borrador b) => b.esPc
    ? '*PC de escritorio${b.equipoNombre.isEmpty ? '' : ' ${b.equipoNombre}'}*${b.cantidad > 1 ? ' x ${b.cantidad}' : ''}'
    : b.items.where((i) => !i.esRegalo).take(6).map((i) => '*${i.nombre}*${i.cantidad > 1 ? ' x ${i.cantidad}' : ''}').join('\n');

  /// Se envía antes del PDF: el detalle de la cotización y cómo encontrar la tienda
  String _mensaje(DatosTienda t) {
    final b = _c.b;
    return [
      'Hola${b.cliente.isEmpty ? '' : ' ${b.cliente}'}, te saluda ${b.vendedor.isEmpty ? '' : '${b.vendedor} de '}${b.tienda.isEmpty ? t.nombre : b.tienda}. Esta es tu cotización ${b.codigo}, y enseguida te envío el PDF:',
      '',
      if (b.esPc) _que(b),
      for (final i in b.items.where((i) => !i.quitado && !i.esRegalo))
        '• ${i.tipo.index < TipoParte.extra.index ? '${i.tipo.nombre}: ' : ''}${i.cantidad > 1 ? '${i.cantidad} x ' : ''}${i.nombre}${b.esPc ? '' : ': ${bs(i.subtotal)}'}',
      '',
      if (b.descuento > 0) 'Descuento: ${bs(b.descuento)}',
      '*Total: ${bs(b.total)}*, válido hasta el ${fecha(b.vence)}',
      if (b.regalos.isNotEmpty) 'De regalo: ${b.regalos.map((i) => i.nombre).join(', ')}',
      fraseGarantia(b),
      if (conLicencias(b)) 'Con Windows permanente y Office por 1 año',
      '',
      '*${t.nombre}*',
      '📍 ${t.direccion}, ${t.ciudad}',
      if (t.mapa.isNotEmpty) t.mapa,
      '📱 ${t.telefonoLocal}',
      '🕒 ${t.horario}',
      '🌐 ${ServicioTienda.urlInicial}',
      '🔧 Servicio técnico propio, ${Taller.nombre}: ${Taller.telefono}',
    ].join('\n');
  }

  String _respaldo() {
    final b = _c.b;
    return [
      'Copia de la cotización ${b.codigo}', _que(b), 'Total: ${bs(b.total)}',
      if (b.cliente.isNotEmpty) 'Cliente: ${b.cliente}', if (b.telefono.isNotEmpty) 'Celular: ${b.telefono}', if (b.vendedor.isNotEmpty) 'Cotizado por: ${b.vendedor}', if (b.tienda.isNotEmpty) 'Tienda: ${b.tienda}',
    ].join('\n');
  }

  /// Un regalo que no está en la lista
  Future<void> _otroRegalo() async {
    var texto = '';
    final nombre = await showDialog<String>(context: context, builder: (c) => AlertDialog(
      title: const Text('Otro regalo'),
      content: TextField(autofocus: true, maxLength: 40, textCapitalization: TextCapitalization.sentences, onChanged: (t) => texto = t,
        onSubmitted: (t) => Navigator.pop(c, t), decoration: const InputDecoration(labelText: '¿Qué vas a regalar?')),
      actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancelar')), FilledButton(onPressed: () => Navigator.pop(c, texto), child: const Text('Agregar'))],
    ));
    final limpio = nombre?.trim() ?? '';
    if (limpio.isNotEmpty) _c.alternarRegalo('otro-${sinTildes(limpio).replaceAll(RegExp('[^a-z0-9]+'), '-')}', limpio);
  }

  @override
  Widget build(BuildContext context) {
    final b = context.watch<CotizadorControlador>().b;
    const sep = SizedBox(height: 14);
    final ancha = pantallaAncha(context);
    final campos = Centrado(maximo: 760, child: ListView(padding: const EdgeInsets.all(16), children: [
        TextField(controller: _cliente, textCapitalization: TextCapitalization.words, textInputAction: TextInputAction.next,
          onChanged: (t) => _c.editar((b) => b.cliente = t.trim()), decoration: const InputDecoration(labelText: 'Nombre del cliente', prefixIcon: Icon(Icons.person_outline))),
        sep,
        TextField(controller: _telefono, keyboardType: TextInputType.phone,
          onChanged: (t) => _c.editar((b) => b.telefono = t.trim()), decoration: const InputDecoration(labelText: 'Celular (WhatsApp)', prefixIcon: Icon(Icons.phone_outlined))),
        sep,
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: TextField(controller: _vendedor, textCapitalization: TextCapitalization.words, textInputAction: TextInputAction.next,
            onChanged: (t) => _c.editar((b) => b.vendedor = t.trim()), decoration: const InputDecoration(labelText: 'Cotizado por'))),
          const SizedBox(width: 12),
          Expanded(child: TextField(controller: _tienda, textCapitalization: TextCapitalization.words, textInputAction: TextInputAction.next,
            onChanged: (t) => _c.editar((b) => b.tienda = t.trim()), decoration: const InputDecoration(labelText: 'Tienda'))),
        ]),
        sep,
        if (b.esPc) Row(children: [
          const Expanded(child: Text('¿Cuántos equipos iguales?', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600))),
          Contador(valor: b.cantidad, minimo: 1, alCambiar: (n) => _c.editar((b) => b.cantidad = n)),
        ]),
        if (b.esPc) sep,
        CampoMonto(control: _descuento, etiqueta: 'Descuento', alCambiar: (n) => _c.editar((b) => b.descuento = n ?? 0),
          ayuda: b.descuento > b.subtotal ? 'El descuento es mayor que el precio.' : null),
        sep,
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: DropdownButtonFormField<int>(
            initialValue: b.validezDias, decoration: const InputDecoration(labelText: 'Precio válido por'), onChanged: (v) => _c.editar((b) => b.validezDias = v!),
            items: [for (final d in {1, 3, 7, 15, 30, b.validezDias}.toList()..sort()) DropdownMenuItem(value: d, child: Text(d == 1 ? '1 día' : '$d días'))])),
          const SizedBox(width: 12),
          Expanded(child: DropdownButtonFormField<int>(
            initialValue: b.garantiaMeses, isExpanded: true, decoration: const InputDecoration(labelText: 'Garantía'), onChanged: (v) => _c.editar((b) => b.garantiaMeses = v!),
            items: [for (final m in {0, 3, 6, 12, 24, 36, b.garantiaMeses}.toList()..sort()) DropdownMenuItem(value: m, child: Text(m == 0 ? 'Sin garantía' : '$m meses'))])),
        ]),
        sep,
        TextField(controller: _notas, minLines: 2, maxLines: 5, maxLength: 400, textCapitalization: TextCapitalization.sentences,
          onChanged: (t) => _c.editar((b) => b.notas = t), decoration: const InputDecoration(labelText: 'Notas para el cliente (opcional)', alignLabelWithHint: true)),
        if (b.esPc) SwitchListTile(contentPadding: EdgeInsets.zero, value: b.mostrarPrecios, onChanged: (v) => _c.editar((b) => b.mostrarPrecios = v),
          title: const Text('Mostrar el precio de cada parte', style: TextStyle(fontWeight: FontWeight.w600)), subtitle: const Text('Si está apagado, el cliente solo ve el total.')),
        SwitchListTile(contentPadding: EdgeInsets.zero, value: b.incluirProgramas, onChanged: (v) => _c.editar((b) => b.incluirProgramas = v),
          title: const Text('Agregar el catálogo de programas', style: TextStyle(fontWeight: FontWeight.w600)), subtitle: const Text('Va al final del PDF.')),
        if (!b.esPc || b.regalos.isNotEmpty) ...[
          sep,
          const Text('Regalos para el cliente', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
          Text('Toca los que vas a entregar. Salen en el PDF, sin costo.', style: TextStyle(fontSize: 14, color: Marca.suave)),
          const SizedBox(height: 10),
          Wrap(spacing: 10, runSpacing: 10, children: [
            for (final MapEntry(key: id, value: nombre) in {...regalos, for (final i in b.regalos) i.origenId!.substring(ItemCotizado.marcaRegalo.length): i.nombre}.entries)
              _Regalo(id, nombre, puesto: b.regalos.any((i) => i.origenId == '${ItemCotizado.marcaRegalo}$id'), alTocar: () => _c.alternarRegalo(id, nombre)),
            _Regalo('otro', 'Otro…', puesto: false, alTocar: _otroRegalo),
          ]),
        ],
      ]));
    final cierre = Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            const Expanded(child: Text('Total', style: TextStyle(color: Marca.cielo, fontSize: 15))),
            Text(bs(b.total), style: titulo(28, color: Colors.white)),
          ]),
          const SizedBox(height: 10),
          Row(children: [
            Expanded(child: OutlinedButton(
              style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white54)),
              onPressed: _ocupado ? null : () => _guardar(pdf: false), child: const Text('Solo guardar'))),
            const SizedBox(width: 10),
            Expanded(child: FilledButton(
              style: FilledButton.styleFrom(backgroundColor: Marca.cian, foregroundColor: Marca.navy, disabledBackgroundColor: Colors.white24, disabledForegroundColor: Colors.white),
              onPressed: _ocupado ? null : () => _guardar(pdf: true), child: Text(_ocupado ? 'Preparando…' : 'Ver PDF'))),
          ]),
        ]);
    return Scaffold(
      appBar: AppBar(title: const Text('Datos del cliente')),
      body: !ancha ? campos : Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Expanded(child: SafeArea(top: false, right: false, child: campos)),
        Container(
          width: 400, color: Marca.navy,
          child: SafeArea(top: false, left: false, child: Padding(padding: const EdgeInsets.fromLTRB(20, 12, 20, 16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Expanded(child: _Resumen(b)), const SizedBox(height: 14), cierre,
          ]))),
        ),
      ]),
      bottomNavigationBar: ancha ? null : Container(
        color: Marca.navy, padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + MediaQuery.paddingOf(context).bottom), child: cierre),
    );
  }
}

class _Regalo extends StatelessWidget {
  const _Regalo(this.id, this.nombre, {required this.puesto, required this.alTocar});
  final String id, nombre;
  final bool puesto;
  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) => Semantics(button: true, selected: puesto, child: Material(
    color: puesto ? Marca.cielo : Colors.white, clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: puesto ? Marca.teal : Marca.linea, width: puesto ? 2 : 1)),
    child: InkWell(onTap: alTocar, child: SizedBox(width: MediaQuery.textScalerOf(context).scale(104), child: Stack(children: [
      Container(width: double.infinity, padding: const EdgeInsets.fromLTRB(6, 12, 6, 10), child: Column(children: [
        Image.asset(imagenRegalo(id), height: 46, excludeFromSemantics: true),
        const SizedBox(height: 7),
        Text(nombre, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
      ])),
      if (puesto) const Positioned(top: 6, right: 6, child: Icon(Icons.check_circle, size: 20, color: Marca.teal)),
    ]))),
  ));
}

/// Lo que lleva la cotización, al lado del formulario en la tablet
class _Resumen extends StatelessWidget {
  const _Resumen(this.b);
  final Borrador b;

  @override
  Widget build(BuildContext context) => ListView(children: [
    if (b.esPc) Padding(padding: const EdgeInsets.only(bottom: 16), child: IgnorePointer(child: ComboPc(partes: partesDelCombo(b)))),
    Text(b.esPc ? (b.equipoNombre.isEmpty ? 'PC a medida' : b.equipoNombre) : 'Productos', style: titulo(24, color: Colors.white)),
    const SizedBox(height: 6),
    for (final i in b.items.where((i) => !i.quitado)) Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Row(children: [
      Icon(i.esRegalo ? Icons.card_giftcard : i.tipo.icono, size: 20, color: Marca.cian),
      const SizedBox(width: 12),
      Expanded(child: Text('${i.cantidad > 1 ? '${i.cantidad} x ' : ''}${i.nombre}', style: const TextStyle(color: Colors.white, fontSize: 14.5, height: 1.3))),
      if (!b.esPc) Text(i.esRegalo ? 'Regalo' : bs(i.subtotal), style: const TextStyle(color: Marca.cielo, fontSize: 14)),
    ])),
  ]);
}
