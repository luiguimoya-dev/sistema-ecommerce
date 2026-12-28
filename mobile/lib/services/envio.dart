import 'package:file_selector/file_selector.dart' show XFile;
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart' show SharePlus, ShareParams, ShareResultStatus;
import 'package:url_launcher/url_launcher.dart';

/// Número con código de país, sin signos: a los celulares de 8 cifras se les agrega
String numeroWhatsApp(String t, String codigoPais) {
  final d = t.replaceAll(RegExp(r'\D'), '').replaceFirst(RegExp(r'^00'), '');
  return d.length == 8 ? '$codigoPais$d' : d;
}

String nombreArchivo(String nombre) => '${nombre.replaceAll(RegExp(r'[\\/:*?"<>|\n]'), '').trim()}.pdf';

/// Guarda el PDF y lo entrega a WhatsApp. En Android va por `MainActivity.kt`;
/// en iPhone, iPad y computadoras (versión web), por lo que ofrece el navegador.
class ServicioEnvio {
  static const _canal = MethodChannel('novatech/envio');

  /// Se puede abrir un chat con el PDF ya adjunto. En la web hay que elegir WhatsApp y el contacto.
  bool get adjuntaDirecto => !kIsWeb;

  XFile _x(String nombre, Uint8List b) => XFile.fromData(b, mimeType: 'application/pdf', name: nombreArchivo(nombre));

  /// Devuelve dónde quedó
  Future<String> guardar(String nombre, Uint8List bytes) async {
    if (!kIsWeb) return (await _canal.invokeMethod<String>('guardar', {'nombre': nombreArchivo(nombre), 'bytes': bytes}))!;
    await _x(nombre, bytes).saveTo(nombreArchivo(nombre));
    return 'Descargas';
  }

  /// Abre el chat con el texto escrito. Falso si no hay WhatsApp.
  Future<bool> mensaje(String numero, String texto) async {
    final url = 'https://wa.me/$numero?text=${Uri.encodeComponent(texto)}';
    if (!kIsWeb && await _canal.invokeMethod<bool>('mensaje', {'url': url}) == true) return true;
    return launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  }

  /// Abre el chat con el PDF adjunto. Falso si no hay WhatsApp o se canceló.
  Future<bool> pdf(String nombre, Uint8List bytes, {required String numero, String texto = ''}) async {
    if (!kIsWeb) return await _canal.invokeMethod<bool>('pdf', {'nombre': nombreArchivo(nombre), 'bytes': bytes, 'numero': numero, 'texto': texto}) ?? false;
    final r = await SharePlus.instance.share(ShareParams(files: [_x(nombre, bytes)], fileNameOverrides: [nombreArchivo(nombre)]));
    return r.status != ShareResultStatus.dismissed;
  }
}
