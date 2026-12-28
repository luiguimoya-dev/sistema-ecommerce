import 'dart:async';

import 'package:drift/drift.dart' show Value;
import 'package:flutter/foundation.dart';

import '../models/base_datos.dart';
import '../models/tipos.dart';

/// Lista de precios: componentes, equipos base, laptops y programas
class CatalogoControlador extends ChangeNotifier {
  CatalogoControlador(this.db) {
    void ver<T>(Stream<List<T>> s, void Function(List<T>) poner) => _subs.add(s.listen((x) {
      poner(x);
      notifyListeners();
    }));
    ver(db.verComponentes(), (x) => componentes = x);
    ver(db.verEquipos(), (x) => equipos = x);
    ver(db.verPartes(), (x) => _partes = x);
    ver(db.verLaptops(), (x) => laptops = x);
    ver(db.verProgramas(), (x) => programas = x);
  }

  final BaseDatos db;
  final _subs = <StreamSubscription>[];
  List<Componente> componentes = [];
  List<Equipo> equipos = [];
  List<Laptop> laptops = [];
  List<Programa> programas = [];
  List<EquipoParte> _partes = [];

  List<Componente> deTipo(TipoParte t) => componentes.where((c) => c.tipo == t).toList()..sort((a, b) {
    // Con precio primero, de menor a mayor. Sin precio, por nombre y contando números: 8 GB antes que 16 GB
    if (a.precio != b.precio) return (a.precio ?? 1000000000000).compareTo(b.precio ?? 1000000000000);
    return _orden(a.nombre).compareTo(_orden(b.nombre));
  });
  static String _orden(String s) => (s.contains('TB') ? '~' : '') + s.replaceAllMapped(RegExp(r'\d+'), (m) => m[0]!.padLeft(6, '0'));
  Componente? componente(String? id) => id == null ? null : componentes.where((c) => c.id == id).firstOrNull;
  List<Programa> get programasActivos => programas.where((p) => p.activo).toList();

  /// Partes de un equipo, en el orden de la hoja de cotización
  List<Componente> partesDe(Equipo e) =>
      _partes.where((p) => p.equipoId == e.id).map((p) => componente(p.componenteId)).nonNulls.toList()
        ..sort((a, b) => a.tipo.index.compareTo(b.tipo.index));

  Future<Componente> guardarComponente({
    String? id, required TipoParte tipo, required String nombre, String detalle = '', int? precio, String? zocalo, String? tipoRam,
  }) async {
    final idFinal = id ?? nuevoId();
    await db.into(db.componentes).insertOnConflictUpdate(ComponentesCompanion.insert(
      id: idFinal, tipo: tipo, nombre: nombre.trim(), detalle: Value(detalle.trim()), precio: Value(precio),
      zocalo: Value(zocalo), tipoRam: Value(tipoRam), actualizado: Value(DateTime.now()),
    ));
    return (db.select(db.componentes)..where((c) => c.id.equals(idFinal))).getSingle();
  }

  Future<void> ponerPrecio(String id, int precio) => (db.update(db.componentes)..where((c) => c.id.equals(id)))
      .write(ComponentesCompanion(precio: Value(precio), actualizado: Value(DateTime.now())));

  /// Se oculta en lugar de borrarse, para no dejar huecos en los equipos que lo usan
  Future<void> quitarComponente(String id) =>
      (db.update(db.componentes)..where((c) => c.id.equals(id))).write(const ComponentesCompanion(activo: Value(false)));

  List<Equipo> equiposCon(String componenteId) {
    final ids = _partes.where((p) => p.componenteId == componenteId).map((p) => p.equipoId).toSet();
    return equipos.where((e) => ids.contains(e.id)).toList();
  }

  Future<void> guardarEquipo({String? id, required String nombre, required int precio, required int garantiaMeses, required Iterable<String> partes}) =>
      db.guardarEquipo(
        EquiposCompanion.insert(id: id ?? nuevoId(), nombre: nombre.trim(), precio: precio, garantiaMeses: Value(garantiaMeses), actualizado: Value(DateTime.now())),
        partes,
      );
  Future<void> quitarEquipo(String id) => (db.delete(db.equipos)..where((e) => e.id.equals(id))).go();

  Future<void> guardarPrograma({String? id, required String nombre, required String categoria, required String descripcion}) async {
    final datos = ProgramasCompanion(
      id: Value(id ?? nuevoId()), nombre: Value(nombre.trim()), categoria: Value(categoria), descripcion: Value(descripcion.trim()),
      actualizado: Value(DateTime.now()), orden: id == null ? Value(programas.length) : const Value.absent(),
    );
    if (id == null) {
      await db.into(db.programas).insert(datos);
    } else {
      await (db.update(db.programas)..where((p) => p.id.equals(id))).write(datos);
    }
  }

  Future<void> activarPrograma(String id, bool activo) =>
      (db.update(db.programas)..where((p) => p.id.equals(id))).write(ProgramasCompanion(activo: Value(activo)));
  Future<void> borrarPrograma(String id) => (db.delete(db.programas)..where((p) => p.id.equals(id))).go();

  @override
  void dispose() {
    for (final s in _subs) {
      s.cancel();
    }
    super.dispose();
  }
}
