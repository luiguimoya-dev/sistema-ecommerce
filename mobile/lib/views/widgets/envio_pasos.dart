import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';

import '../../services/envio.dart';
import 'marca.dart';

/// Envía por WhatsApp el mensaje y después el PDF, al mismo chat. Van en dos envíos
/// porque WhatsApp descarta el texto que acompaña a un documento.
/// Devuelve verdadero si se llegó a abrir el PDF en WhatsApp.
Future<bool> enviarPorWhatsApp(BuildContext context, {
  required String titulo, required String numero, required String mensaje, required String archivo, required Uint8List bytes,
  bool alTocar = true,
}) async {
  final envio = ServicioEnvio();
  // Safari solo deja abrir WhatsApp en el mismo instante del toque: antes de mostrar la ventana.
  // Si no viene de un toque (alTocar: false), la persona empieza con el paso 1.
  final abierto = envio.adjuntaDirecto || !alTocar ? null : envio.mensaje(numero, mensaje);
  return await showDialog<bool>(context: context, barrierDismissible: false,
    builder: (_) => _Pasos(titulo, numero, mensaje, archivo, bytes, abierto)) ?? false;
}

class _Pasos extends StatefulWidget {
  const _Pasos(this.titulo, this.numero, this.mensaje, this.archivo, this.bytes, this.abierto);
  final Future<bool>? abierto;
  final String titulo, numero, mensaje, archivo;
  final Uint8List bytes;
  @override
  State<_Pasos> createState() => _PasosState();
}

class _PasosState extends State<_Pasos> with WidgetsBindingObserver {
  final _envio = ServicioEnvio();
  bool _mensaje = false, _pdf = false, _ocupado = false, _salio = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (_envio.adjuntaDirecto) {
      _abrirMensaje();
    } else if (widget.abierto case final a?) {
      _una(() async => _mensaje = await a);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Al volver de WhatsApp después del mensaje, sigue solo con el PDF.
  /// El navegador no lo permite sin un toque: ahí lo pide el botón.
  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.paused) _salio = true;
    if (s != AppLifecycleState.resumed || !_salio) return;
    _salio = false;
    if (_envio.adjuntaDirecto && _mensaje && !_pdf) _abrirPdf();
  }

  Future<void> _abrirMensaje() => _una(() async {
    if (await _envio.mensaje(widget.numero, widget.mensaje)) return _mensaje = true;
    return false;
  });

  Future<void> _abrirPdf() => _una(() async {
    if (await _envio.pdf(widget.archivo, widget.bytes, numero: widget.numero)) return _pdf = true;
    return !_envio.adjuntaDirecto; // en la web, cancelar no es un problema
  });

  Future<void> _una(Future<bool> Function() paso) async {
    if (_ocupado) return;
    _ocupado = true;
    var bien = false;
    try {
      bien = await paso();
    } catch (e) {
      debugPrint('$e');
    }
    _ocupado = false;
    if (mounted) setState(() => _error = bien ? null : 'No se pudo abrir WhatsApp en este equipo.');
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(widget.titulo),
    content: SizedBox(width: 420, child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(_envio.adjuntaDirecto
        ? 'Toca «enviar» en WhatsApp y vuelve aquí: el PDF se abre solo en el mismo chat.'
        : 'Primero envía el mensaje. Después vuelve aquí, toca el paso 2 y elige WhatsApp.', style: TextStyle(color: Marca.suave, height: 1.4, fontSize: 15)),
      const SizedBox(height: 16),
      _boton(1, 'Enviar el mensaje', _mensaje, !_mensaje, _abrirMensaje),
      const SizedBox(height: 10),
      _boton(2, 'Enviar el PDF', _pdf, _mensaje && !_pdf, _abrirPdf),
      if (_error != null) Padding(padding: const EdgeInsets.only(top: 12), child: Semantics(liveRegion: true, child: Text(_error!, style: const TextStyle(fontWeight: FontWeight.w600)))),
    ]))),
    actions: [TextButton(onPressed: () => Navigator.pop(context, _pdf), child: Text(_pdf ? 'Listo' : 'Cerrar'))],
  );

  Widget _boton(int n, String texto, bool hecho, bool toca, VoidCallback alTocar) {
    final contenido = Row(children: [
      hecho ? const Icon(Icons.check_circle, size: 24) : CircleAvatar(radius: 12, backgroundColor: toca ? Marca.cian : Marca.cielo, child: Text('$n', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Marca.navy))),
      const SizedBox(width: 12),
      Expanded(child: Text(hecho ? '$texto otra vez' : texto)),
    ]);
    return toca ? FilledButton(onPressed: alTocar, child: contenido) : OutlinedButton(onPressed: alTocar, child: contenido);
  }
}
