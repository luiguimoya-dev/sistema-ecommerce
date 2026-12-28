import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/base_datos.dart';
import '../models/borrador.dart';
import '../models/tipos.dart';
import '../services/formato.dart';

/// Cotizaciones guardadas
class HistorialControlador extends ChangeNotifier {
  HistorialControlador(this.db) {
    _sub = db.verCotizaciones().listen((x) {
      todas = x;
      notifyListeners();
    });
  }

  final BaseDatos db;
  late final StreamSubscription _sub;
  List<Cotizacion> todas = [];
  String _busqueda = '';
  EstadoCotizacion? filtro;

  List<Cotizacion> get visibles {
    final q = sinTildes(_busqueda.trim());
    return todas.where((c) =>
      (filtro == null || c.estado == filtro) &&
      (q.isEmpty || sinTildes('${c.cliente} ${c.telefono} ${c.vendedor} ${c.equipoNombre} cot-${c.numero.toString().padLeft(5, '0')}').contains(q))).toList();
  }

  void buscar(String q) {
    _busqueda = q;
    notifyListeners();
  }

  void filtrar(EstadoCotizacion? e) {
    filtro = e;
    notifyListeners();
  }

  Future<Borrador> abrir(Cotizacion c) => db.abrirCotizacion(c);
  Future<void> cambiarEstado(Cotizacion c, EstadoCotizacion e) => db.cambiarEstado(c.id, e);
  Future<void> borrar(Cotizacion c) => db.borrarCotizacion(c.id);

  @override
  void dispose() {
    _sub.cancel();
    super.dispose();
  }
}
