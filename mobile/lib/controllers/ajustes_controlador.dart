import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../models/base_datos.dart';
import '../services/tienda.dart';

/// Datos del vendedor, de la tienda y actualización de sus productos
class AjustesControlador extends ChangeNotifier {
  AjustesControlador(this.db, this.servicio);
  final BaseDatos db;
  final ServicioTienda servicio;

  /// [sucursal] es la última tienda escrita en una cotización
  String vendedor = '', _sucursal = '';
  String get sucursal => _sucursal.isEmpty ? tienda.nombre : _sucursal;
  int validezDias = 7, garantiaPcMeses = 36;
  DatosTienda tienda = const DatosTienda();
  DateTime? ultimaActualizacion;
  bool actualizando = false;

  Future<void> cargar() async {
    final a = await db.leerAjustes();
    vendedor = a['vendedor'] ?? '';
    _sucursal = a['sucursal'] ?? '';
    validezDias = int.tryParse(a['validezDias'] ?? '') ?? 7;
    garantiaPcMeses = int.tryParse(a['garantiaPcMeses'] ?? '') ?? 36;
    ultimaActualizacion = DateTime.tryParse(a['ultimaActualizacion'] ?? '');
    if (a['tienda'] != null) tienda = DatosTienda.deJson(jsonDecode(a['tienda']!));
    notifyListeners();
  }

  Future<void> guardar({required String vendedor, required int validezDias, required int garantiaPcMeses}) async {
    this
      ..vendedor = vendedor.trim()
      ..validezDias = validezDias
      ..garantiaPcMeses = garantiaPcMeses;
    await db.guardarAjuste('vendedor', this.vendedor);
    await db.guardarAjuste('validezDias', '$validezDias');
    await db.guardarAjuste('garantiaPcMeses', '$garantiaPcMeses');
    notifyListeners();
  }

  /// Quien cotiza y su tienda quedan puestos para la próxima cotización
  Future<void> recordarCotizador(String nombre, String sucursal) async {
    if (nombre.isNotEmpty && nombre != vendedor) await db.guardarAjuste('vendedor', vendedor = nombre);
    if (sucursal.isNotEmpty && sucursal != this.sucursal) await db.guardarAjuste('sucursal', _sucursal = sucursal);
    notifyListeners();
  }

  /// Trae productos, precios y datos de contacto. Devuelve un mensaje si algo falló.
  Future<String?> actualizarTienda() async {
    if (actualizando) return null;
    actualizando = true;
    notifyListeners();
    try {
      final base = ServicioTienda.urlInicial;
      final config = await servicio.configuracion(base);
      final productos = await servicio.productos(base);
      tienda = DatosTienda.deJson(config);
      await db.guardarAjuste('tienda', jsonEncode(config));
      if (productos.isNotEmpty) await db.reemplazarLaptops(productos);
      ultimaActualizacion = DateTime.now();
      await db.guardarAjuste('ultimaActualizacion', ultimaActualizacion!.toIso8601String());
      return null;
    } catch (e) {
      debugPrint('No se pudo leer la tienda: $e');
      return 'No se pudo conectar con la tienda. Revisa tu internet; puedes seguir cotizando con los últimos precios guardados.';
    } finally {
      actualizando = false;
      notifyListeners();
    }
  }
}
