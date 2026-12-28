import 'dart:convert';

import 'package:drift/drift.dart';
import 'package:http/http.dart' as http;

import '../models/base_datos.dart';
import '../models/tipos.dart';
import 'tienda.dart';

/// Lo que responde la tienda cuando algo no sale bien, listo para mostrarlo
class ErrorPanel implements Exception {
  const ErrorPanel(this.mensaje, this.codigo);
  final String mensaje;
  final int codigo;
  bool get sinAcceso => codigo == 401;
  @override
  String toString() => mensaje;
}

/// Parte privada de la tienda: ingreso del vendedor, cotizaciones y lista de precios de PC
class ServicioPanel {
  ServicioPanel([http.Client? c]) : _http = c ?? http.Client();
  final http.Client _http;
  static final base = ServicioTienda.urlInicial;

  Future<Map<String, dynamic>> _enviar(String ruta, Object cuerpo, [String? token]) async {
    final http.Response r;
    try {
      r = await _http.post(Uri.parse('$base/api/app/$ruta'),
        headers: {'Content-Type': 'application/json', if (token != null) 'Authorization': 'Bearer $token'}, body: jsonEncode(cuerpo)).timeout(const Duration(seconds: 30));
    } catch (_) {
      throw const ErrorPanel('No se pudo conectar con la página web. Revisa tu internet.', 0);
    }
    Object? j;
    try {
      j = jsonDecode(utf8.decode(r.bodyBytes));
    } on FormatException {
      j = null;
    }
    if (r.statusCode == 200 && j is Map<String, dynamic>) return j;
    final texto = switch (r.statusCode) {
      404 => 'La página web todavía no tiene esta función. Falta publicar su nueva versión.',
      429 => 'Demasiados intentos. Espera unos minutos.',
      < 500 when j is Map && j['error'] is String => j['error'] as String,
      _ => 'La página web no respondió bien. Inténtalo en un momento.',
    };
    throw ErrorPanel(texto, r.statusCode);
  }

  Future<Map<String, dynamic>> entrar(String usuario, String clave) => _enviar('login', {'usuario': usuario, 'password': clave});
  Future<Map<String, dynamic>> sincronizar(String token, Map<String, Object?> cuerpo) => _enviar('sync', cuerpo, token);
  Future<void> enviarCatalogo(String token, Map<String, Object?> cuerpo) => _enviar('catalog/merge', cuerpo, token);
}

String _corto(String s, int n) => s.length <= n ? s : s.substring(0, n);

Map<String, Object?> cotizacionAJson(Cotizacion c, List<CotizacionItem> items) => {
  'id': c.id, 'number': c.numero, 'reserved': c.reservado, 'type': c.tipo.name, 'status': c.estado.name,
  'sellerName': _corto(c.vendedor, 80), 'storeName': _corto(c.tienda, 80), 'customerName': _corto(c.cliente, 120), 'phone': _corto(c.telefono, 40), 'buildName': _corto(c.equipoNombre, 80),
  'basePrice': c.precioBase, 'quantity': c.cantidad, 'discount': c.descuento, 'validDays': c.validezDias, 'warrantyMonths': c.garantiaMeses,
  'showPrices': c.mostrarPrecios, 'includePrograms': c.incluirProgramas, 'notes': _corto(c.notas, 1000),
  'createdAt': c.creada.toUtc().toIso8601String(), 'updatedAt': c.actualizado.toUtc().toIso8601String(), 'deleted': c.borrada,
  'items': [
    for (final i in items) {
      'type': i.tipo.name, 'name': _corto(i.nombre, 160), 'detail': _corto(i.detalle, 400), 'price': i.precio, 'quantity': i.cantidad,
      'originId': i.origenId, 'includedId': i.incluidoId, 'removed': i.quitado,
    },
  ],
};

/// Cotización que llega de la tienda. Ya está al día, así que no queda pendiente de enviar.
(CotizacionesCompanion, List<CotizacionItemsCompanion>) cotizacionDeJson(Map<String, dynamic> j) => (
  CotizacionesCompanion.insert(
    id: j['id'], numero: j['number'], tipo: TipoCotizacion.values.byName(j['type']), estado: EstadoCotizacion.values.byName(j['status']),
    cliente: Value(j['customerName']), telefono: Value(j['phone']), vendedor: Value(j['sellerName']), tienda: Value(j['storeName'] ?? ''), equipoNombre: Value(j['buildName']),
    precioBase: Value(j['basePrice']), cantidad: Value(j['quantity']), descuento: Value(j['discount']), total: j['total'],
    validezDias: Value(j['validDays']), garantiaMeses: j['warrantyMonths'], mostrarPrecios: Value(j['showPrices']), incluirProgramas: Value(j['includePrograms']),
    notas: Value(j['notes']), creada: DateTime.parse(j['createdAt']).toLocal(), actualizado: Value(DateTime.parse(j['updatedAt']).toLocal()),
    pendiente: const Value(false), borrada: const Value(false),
  ),
  [
    for (final (n, i) in (j['items'] as List).indexed) CotizacionItemsCompanion.insert(
      id: nuevoId(), cotizacionId: j['id'], orden: n, tipo: TipoParte.values.byName(i['type']), nombre: i['name'], detalle: Value(i['detail']),
      precio: i['price'], cantidad: Value(i['quantity']), origenId: Value(i['originId']), incluidoId: Value(i['includedId']), quitado: Value(i['removed'])),
  ],
);

Map<String, Object?> catalogoAJson(List<Componente> componentes, List<Equipo> equipos, List<EquipoParte> partes, List<Programa> programas) => {
  'components': [
    for (final c in componentes) {
      'id': c.id, 'type': c.tipo.name, 'name': _corto(c.nombre, 80), 'detail': _corto(c.detalle, 120), 'price': c.precio, 'socket': c.zocalo, 'ramType': c.tipoRam,
    },
  ],
  'builds': [
    for (final e in equipos) {
      'id': e.id, 'name': _corto(e.nombre, 80), 'price': e.precio, 'warrantyMonths': e.garantiaMeses,
      'partIds': [for (final p in partes) if (p.equipoId == e.id) p.componenteId],
    },
  ],
  'programs': [
    for (final p in programas) {
      'id': p.id, 'name': _corto(p.nombre, 60), 'category': _corto(p.categoria, 40), 'description': _corto(p.descripcion, 120), 'active': p.activo,
    },
  ],
};
