import 'dart:convert';
import 'dart:math';

import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';

import '../services/panel.dart';
import 'borrador.dart';
import 'datos_iniciales.dart';
import 'tablas.dart';
import 'tipos.dart';

part 'base_datos.g.dart';

/// Id de texto, único en cualquier equipo (UUID v4)
String nuevoId() {
  final r = Random.secure();
  final b = List.generate(16, (_) => r.nextInt(256));
  b[6] = b[6] & 0x0f | 0x40;
  b[8] = b[8] & 0x3f | 0x80;
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}

@DriftDatabase(tables: [Componentes, Equipos, EquipoPartes, Laptops, Programas, Cotizaciones, CotizacionItems, Ajustes])
class BaseDatos extends _$BaseDatos {
  BaseDatos([QueryExecutor? e]) : super(e ?? driftDatabase(name: 'cotizador',
    // Solo para la versión web; los dos archivos están en web/
    web: DriftWebOptions(sqlite3Wasm: Uri.parse('sqlite3.wasm'), driftWorker: Uri.parse('drift_worker.js'))));

  @override
  int get schemaVersion => 4;

  @override
  MigrationStrategy get migration => MigrationStrategy(
    onCreate: (m) async {
      await m.createAll();
      await cargarDatosIniciales(this);
    },
    onUpgrade: (m, desde, _) async {
      if (desde < 2) {
        await m.addColumn(laptops, laptops.categoria);
        // Lo que ya estaba guardado queda pendiente, para que suba al panel
        await m.addColumn(cotizaciones, cotizaciones.pendiente);
        await m.addColumn(cotizaciones, cotizaciones.borrada);
        await m.addColumn(cotizaciones, cotizaciones.reservado);
      }
      if (desde < 3) await m.addColumn(componentes, componentes.imagen);
      if (desde < 4) await m.addColumn(cotizaciones, cotizaciones.tienda);
    },
    beforeOpen: (_) => customStatement('PRAGMA foreign_keys = ON'),
  );

  // ===== Ajustes =====
  Future<Map<String, String>> leerAjustes() async => {for (final a in await select(ajustes).get()) a.clave: a.valor};
  Future<void> guardarAjuste(String clave, String valor) =>
      into(ajustes).insertOnConflictUpdate(AjustesCompanion.insert(clave: clave, valor: valor));

  // ===== Lista de precios =====
  Stream<List<Componente>> verComponentes() =>
      (select(componentes)..where((c) => c.activo)..orderBy([(c) => OrderingTerm(expression: c.precio), (c) => OrderingTerm(expression: c.nombre)])).watch();
  Stream<List<Equipo>> verEquipos() =>
      (select(equipos)..where((e) => e.activo)..orderBy([(e) => OrderingTerm(expression: e.precio)])).watch();
  Stream<List<EquipoParte>> verPartes() => select(equipoPartes).watch();
  Stream<List<Laptop>> verLaptops() => (select(laptops)..orderBy([(l) => OrderingTerm(expression: l.precio)])).watch();
  Stream<List<Programa>> verProgramas() => (select(programas)..orderBy([(p) => OrderingTerm(expression: p.orden)])).watch();

  Future<void> guardarEquipo(EquiposCompanion e, Iterable<String> partes) => transaction(() async {
    await into(equipos).insertOnConflictUpdate(e);
    await (delete(equipoPartes)..where((p) => p.equipoId.equals(e.id.value))).go();
    await batch((b) => b.insertAll(equipoPartes, [
      for (final p in partes) EquipoPartesCompanion.insert(equipoId: e.id.value, componenteId: p),
    ]));
  });

  Future<void> reemplazarLaptops(List<LaptopsCompanion> nuevas) => transaction(() async {
    await delete(laptops).go();
    await batch((b) => b.insertAll(laptops, nuevas));
  });

  // ===== Cotizaciones =====
  Stream<List<Cotizacion>> verCotizaciones() =>
      (select(cotizaciones)..where((c) => c.borrada.not())..orderBy([(c) => OrderingTerm.desc(c.numero)])).watch();

  /// Guarda la cotización y sus renglones. La primera vez le da su número.
  Future<void> guardarCotizacion(Borrador b) => transaction(() async {
    var reservado = const Value<bool>.absent();
    if (b.id == null) {
      // Primero los números que apartó la página web: así dos vendedores no usan el mismo
      final apartados = await numerosReservados();
      if (apartados.isNotEmpty) {
        b.numero = apartados.removeAt(0);
        reservado = const Value(true);
        await guardarAjuste('numeros', jsonEncode(apartados));
      } else {
        final ultimo = cotizaciones.numero.max();
        final fila = await (selectOnly(cotizaciones)..addColumns([ultimo])).getSingle();
        b.numero = (fila.read(ultimo) ?? 0) + 1;
      }
      b
        ..id = nuevoId()
        ..creada = DateTime.now();
    }
    await into(cotizaciones).insertOnConflictUpdate(CotizacionesCompanion.insert(
      id: b.id!, actualizado: Value(await _ahora(b.id!)), pendiente: const Value(true), reservado: reservado, numero: b.numero!, tipo: b.tipo, estado: b.estado,
      cliente: Value(b.cliente), telefono: Value(b.telefono), vendedor: Value(b.vendedor), tienda: Value(b.tienda),
      equipoNombre: Value(b.equipoNombre), precioBase: Value(b.precioBase), cantidad: Value(b.cantidad),
      descuento: Value(b.descuento), total: b.total, validezDias: Value(b.validezDias), garantiaMeses: b.garantiaMeses,
      mostrarPrecios: Value(b.mostrarPrecios), incluirProgramas: Value(b.incluirProgramas), notas: Value(b.notas), creada: b.creada!,
    ));
    await (delete(cotizacionItems)..where((i) => i.cotizacionId.equals(b.id!))).go();
    await batch((x) => x.insertAll(cotizacionItems, [
      for (final (n, i) in b.items.indexed)
        CotizacionItemsCompanion.insert(
          id: nuevoId(), cotizacionId: b.id!, orden: n, tipo: i.tipo, nombre: i.nombre, detalle: Value(i.detalle),
          precio: i.precio, cantidad: Value(i.cantidad), origenId: Value(i.origenId), incluidoId: Value(i.incluidoId), quitado: Value(i.quitado),
        ),
    ]));
  });

  Future<Borrador> abrirCotizacion(Cotizacion c) async {
    final filas = await (select(cotizacionItems)..where((i) => i.cotizacionId.equals(c.id))..orderBy([(i) => OrderingTerm(expression: i.orden)])).get();
    final b = Borrador(tipo: c.tipo)
      ..id = c.id
      ..numero = c.numero
      ..creada = c.creada
      ..estado = c.estado
      ..cliente = c.cliente
      ..telefono = c.telefono
      ..vendedor = c.vendedor
      ..tienda = c.tienda
      ..notas = c.notas
      ..equipoNombre = c.equipoNombre
      ..precioBase = c.precioBase
      ..cantidad = c.cantidad
      ..descuento = c.descuento
      ..validezDias = c.validezDias
      ..garantiaMeses = c.garantiaMeses
      ..mostrarPrecios = c.mostrarPrecios
      ..incluirProgramas = c.incluirProgramas;
    b.items.addAll(filas.map((i) => ItemCotizado(
      tipo: i.tipo, nombre: i.nombre, detalle: i.detalle, precio: i.precio, cantidad: i.cantidad,
      origenId: i.origenId, incluidoId: i.incluidoId, quitado: i.quitado,
    )));
    return b;
  }

  Future<void> cambiarEstado(String id, EstadoCotizacion e) async => (update(cotizaciones)..where((c) => c.id.equals(id)))
      .write(CotizacionesCompanion(estado: Value(e), actualizado: Value(await _ahora(id)), pendiente: const Value(true)));

  /// Se borran sus datos y queda solo una marca, para que también se quite del panel
  Future<void> borrarCotizacion(String id) => transaction(() async {
    await (delete(cotizacionItems)..where((i) => i.cotizacionId.equals(id))).go();
    await (update(cotizaciones)..where((c) => c.id.equals(id))).write(CotizacionesCompanion(
      borrada: const Value(true), pendiente: const Value(true), actualizado: Value(await _ahora(id)),
      cliente: const Value(''), telefono: const Value(''), notas: const Value('')));
  });

  /// La hora del cambio siempre avanza, aunque el reloj de este equipo esté atrasado:
  /// un cambio hecho después no puede parecer más viejo que el que llegó del panel.
  Future<DateTime> _ahora(String id) async {
    final antes = (await cotizacion(id))?.actualizado.add(const Duration(milliseconds: 1));
    final ahora = DateTime.now();
    return antes != null && antes.isAfter(ahora) ? antes : ahora;
  }

  // ===== Página web =====
  Future<Cotizacion?> cotizacion(String id) => (select(cotizaciones)..where((c) => c.id.equals(id))).getSingleOrNull();
  Future<List<CotizacionItem>> itemsDe(String id) =>
      (select(cotizacionItems)..where((i) => i.cotizacionId.equals(id))..orderBy([(i) => OrderingTerm(expression: i.orden)])).get();
  Future<List<Cotizacion>> pendientes() => (select(cotizaciones)..where((c) => c.pendiente)..orderBy([(c) => OrderingTerm(expression: c.numero)])).get();

  /// Cambia cuando hay algo nuevo que enviar; vacío si no hay nada
  Stream<String> verPendientes() =>
      (select(cotizaciones)..where((c) => c.pendiente)).watch().map((x) => x.map((c) => '${c.id}${c.actualizado.microsecondsSinceEpoch}').join());
  Future<List<int>> numerosReservados() async => (jsonDecode((await leerAjustes())['numeros'] ?? '[]') as List).cast<int>();
  Future<void> borrarSincronizadas() => (delete(cotizaciones)..where((c) => c.pendiente.not())).go();

  Future<Map<String, Object?>> catalogoParaPanel() async => catalogoAJson(
    await (select(componentes)..where((c) => c.activo)).get(), await select(equipos).get(), await select(equipoPartes).get(), await select(programas).get());

  /// Guarda lo que respondió la página web. [enviadas] son las cotizaciones de este envío con la hora que tenían:
  /// si alguna cambió mientras viajaba, se conserva lo de aquí y se envía en la próxima vuelta.
  Future<void> recibir(Map<String, dynamic> r, Map<String, DateTime> enviadas) => transaction(() async {
    for (final j in (r['quotes'] as List).cast<Map<String, dynamic>>()) {
      final id = j['id'] as String;
      final aqui = await cotizacion(id);
      final enviada = enviadas[id];
      if (aqui != null && aqui.pendiente && !(enviada != null && aqui.actualizado.isAtSameMomentAs(enviada))) {
        await (update(cotizaciones)..where((c) => c.id.equals(id))).write(CotizacionesCompanion(numero: Value(j['number'])));
        continue;
      }
      if (j['deleted'] == true) {
        await (delete(cotizaciones)..where((c) => c.id.equals(id))).go();
        continue;
      }
      final (c, items) = cotizacionDeJson(j);
      await into(cotizaciones).insertOnConflictUpdate(c);
      await (delete(cotizacionItems)..where((i) => i.cotizacionId.equals(id))).go();
      await batch((b) => b.insertAll(cotizacionItems, items));
    }
    final nuevos = (r['numbers'] as List).cast<int>();
    if (nuevos.isNotEmpty) await guardarAjuste('numeros', jsonEncode([...await numerosReservados(), ...nuevos]));
  });

  /// La lista del panel reemplaza a la de este equipo. Las cotizaciones guardadas no cambian.
  Future<void> reemplazarCatalogo(Map<String, dynamic> j) => transaction(() async {
    await delete(equipoPartes).go();
    await delete(equipos).go();
    await delete(componentes).go();
    await delete(programas).go();
    final conocidos = <String>{};
    await batch((b) {
      for (final c in j['components'] as List) {
        final tipo = TipoParte.values.asNameMap()[c['type']];
        if (tipo == null) continue;
        conocidos.add(c['id']);
        b.insert(componentes, ComponentesCompanion.insert(
          id: c['id'], tipo: tipo, nombre: c['name'], detalle: Value(c['detail']), precio: Value(c['price']), zocalo: Value(c['socket']), tipoRam: Value(c['ramType']),
          imagen: Value(c['image'] == null ? null : Uri.parse('${ServicioPanel.base}/').resolve(c['image']).toString())));
      }
      for (final (n, e) in (j['builds'] as List).indexed) {
        b.insert(equipos, EquiposCompanion.insert(id: e['id'], nombre: e['name'], precio: e['price'], garantiaMeses: Value(e['warrantyMonths']), orden: Value(n)));
        for (final p in (e['partIds'] as List).cast<String>().where(conocidos.contains)) {
          b.insert(equipoPartes, EquipoPartesCompanion.insert(equipoId: e['id'], componenteId: p));
        }
      }
      for (final (n, p) in (j['programs'] as List).indexed) {
        b.insert(programas, ProgramasCompanion.insert(
          id: p['id'], nombre: p['name'], categoria: p['category'], descripcion: p['description'], orden: Value(n), activo: Value(p['active'])));
      }
    });
  });

  // ===== Copia de seguridad (JSON que puede leer cualquier sistema) =====
  /// Las tablas "padre" van primero para poder restaurarlas en orden
  List<TableInfo> get _respaldo => [componentes, equipos, equipoPartes, programas, cotizaciones, cotizacionItems];

  // Las cotizaciones eliminadas no van en la copia
  String _consulta(TableInfo t) => 'SELECT * FROM ${t.actualTableName}${t == cotizaciones ? ' WHERE borrada = 0' : ''}';

  Future<String> exportar() async => const JsonEncoder.withIndent(' ').convert({
    'app': 'novatech-cotizador',
    'version': schemaVersion,
    'fecha': DateTime.now().toIso8601String(),
    'tablas': {
      for (final t in _respaldo) t.actualTableName: [for (final f in await customSelect(_consulta(t)).get()) f.data],
    },
  });

  /// Suma la copia a lo que ya hay: lo repetido se actualiza y nada se borra. Devuelve cuántas cotizaciones trajo.
  Future<int> importar(String texto) async {
    final datos = jsonDecode(texto);
    if (datos is! Map || datos['app'] != 'novatech-cotizador' || datos['tablas'] is! Map) {
      throw const FormatException('Ese archivo no es una copia del cotizador.');
    }
    if ((datos['version'] as int) > schemaVersion) throw const FormatException('La copia es de una versión más nueva de la app. Actualiza la app primero.');
    final tablas = datos['tablas'] as Map;
    List<Map> filasDe(TableInfo t) => ((tablas[t.actualTableName] ?? []) as List).cast<Map>();
    await transaction(() async {
      // Los números de cotización de otro celular pueden repetirse: a esas se les da uno nuevo
      final propias = {for (final c in await select(cotizaciones).get()) c.id: c.numero};
      var ultimo = propias.values.fold(0, max);
      for (final f in filasDe(cotizaciones)) {
        final n = f['numero'] as int;
        if (propias.containsKey(f['id'])) {
          f['numero'] = propias[f['id']];
        } else if (propias.containsValue(n)) {
          f['numero'] = ++ultimo;
        } else {
          ultimo = max(ultimo, n);
        }
        propias[f['id'] as String] = f['numero'] as int;
        // Lo traído también tiene que llegar al panel
        f['pendiente'] = 1;
        f['reservado'] = 0;
      }
      for (final f in filasDe(cotizaciones)) {
        await (delete(cotizacionItems)..where((i) => i.cotizacionId.equals(f['id'] as String))).go();
      }
      for (final f in filasDe(equipos)) {
        await (delete(equipoPartes)..where((i) => i.equipoId.equals(f['id'] as String))).go();
      }
      for (final t in _respaldo) {
        final permitidas = t.$columns.map((c) => c.name).toSet();
        final claves = t.$primaryKey.map((c) => c.name).toSet();
        for (final fila in filasDe(t)) {
          final cols = fila.keys.cast<String>().where(permitidas.contains).toList();
          final cambios = cols.where((c) => !claves.contains(c)).map((c) => '$c = excluded.$c').join(', ');
          await customStatement(
            'INSERT INTO ${t.actualTableName} (${cols.join(', ')}) VALUES (${cols.map((_) => '?').join(', ')}) '
            'ON CONFLICT (${claves.join(', ')}) DO ${cambios.isEmpty ? 'NOTHING' : 'UPDATE SET $cambios'}',
            [for (final c in cols) fila[c]],
          );
        }
      }
    });
    // Si los precios vienen del panel, se vuelven a bajar
    await guardarAjuste('versionCatalogo', '-1');
    markTablesUpdated(_respaldo);
    return filasDe(cotizaciones).length;
  }
}
