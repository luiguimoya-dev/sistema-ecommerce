import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';

import '../controllers/ajustes_controlador.dart';
import '../services/envio.dart';
import 'widgets/ancho.dart';
import 'widgets/envio_pasos.dart';
import 'widgets/marca.dart';

/// Vista previa del PDF con los botones para enviarlo
class PdfVista extends StatefulWidget {
  const PdfVista({super.key, required this.titulo, required this.archivo, required this.bytes, required this.mensaje, this.telefono = '', this.respaldo, this.alEnviar});
  final String titulo, archivo, telefono;
  final Uint8List bytes;
  /// Texto para el cliente, y el que acompaña la copia que se manda a la tienda
  final String mensaje;
  final String? respaldo;
  final VoidCallback? alEnviar;

  @override
  State<PdfVista> createState() => _PdfVistaState();
}

class _PdfVistaState extends State<PdfVista> {
  late final Future<List<Uint8List>> _hojas = _dibujar();

  final _envio = ServicioEnvio();
  bool _ocupado = false;

  Future<List<Uint8List>> _dibujar() async => [
    await for (final p in Printing.raster(widget.bytes, dpi: 144)) await p.toPng(),
  ];

  Future<void> _compartir() async {
    if (await Printing.sharePdf(bytes: widget.bytes, filename: nombreArchivo(widget.archivo))) widget.alEnviar?.call();
  }

  /// Guarda en el dispositivo y, si es una cotización, abre el chat de la tienda con la copia
  Future<void> _guardar() => _una(() async {
    final tienda = context.read<AjustesControlador>().tienda;
    final donde = await _envio.guardar(widget.archivo, widget.bytes);
    if (mounted) avisar(context, 'PDF guardado en $donde');
    if (widget.respaldo == null) return;
    if (_envio.adjuntaDirecto) {
      final ok = await _envio.pdf(widget.archivo, widget.bytes, numero: tienda.whatsapp, texto: widget.respaldo!);
      if (!ok && mounted) avisar(context, 'PDF guardado en $donde. No se envió la copia: falta instalar WhatsApp.');
    } else if (mounted) {
      await enviarPorWhatsApp(context, titulo: 'Copia para la tienda', numero: tienda.whatsapp, mensaje: widget.respaldo!, archivo: widget.archivo, bytes: widget.bytes, alTocar: false);
    }
  });

  Future<void> _cliente() => _una(() async {
    final n = numeroWhatsApp(widget.telefono, context.read<AjustesControlador>().tienda.codigoPais);
    if (await enviarPorWhatsApp(context, titulo: 'Enviar al cliente', numero: n, mensaje: widget.mensaje, archivo: widget.archivo, bytes: widget.bytes)) widget.alEnviar?.call();
  });

  Future<void> _una(Future<void> Function() tarea) async {
    if (_ocupado) return;
    setState(() => _ocupado = true);
    try {
      await tarea();
    } catch (e) {
      debugPrint('$e');
      if (mounted) avisar(context, 'No se pudo. Prueba con el botón de compartir, arriba.');
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.titulo), actions: [
      IconButton(tooltip: 'Compartir con otra app', icon: const Icon(Icons.share_outlined), onPressed: _compartir),
      IconButton(tooltip: 'Imprimir', icon: const Icon(Icons.print_outlined), onPressed: () => Printing.layoutPdf(name: widget.archivo, onLayout: (_) => widget.bytes)),
    ]),
    body: FutureBuilder(future: _hojas, builder: (_, s) {
      if (s.hasError) return const Vacio(icono: Icons.picture_as_pdf_outlined, texto: 'No se puede mostrar aquí, pero el PDF está listo para enviar.');
      if (!s.hasData) return const Center(child: CircularProgressIndicator(color: Marca.teal));
      return LayoutBuilder(builder: (_, c) => InteractiveViewer(maxScale: 4, child: ListView(
        padding: EdgeInsets.symmetric(vertical: 14, horizontal: c.maxWidth > 868 ? (c.maxWidth - 840) / 2 : 14), children: [
        for (final h in s.data!) Container(
          margin: const EdgeInsets.only(bottom: 14),
          decoration: BoxDecoration(color: Colors.white, border: Border.all(color: Marca.linea)),
          child: Image.memory(h),
        ),
      ])));
    }),
    bottomNavigationBar: SafeArea(child: Centrado(maximo: 868, child: Padding(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
      child: Row(children: [
        Expanded(flex: 4, child: OutlinedButton.icon(onPressed: _ocupado ? null : _guardar, style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8)), icon: const Icon(Icons.save_alt), label: const Text('Guardar PDF'))),
        const SizedBox(width: 10),
        Expanded(flex: 5, child: FilledButton.icon(style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)), onPressed: _ocupado ? null : _cliente, icon: const Icon(Icons.send_outlined), label: const Text('Enviar al cliente'))),
      ]),
    ))),
  );
}
