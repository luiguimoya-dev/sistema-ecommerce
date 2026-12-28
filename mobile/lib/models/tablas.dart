import 'package:drift/drift.dart';

import 'tipos.dart';

// Tablas de la app, definidas con el ORM Drift.
//
// Para que los datos se puedan llevar a otro sistema:
//  - los id son texto y únicos en cualquier equipo (no números que se repiten),
//  - el dinero son enteros en bolivianos, igual que en la tienda,
//  - las fechas son texto ISO-8601 y las opciones se guardan por su nombre.

mixin Base on Table {
  TextColumn get id => text()();
  DateTimeColumn get actualizado => dateTime().withDefault(currentDateAndTime)();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('Componente')
class Componentes extends Table with Base {
  @override
  String get tableName => 'componentes';
  TextColumn get tipo => textEnum<TipoParte>()();
  TextColumn get nombre => text()();
  TextColumn get detalle => text().withDefault(const Constant(''))();

  /// Vacío = todavía sin precio (la app lo pregunta al elegirlo)
  IntColumn get precio => integer().nullable()();

  /// Datos para avisar si dos partes no son compatibles
  TextColumn get zocalo => text().nullable()();
  TextColumn get tipoRam => text().nullable()();

  /// Foto subida en el panel. Sin ella se usa la que trae la app
  TextColumn get imagen => text().nullable()();
  BoolColumn get activo => boolean().withDefault(const Constant(true))();
}

/// Equipos armados de la tienda, con un precio por todo el conjunto
@DataClassName('Equipo')
class Equipos extends Table with Base {
  @override
  String get tableName => 'equipos';
  TextColumn get nombre => text()();
  IntColumn get precio => integer()();
  IntColumn get garantiaMeses => integer().withDefault(const Constant(36))();
  IntColumn get orden => integer().withDefault(const Constant(0))();
  BoolColumn get activo => boolean().withDefault(const Constant(true))();
}

@DataClassName('EquipoParte')
class EquipoPartes extends Table {
  @override
  String get tableName => 'equipo_partes';
  TextColumn get equipoId => text().references(Equipos, #id, onDelete: KeyAction.cascade)();
  TextColumn get componenteId => text().references(Componentes, #id, onDelete: KeyAction.cascade)();

  @override
  Set<Column> get primaryKey => {equipoId, componenteId};
}

/// Copia de los productos de la tienda (laptops, tablets, accesorios…), para cotizar aunque no haya internet.
/// La tabla conserva su primer nombre para no perder datos al actualizar la app.
@DataClassName('Laptop')
class Laptops extends Table with Base {
  @override
  String get tableName => 'laptops';
  TextColumn get categoria => text().withDefault(const Constant('laptops'))();
  TextColumn get slug => text()();
  TextColumn get marca => text()();
  TextColumn get nombre => text()();
  IntColumn get precio => integer()();
  IntColumn get precioAntes => integer().nullable()();
  IntColumn get stock => integer().withDefault(const Constant(0))();
  TextColumn get imagen => text().nullable()();

  /// Especificaciones en JSON, igual que en la tienda
  TextColumn get specs => text().withDefault(const Constant('{}'))();
}

@DataClassName('Programa')
class Programas extends Table with Base {
  @override
  String get tableName => 'programas';
  TextColumn get nombre => text()();
  TextColumn get categoria => text()();
  TextColumn get descripcion => text()();
  IntColumn get orden => integer().withDefault(const Constant(0))();
  BoolColumn get activo => boolean().withDefault(const Constant(true))();
}

@DataClassName('Cotizacion')
class Cotizaciones extends Table with Base {
  @override
  String get tableName => 'cotizaciones';
  IntColumn get numero => integer()();
  TextColumn get tipo => textEnum<TipoCotizacion>()();
  TextColumn get estado => textEnum<EstadoCotizacion>()();
  TextColumn get cliente => text().withDefault(const Constant(''))();
  TextColumn get telefono => text().withDefault(const Constant(''))();
  TextColumn get vendedor => text().withDefault(const Constant(''))();

  /// Tienda o sucursal desde la que se cotiza
  TextColumn get tienda => text().withDefault(const Constant(''))();

  /// Equipo del que se partió y su precio (0 si se armó desde cero)
  TextColumn get equipoNombre => text().withDefault(const Constant(''))();
  IntColumn get precioBase => integer().withDefault(const Constant(0))();

  /// Cuántas PC iguales pide el cliente
  IntColumn get cantidad => integer().withDefault(const Constant(1))();
  IntColumn get descuento => integer().withDefault(const Constant(0))();
  IntColumn get total => integer()();
  IntColumn get validezDias => integer().withDefault(const Constant(7))();
  IntColumn get garantiaMeses => integer()();
  BoolColumn get mostrarPrecios => boolean().withDefault(const Constant(false))();
  BoolColumn get incluirProgramas => boolean().withDefault(const Constant(false))();
  TextColumn get notas => text().withDefault(const Constant(''))();
  DateTimeColumn get creada => dateTime()();

  /// Tiene cambios que todavía no llegaron a la página web
  BoolColumn get pendiente => boolean().withDefault(const Constant(true))();

  /// Eliminada aquí; la fila se queda hasta avisar a la página web
  BoolColumn get borrada => boolean().withDefault(const Constant(false))();

  /// Su número lo apartó la página web para este equipo
  BoolColumn get reservado => boolean().withDefault(const Constant(false))();
}

/// Cada renglón guarda una copia del nombre y del precio: si después cambia la lista,
/// las cotizaciones antiguas no se alteran.
@DataClassName('CotizacionItem')
class CotizacionItems extends Table {
  @override
  String get tableName => 'cotizacion_items';
  TextColumn get id => text()();
  TextColumn get cotizacionId => text().references(Cotizaciones, #id, onDelete: KeyAction.cascade)();
  IntColumn get orden => integer()();
  TextColumn get tipo => textEnum<TipoParte>()();
  TextColumn get nombre => text()();
  TextColumn get detalle => text().withDefault(const Constant(''))();

  /// Lo que suma (o resta) al total cada unidad
  IntColumn get precio => integer()();
  IntColumn get cantidad => integer().withDefault(const Constant(1))();

  /// Componente o laptop de origen
  TextColumn get origenId => text().nullable()();

  /// Parte del equipo base que ocupa (o cambió) este renglón
  TextColumn get incluidoId => text().nullable()();

  /// Parte del equipo base que el cliente no quiso
  BoolColumn get quitado => boolean().withDefault(const Constant(false))();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('Ajuste')
class Ajustes extends Table {
  @override
  String get tableName => 'ajustes';
  TextColumn get clave => text()();
  TextColumn get valor => text()();

  @override
  Set<Column> get primaryKey => {clave};
}
