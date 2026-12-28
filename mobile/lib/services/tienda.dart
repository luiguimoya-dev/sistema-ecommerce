import 'dart:convert';

import 'package:drift/drift.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;

import 'package:material_ui/material_ui.dart' show IconData, Icons;

import '../models/base_datos.dart';
import '../models/tipos.dart';

/// Datos de contacto que van en el PDF. Se leen de la configuración de la tienda en línea.
class DatosTienda {
  const DatosTienda({
    this.nombre = 'NovaTech', this.lema = 'Tecnología que rinde. Garantía que respalda.', this.whatsapp = '59163635315',
    this.direccion = 'Zona Villa Dolores, Calle 4 Nro. 38, Galería Nuevo Megacentro, Local 1', this.ciudad = 'El Alto - La Paz',
    this.horario = 'Lunes a sábado de 9:00 a 20:30', this.garantiaMeses = 12, this.codigoPais = '591',
    this.mapa = 'https://maps.app.goo.gl/KH2CvhvrqXWm1GgVA',
  });

  factory DatosTienda.deJson(Map<String, dynamic> j) {
    const d = DatosTienda();
    return DatosTienda(
      nombre: j['name'] ?? d.nombre, lema: j['tagline'] ?? d.lema, whatsapp: j['whatsapp'] ?? d.whatsapp,
      direccion: j['address'] ?? d.direccion, ciudad: j['city'] ?? d.ciudad, horario: j['hours'] ?? d.horario,
      garantiaMeses: j['warrantyMonths'] ?? d.garantiaMeses, codigoPais: j['phoneCountryCode'] ?? d.codigoPais,
      mapa: j['mapsUrl'] ?? d.mapa,
    );
  }

  final String nombre, lema, whatsapp, direccion, ciudad, horario, codigoPais, mapa;
  final int garantiaMeses;

  /// 63635315 en lugar de 59163635315
  String get telefonoLocal => whatsapp.startsWith(codigoPais) ? whatsapp.substring(codigoPais.length) : whatsapp;
}

/// Lee la tienda en línea por su API pública. Solo consulta: nunca cambia nada en la tienda.
class ServicioTienda {
  ServicioTienda([http.Client? c]) : _http = c ?? http.Client();
  final http.Client _http;

  /// Para probar con otra tienda: flutter build … --dart-define=TIENDA=http://localhost:3334
  /// La versión web vive en la misma tienda.
  static const _url = String.fromEnvironment('TIENDA', defaultValue: 'https://sistema-ecommerce-production.up.railway.app');
  static final urlInicial = kIsWeb && !const bool.hasEnvironment('TIENDA') ? Uri.base.origin : _url;

  Future<Map<String, dynamic>> _leer(String url) async {
    final r = await _http.get(Uri.parse(url)).timeout(const Duration(seconds: 20));
    if (r.statusCode != 200) throw Exception('La tienda respondió ${r.statusCode}');
    return jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> configuracion(String base) => _leer('$base/api/settings');

  /// Todo lo publicado en la tienda. Va por id: si algo cambia de página mientras se lee, no se repite.
  Future<List<LaptopsCompanion>> productos(String base) async {
    final out = <String, LaptopsCompanion>{};
    for (var pagina = 1; ; pagina++) {
      final j = await _leer('$base/api/products?sort=newest&pageSize=100&page=$pagina');
      final items = j['items'] as List;
      for (final p in items) {
        final fotos = (p['images'] ?? []) as List;
        out[p['id']] = LaptopsCompanion.insert(
          id: p['id'], categoria: Value(p['category'] ?? 'laptops'), slug: p['slug'], marca: p['brand'], nombre: p['name'], precio: p['price'],
          precioAntes: Value(p['compareAtPrice']), stock: Value(p['stock'] ?? 0),
          imagen: Value(fotos.isEmpty ? null : Uri.parse('$base/').resolve(fotos.first).toString()),
          specs: Value(jsonEncode(p['specs'] ?? {})),
        );
      }
      if (items.length < 100) return out.values.toList();
    }
  }

  Future<Uint8List?> foto(String url) async {
    try {
      final r = await _http.get(Uri.parse(url)).timeout(const Duration(seconds: 10));
      return r.statusCode == 200 ? r.bodyBytes : null;
    } catch (_) {
      return null; // sin internet el PDF sale sin la foto
    }
  }
}

extension DatosLaptop on Laptop {
  Map<String, String> get datos => (jsonDecode(specs) as Map).map((k, v) => MapEntry('$k', '$v'));
  IconData get icono => categoriasTienda[categoria]?.$2 ?? Icons.inventory_2_outlined;
  String get nombreCompleto => nombre.toLowerCase().startsWith(marca.toLowerCase()) ? nombre : '$marca $nombre';

  /// "Intel Core 5 210H · 8 GB DDR5 · 512 GB SSD NVMe · …"
  String get resumen {
    final d = datos;
    if (categoria != 'laptops') return d.entries.where((e) => e.key != 'En la caja').map((e) => e.value).take(6).join(' · ');
    final ram = [d['Memoria RAM'], d['Tipo de RAM']].nonNulls.join(' ');
    return [d['Procesador'], ram, d['Almacenamiento'], d['Tarjeta gráfica'], d['Pantalla'], d['Sistema operativo']]
        .nonNulls.where((x) => x.trim().isNotEmpty).join(' · ');
  }
}
