// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'base_datos.dart';

// ignore_for_file: type=lint
class $ComponentesTable extends Componentes
    with TableInfo<$ComponentesTable, Componente> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ComponentesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _actualizadoMeta = const VerificationMeta(
    'actualizado',
  );
  @override
  late final GeneratedColumn<DateTime> actualizado = GeneratedColumn<DateTime>(
    'actualizado',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
    defaultValue: currentDateAndTime,
  );
  @override
  late final GeneratedColumnWithTypeConverter<TipoParte, String> tipo =
      GeneratedColumn<String>(
        'tipo',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<TipoParte>($ComponentesTable.$convertertipo);
  static const VerificationMeta _nombreMeta = const VerificationMeta('nombre');
  @override
  late final GeneratedColumn<String> nombre = GeneratedColumn<String>(
    'nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _detalleMeta = const VerificationMeta(
    'detalle',
  );
  @override
  late final GeneratedColumn<String> detalle = GeneratedColumn<String>(
    'detalle',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _precioMeta = const VerificationMeta('precio');
  @override
  late final GeneratedColumn<int> precio = GeneratedColumn<int>(
    'precio',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _zocaloMeta = const VerificationMeta('zocalo');
  @override
  late final GeneratedColumn<String> zocalo = GeneratedColumn<String>(
    'zocalo',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _tipoRamMeta = const VerificationMeta(
    'tipoRam',
  );
  @override
  late final GeneratedColumn<String> tipoRam = GeneratedColumn<String>(
    'tipo_ram',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _imagenMeta = const VerificationMeta('imagen');
  @override
  late final GeneratedColumn<String> imagen = GeneratedColumn<String>(
    'imagen',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _activoMeta = const VerificationMeta('activo');
  @override
  late final GeneratedColumn<bool> activo = GeneratedColumn<bool>(
    'activo',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("activo" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    actualizado,
    tipo,
    nombre,
    detalle,
    precio,
    zocalo,
    tipoRam,
    imagen,
    activo,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'componentes';
  @override
  VerificationContext validateIntegrity(
    Insertable<Componente> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('actualizado')) {
      context.handle(
        _actualizadoMeta,
        actualizado.isAcceptableOrUnknown(
          data['actualizado']!,
          _actualizadoMeta,
        ),
      );
    }
    if (data.containsKey('nombre')) {
      context.handle(
        _nombreMeta,
        nombre.isAcceptableOrUnknown(data['nombre']!, _nombreMeta),
      );
    } else if (isInserting) {
      context.missing(_nombreMeta);
    }
    if (data.containsKey('detalle')) {
      context.handle(
        _detalleMeta,
        detalle.isAcceptableOrUnknown(data['detalle']!, _detalleMeta),
      );
    }
    if (data.containsKey('precio')) {
      context.handle(
        _precioMeta,
        precio.isAcceptableOrUnknown(data['precio']!, _precioMeta),
      );
    }
    if (data.containsKey('zocalo')) {
      context.handle(
        _zocaloMeta,
        zocalo.isAcceptableOrUnknown(data['zocalo']!, _zocaloMeta),
      );
    }
    if (data.containsKey('tipo_ram')) {
      context.handle(
        _tipoRamMeta,
        tipoRam.isAcceptableOrUnknown(data['tipo_ram']!, _tipoRamMeta),
      );
    }
    if (data.containsKey('imagen')) {
      context.handle(
        _imagenMeta,
        imagen.isAcceptableOrUnknown(data['imagen']!, _imagenMeta),
      );
    }
    if (data.containsKey('activo')) {
      context.handle(
        _activoMeta,
        activo.isAcceptableOrUnknown(data['activo']!, _activoMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Componente map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Componente(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      actualizado: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}actualizado'],
      )!,
      tipo: $ComponentesTable.$convertertipo.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}tipo'],
        )!,
      ),
      nombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nombre'],
      )!,
      detalle: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}detalle'],
      )!,
      precio: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio'],
      ),
      zocalo: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}zocalo'],
      ),
      tipoRam: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tipo_ram'],
      ),
      imagen: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}imagen'],
      ),
      activo: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}activo'],
      )!,
    );
  }

  @override
  $ComponentesTable createAlias(String alias) {
    return $ComponentesTable(attachedDatabase, alias);
  }

  static JsonTypeConverter2<TipoParte, String, String> $convertertipo =
      const EnumNameConverter<TipoParte>(TipoParte.values);
}

class Componente extends DataClass implements Insertable<Componente> {
  final String id;
  final DateTime actualizado;
  final TipoParte tipo;
  final String nombre;
  final String detalle;

  /// Vacío = todavía sin precio (la app lo pregunta al elegirlo)
  final int? precio;

  /// Datos para avisar si dos partes no son compatibles
  final String? zocalo;
  final String? tipoRam;

  /// Foto subida en el panel. Sin ella se usa la que trae la app
  final String? imagen;
  final bool activo;
  const Componente({
    required this.id,
    required this.actualizado,
    required this.tipo,
    required this.nombre,
    required this.detalle,
    this.precio,
    this.zocalo,
    this.tipoRam,
    this.imagen,
    required this.activo,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['actualizado'] = Variable<DateTime>(actualizado);
    {
      map['tipo'] = Variable<String>(
        $ComponentesTable.$convertertipo.toSql(tipo),
      );
    }
    map['nombre'] = Variable<String>(nombre);
    map['detalle'] = Variable<String>(detalle);
    if (!nullToAbsent || precio != null) {
      map['precio'] = Variable<int>(precio);
    }
    if (!nullToAbsent || zocalo != null) {
      map['zocalo'] = Variable<String>(zocalo);
    }
    if (!nullToAbsent || tipoRam != null) {
      map['tipo_ram'] = Variable<String>(tipoRam);
    }
    if (!nullToAbsent || imagen != null) {
      map['imagen'] = Variable<String>(imagen);
    }
    map['activo'] = Variable<bool>(activo);
    return map;
  }

  ComponentesCompanion toCompanion(bool nullToAbsent) {
    return ComponentesCompanion(
      id: Value(id),
      actualizado: Value(actualizado),
      tipo: Value(tipo),
      nombre: Value(nombre),
      detalle: Value(detalle),
      precio: precio == null && nullToAbsent
          ? const Value.absent()
          : Value(precio),
      zocalo: zocalo == null && nullToAbsent
          ? const Value.absent()
          : Value(zocalo),
      tipoRam: tipoRam == null && nullToAbsent
          ? const Value.absent()
          : Value(tipoRam),
      imagen: imagen == null && nullToAbsent
          ? const Value.absent()
          : Value(imagen),
      activo: Value(activo),
    );
  }

  factory Componente.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Componente(
      id: serializer.fromJson<String>(json['id']),
      actualizado: serializer.fromJson<DateTime>(json['actualizado']),
      tipo: $ComponentesTable.$convertertipo.fromJson(
        serializer.fromJson<String>(json['tipo']),
      ),
      nombre: serializer.fromJson<String>(json['nombre']),
      detalle: serializer.fromJson<String>(json['detalle']),
      precio: serializer.fromJson<int?>(json['precio']),
      zocalo: serializer.fromJson<String?>(json['zocalo']),
      tipoRam: serializer.fromJson<String?>(json['tipoRam']),
      imagen: serializer.fromJson<String?>(json['imagen']),
      activo: serializer.fromJson<bool>(json['activo']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'actualizado': serializer.toJson<DateTime>(actualizado),
      'tipo': serializer.toJson<String>(
        $ComponentesTable.$convertertipo.toJson(tipo),
      ),
      'nombre': serializer.toJson<String>(nombre),
      'detalle': serializer.toJson<String>(detalle),
      'precio': serializer.toJson<int?>(precio),
      'zocalo': serializer.toJson<String?>(zocalo),
      'tipoRam': serializer.toJson<String?>(tipoRam),
      'imagen': serializer.toJson<String?>(imagen),
      'activo': serializer.toJson<bool>(activo),
    };
  }

  Componente copyWith({
    String? id,
    DateTime? actualizado,
    TipoParte? tipo,
    String? nombre,
    String? detalle,
    Value<int?> precio = const Value.absent(),
    Value<String?> zocalo = const Value.absent(),
    Value<String?> tipoRam = const Value.absent(),
    Value<String?> imagen = const Value.absent(),
    bool? activo,
  }) => Componente(
    id: id ?? this.id,
    actualizado: actualizado ?? this.actualizado,
    tipo: tipo ?? this.tipo,
    nombre: nombre ?? this.nombre,
    detalle: detalle ?? this.detalle,
    precio: precio.present ? precio.value : this.precio,
    zocalo: zocalo.present ? zocalo.value : this.zocalo,
    tipoRam: tipoRam.present ? tipoRam.value : this.tipoRam,
    imagen: imagen.present ? imagen.value : this.imagen,
    activo: activo ?? this.activo,
  );
  Componente copyWithCompanion(ComponentesCompanion data) {
    return Componente(
      id: data.id.present ? data.id.value : this.id,
      actualizado: data.actualizado.present
          ? data.actualizado.value
          : this.actualizado,
      tipo: data.tipo.present ? data.tipo.value : this.tipo,
      nombre: data.nombre.present ? data.nombre.value : this.nombre,
      detalle: data.detalle.present ? data.detalle.value : this.detalle,
      precio: data.precio.present ? data.precio.value : this.precio,
      zocalo: data.zocalo.present ? data.zocalo.value : this.zocalo,
      tipoRam: data.tipoRam.present ? data.tipoRam.value : this.tipoRam,
      imagen: data.imagen.present ? data.imagen.value : this.imagen,
      activo: data.activo.present ? data.activo.value : this.activo,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Componente(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('tipo: $tipo, ')
          ..write('nombre: $nombre, ')
          ..write('detalle: $detalle, ')
          ..write('precio: $precio, ')
          ..write('zocalo: $zocalo, ')
          ..write('tipoRam: $tipoRam, ')
          ..write('imagen: $imagen, ')
          ..write('activo: $activo')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    actualizado,
    tipo,
    nombre,
    detalle,
    precio,
    zocalo,
    tipoRam,
    imagen,
    activo,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Componente &&
          other.id == this.id &&
          other.actualizado == this.actualizado &&
          other.tipo == this.tipo &&
          other.nombre == this.nombre &&
          other.detalle == this.detalle &&
          other.precio == this.precio &&
          other.zocalo == this.zocalo &&
          other.tipoRam == this.tipoRam &&
          other.imagen == this.imagen &&
          other.activo == this.activo);
}

class ComponentesCompanion extends UpdateCompanion<Componente> {
  final Value<String> id;
  final Value<DateTime> actualizado;
  final Value<TipoParte> tipo;
  final Value<String> nombre;
  final Value<String> detalle;
  final Value<int?> precio;
  final Value<String?> zocalo;
  final Value<String?> tipoRam;
  final Value<String?> imagen;
  final Value<bool> activo;
  final Value<int> rowid;
  const ComponentesCompanion({
    this.id = const Value.absent(),
    this.actualizado = const Value.absent(),
    this.tipo = const Value.absent(),
    this.nombre = const Value.absent(),
    this.detalle = const Value.absent(),
    this.precio = const Value.absent(),
    this.zocalo = const Value.absent(),
    this.tipoRam = const Value.absent(),
    this.imagen = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ComponentesCompanion.insert({
    required String id,
    this.actualizado = const Value.absent(),
    required TipoParte tipo,
    required String nombre,
    this.detalle = const Value.absent(),
    this.precio = const Value.absent(),
    this.zocalo = const Value.absent(),
    this.tipoRam = const Value.absent(),
    this.imagen = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       tipo = Value(tipo),
       nombre = Value(nombre);
  static Insertable<Componente> custom({
    Expression<String>? id,
    Expression<DateTime>? actualizado,
    Expression<String>? tipo,
    Expression<String>? nombre,
    Expression<String>? detalle,
    Expression<int>? precio,
    Expression<String>? zocalo,
    Expression<String>? tipoRam,
    Expression<String>? imagen,
    Expression<bool>? activo,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (actualizado != null) 'actualizado': actualizado,
      if (tipo != null) 'tipo': tipo,
      if (nombre != null) 'nombre': nombre,
      if (detalle != null) 'detalle': detalle,
      if (precio != null) 'precio': precio,
      if (zocalo != null) 'zocalo': zocalo,
      if (tipoRam != null) 'tipo_ram': tipoRam,
      if (imagen != null) 'imagen': imagen,
      if (activo != null) 'activo': activo,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ComponentesCompanion copyWith({
    Value<String>? id,
    Value<DateTime>? actualizado,
    Value<TipoParte>? tipo,
    Value<String>? nombre,
    Value<String>? detalle,
    Value<int?>? precio,
    Value<String?>? zocalo,
    Value<String?>? tipoRam,
    Value<String?>? imagen,
    Value<bool>? activo,
    Value<int>? rowid,
  }) {
    return ComponentesCompanion(
      id: id ?? this.id,
      actualizado: actualizado ?? this.actualizado,
      tipo: tipo ?? this.tipo,
      nombre: nombre ?? this.nombre,
      detalle: detalle ?? this.detalle,
      precio: precio ?? this.precio,
      zocalo: zocalo ?? this.zocalo,
      tipoRam: tipoRam ?? this.tipoRam,
      imagen: imagen ?? this.imagen,
      activo: activo ?? this.activo,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (actualizado.present) {
      map['actualizado'] = Variable<DateTime>(actualizado.value);
    }
    if (tipo.present) {
      map['tipo'] = Variable<String>(
        $ComponentesTable.$convertertipo.toSql(tipo.value),
      );
    }
    if (nombre.present) {
      map['nombre'] = Variable<String>(nombre.value);
    }
    if (detalle.present) {
      map['detalle'] = Variable<String>(detalle.value);
    }
    if (precio.present) {
      map['precio'] = Variable<int>(precio.value);
    }
    if (zocalo.present) {
      map['zocalo'] = Variable<String>(zocalo.value);
    }
    if (tipoRam.present) {
      map['tipo_ram'] = Variable<String>(tipoRam.value);
    }
    if (imagen.present) {
      map['imagen'] = Variable<String>(imagen.value);
    }
    if (activo.present) {
      map['activo'] = Variable<bool>(activo.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ComponentesCompanion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('tipo: $tipo, ')
          ..write('nombre: $nombre, ')
          ..write('detalle: $detalle, ')
          ..write('precio: $precio, ')
          ..write('zocalo: $zocalo, ')
          ..write('tipoRam: $tipoRam, ')
          ..write('imagen: $imagen, ')
          ..write('activo: $activo, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $EquiposTable extends Equipos with TableInfo<$EquiposTable, Equipo> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $EquiposTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _actualizadoMeta = const VerificationMeta(
    'actualizado',
  );
  @override
  late final GeneratedColumn<DateTime> actualizado = GeneratedColumn<DateTime>(
    'actualizado',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
    defaultValue: currentDateAndTime,
  );
  static const VerificationMeta _nombreMeta = const VerificationMeta('nombre');
  @override
  late final GeneratedColumn<String> nombre = GeneratedColumn<String>(
    'nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _precioMeta = const VerificationMeta('precio');
  @override
  late final GeneratedColumn<int> precio = GeneratedColumn<int>(
    'precio',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _garantiaMesesMeta = const VerificationMeta(
    'garantiaMeses',
  );
  @override
  late final GeneratedColumn<int> garantiaMeses = GeneratedColumn<int>(
    'garantia_meses',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(36),
  );
  static const VerificationMeta _ordenMeta = const VerificationMeta('orden');
  @override
  late final GeneratedColumn<int> orden = GeneratedColumn<int>(
    'orden',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _activoMeta = const VerificationMeta('activo');
  @override
  late final GeneratedColumn<bool> activo = GeneratedColumn<bool>(
    'activo',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("activo" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    actualizado,
    nombre,
    precio,
    garantiaMeses,
    orden,
    activo,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'equipos';
  @override
  VerificationContext validateIntegrity(
    Insertable<Equipo> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('actualizado')) {
      context.handle(
        _actualizadoMeta,
        actualizado.isAcceptableOrUnknown(
          data['actualizado']!,
          _actualizadoMeta,
        ),
      );
    }
    if (data.containsKey('nombre')) {
      context.handle(
        _nombreMeta,
        nombre.isAcceptableOrUnknown(data['nombre']!, _nombreMeta),
      );
    } else if (isInserting) {
      context.missing(_nombreMeta);
    }
    if (data.containsKey('precio')) {
      context.handle(
        _precioMeta,
        precio.isAcceptableOrUnknown(data['precio']!, _precioMeta),
      );
    } else if (isInserting) {
      context.missing(_precioMeta);
    }
    if (data.containsKey('garantia_meses')) {
      context.handle(
        _garantiaMesesMeta,
        garantiaMeses.isAcceptableOrUnknown(
          data['garantia_meses']!,
          _garantiaMesesMeta,
        ),
      );
    }
    if (data.containsKey('orden')) {
      context.handle(
        _ordenMeta,
        orden.isAcceptableOrUnknown(data['orden']!, _ordenMeta),
      );
    }
    if (data.containsKey('activo')) {
      context.handle(
        _activoMeta,
        activo.isAcceptableOrUnknown(data['activo']!, _activoMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Equipo map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Equipo(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      actualizado: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}actualizado'],
      )!,
      nombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nombre'],
      )!,
      precio: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio'],
      )!,
      garantiaMeses: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}garantia_meses'],
      )!,
      orden: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}orden'],
      )!,
      activo: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}activo'],
      )!,
    );
  }

  @override
  $EquiposTable createAlias(String alias) {
    return $EquiposTable(attachedDatabase, alias);
  }
}

class Equipo extends DataClass implements Insertable<Equipo> {
  final String id;
  final DateTime actualizado;
  final String nombre;
  final int precio;
  final int garantiaMeses;
  final int orden;
  final bool activo;
  const Equipo({
    required this.id,
    required this.actualizado,
    required this.nombre,
    required this.precio,
    required this.garantiaMeses,
    required this.orden,
    required this.activo,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['actualizado'] = Variable<DateTime>(actualizado);
    map['nombre'] = Variable<String>(nombre);
    map['precio'] = Variable<int>(precio);
    map['garantia_meses'] = Variable<int>(garantiaMeses);
    map['orden'] = Variable<int>(orden);
    map['activo'] = Variable<bool>(activo);
    return map;
  }

  EquiposCompanion toCompanion(bool nullToAbsent) {
    return EquiposCompanion(
      id: Value(id),
      actualizado: Value(actualizado),
      nombre: Value(nombre),
      precio: Value(precio),
      garantiaMeses: Value(garantiaMeses),
      orden: Value(orden),
      activo: Value(activo),
    );
  }

  factory Equipo.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Equipo(
      id: serializer.fromJson<String>(json['id']),
      actualizado: serializer.fromJson<DateTime>(json['actualizado']),
      nombre: serializer.fromJson<String>(json['nombre']),
      precio: serializer.fromJson<int>(json['precio']),
      garantiaMeses: serializer.fromJson<int>(json['garantiaMeses']),
      orden: serializer.fromJson<int>(json['orden']),
      activo: serializer.fromJson<bool>(json['activo']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'actualizado': serializer.toJson<DateTime>(actualizado),
      'nombre': serializer.toJson<String>(nombre),
      'precio': serializer.toJson<int>(precio),
      'garantiaMeses': serializer.toJson<int>(garantiaMeses),
      'orden': serializer.toJson<int>(orden),
      'activo': serializer.toJson<bool>(activo),
    };
  }

  Equipo copyWith({
    String? id,
    DateTime? actualizado,
    String? nombre,
    int? precio,
    int? garantiaMeses,
    int? orden,
    bool? activo,
  }) => Equipo(
    id: id ?? this.id,
    actualizado: actualizado ?? this.actualizado,
    nombre: nombre ?? this.nombre,
    precio: precio ?? this.precio,
    garantiaMeses: garantiaMeses ?? this.garantiaMeses,
    orden: orden ?? this.orden,
    activo: activo ?? this.activo,
  );
  Equipo copyWithCompanion(EquiposCompanion data) {
    return Equipo(
      id: data.id.present ? data.id.value : this.id,
      actualizado: data.actualizado.present
          ? data.actualizado.value
          : this.actualizado,
      nombre: data.nombre.present ? data.nombre.value : this.nombre,
      precio: data.precio.present ? data.precio.value : this.precio,
      garantiaMeses: data.garantiaMeses.present
          ? data.garantiaMeses.value
          : this.garantiaMeses,
      orden: data.orden.present ? data.orden.value : this.orden,
      activo: data.activo.present ? data.activo.value : this.activo,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Equipo(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('nombre: $nombre, ')
          ..write('precio: $precio, ')
          ..write('garantiaMeses: $garantiaMeses, ')
          ..write('orden: $orden, ')
          ..write('activo: $activo')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    actualizado,
    nombre,
    precio,
    garantiaMeses,
    orden,
    activo,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Equipo &&
          other.id == this.id &&
          other.actualizado == this.actualizado &&
          other.nombre == this.nombre &&
          other.precio == this.precio &&
          other.garantiaMeses == this.garantiaMeses &&
          other.orden == this.orden &&
          other.activo == this.activo);
}

class EquiposCompanion extends UpdateCompanion<Equipo> {
  final Value<String> id;
  final Value<DateTime> actualizado;
  final Value<String> nombre;
  final Value<int> precio;
  final Value<int> garantiaMeses;
  final Value<int> orden;
  final Value<bool> activo;
  final Value<int> rowid;
  const EquiposCompanion({
    this.id = const Value.absent(),
    this.actualizado = const Value.absent(),
    this.nombre = const Value.absent(),
    this.precio = const Value.absent(),
    this.garantiaMeses = const Value.absent(),
    this.orden = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  EquiposCompanion.insert({
    required String id,
    this.actualizado = const Value.absent(),
    required String nombre,
    required int precio,
    this.garantiaMeses = const Value.absent(),
    this.orden = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       nombre = Value(nombre),
       precio = Value(precio);
  static Insertable<Equipo> custom({
    Expression<String>? id,
    Expression<DateTime>? actualizado,
    Expression<String>? nombre,
    Expression<int>? precio,
    Expression<int>? garantiaMeses,
    Expression<int>? orden,
    Expression<bool>? activo,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (actualizado != null) 'actualizado': actualizado,
      if (nombre != null) 'nombre': nombre,
      if (precio != null) 'precio': precio,
      if (garantiaMeses != null) 'garantia_meses': garantiaMeses,
      if (orden != null) 'orden': orden,
      if (activo != null) 'activo': activo,
      if (rowid != null) 'rowid': rowid,
    });
  }

  EquiposCompanion copyWith({
    Value<String>? id,
    Value<DateTime>? actualizado,
    Value<String>? nombre,
    Value<int>? precio,
    Value<int>? garantiaMeses,
    Value<int>? orden,
    Value<bool>? activo,
    Value<int>? rowid,
  }) {
    return EquiposCompanion(
      id: id ?? this.id,
      actualizado: actualizado ?? this.actualizado,
      nombre: nombre ?? this.nombre,
      precio: precio ?? this.precio,
      garantiaMeses: garantiaMeses ?? this.garantiaMeses,
      orden: orden ?? this.orden,
      activo: activo ?? this.activo,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (actualizado.present) {
      map['actualizado'] = Variable<DateTime>(actualizado.value);
    }
    if (nombre.present) {
      map['nombre'] = Variable<String>(nombre.value);
    }
    if (precio.present) {
      map['precio'] = Variable<int>(precio.value);
    }
    if (garantiaMeses.present) {
      map['garantia_meses'] = Variable<int>(garantiaMeses.value);
    }
    if (orden.present) {
      map['orden'] = Variable<int>(orden.value);
    }
    if (activo.present) {
      map['activo'] = Variable<bool>(activo.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('EquiposCompanion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('nombre: $nombre, ')
          ..write('precio: $precio, ')
          ..write('garantiaMeses: $garantiaMeses, ')
          ..write('orden: $orden, ')
          ..write('activo: $activo, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $EquipoPartesTable extends EquipoPartes
    with TableInfo<$EquipoPartesTable, EquipoParte> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $EquipoPartesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _equipoIdMeta = const VerificationMeta(
    'equipoId',
  );
  @override
  late final GeneratedColumn<String> equipoId = GeneratedColumn<String>(
    'equipo_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES equipos (id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _componenteIdMeta = const VerificationMeta(
    'componenteId',
  );
  @override
  late final GeneratedColumn<String> componenteId = GeneratedColumn<String>(
    'componente_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES componentes (id) ON DELETE CASCADE',
    ),
  );
  @override
  List<GeneratedColumn> get $columns => [equipoId, componenteId];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'equipo_partes';
  @override
  VerificationContext validateIntegrity(
    Insertable<EquipoParte> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('equipo_id')) {
      context.handle(
        _equipoIdMeta,
        equipoId.isAcceptableOrUnknown(data['equipo_id']!, _equipoIdMeta),
      );
    } else if (isInserting) {
      context.missing(_equipoIdMeta);
    }
    if (data.containsKey('componente_id')) {
      context.handle(
        _componenteIdMeta,
        componenteId.isAcceptableOrUnknown(
          data['componente_id']!,
          _componenteIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_componenteIdMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {equipoId, componenteId};
  @override
  EquipoParte map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return EquipoParte(
      equipoId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}equipo_id'],
      )!,
      componenteId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}componente_id'],
      )!,
    );
  }

  @override
  $EquipoPartesTable createAlias(String alias) {
    return $EquipoPartesTable(attachedDatabase, alias);
  }
}

class EquipoParte extends DataClass implements Insertable<EquipoParte> {
  final String equipoId;
  final String componenteId;
  const EquipoParte({required this.equipoId, required this.componenteId});
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['equipo_id'] = Variable<String>(equipoId);
    map['componente_id'] = Variable<String>(componenteId);
    return map;
  }

  EquipoPartesCompanion toCompanion(bool nullToAbsent) {
    return EquipoPartesCompanion(
      equipoId: Value(equipoId),
      componenteId: Value(componenteId),
    );
  }

  factory EquipoParte.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return EquipoParte(
      equipoId: serializer.fromJson<String>(json['equipoId']),
      componenteId: serializer.fromJson<String>(json['componenteId']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'equipoId': serializer.toJson<String>(equipoId),
      'componenteId': serializer.toJson<String>(componenteId),
    };
  }

  EquipoParte copyWith({String? equipoId, String? componenteId}) => EquipoParte(
    equipoId: equipoId ?? this.equipoId,
    componenteId: componenteId ?? this.componenteId,
  );
  EquipoParte copyWithCompanion(EquipoPartesCompanion data) {
    return EquipoParte(
      equipoId: data.equipoId.present ? data.equipoId.value : this.equipoId,
      componenteId: data.componenteId.present
          ? data.componenteId.value
          : this.componenteId,
    );
  }

  @override
  String toString() {
    return (StringBuffer('EquipoParte(')
          ..write('equipoId: $equipoId, ')
          ..write('componenteId: $componenteId')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(equipoId, componenteId);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is EquipoParte &&
          other.equipoId == this.equipoId &&
          other.componenteId == this.componenteId);
}

class EquipoPartesCompanion extends UpdateCompanion<EquipoParte> {
  final Value<String> equipoId;
  final Value<String> componenteId;
  final Value<int> rowid;
  const EquipoPartesCompanion({
    this.equipoId = const Value.absent(),
    this.componenteId = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  EquipoPartesCompanion.insert({
    required String equipoId,
    required String componenteId,
    this.rowid = const Value.absent(),
  }) : equipoId = Value(equipoId),
       componenteId = Value(componenteId);
  static Insertable<EquipoParte> custom({
    Expression<String>? equipoId,
    Expression<String>? componenteId,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (equipoId != null) 'equipo_id': equipoId,
      if (componenteId != null) 'componente_id': componenteId,
      if (rowid != null) 'rowid': rowid,
    });
  }

  EquipoPartesCompanion copyWith({
    Value<String>? equipoId,
    Value<String>? componenteId,
    Value<int>? rowid,
  }) {
    return EquipoPartesCompanion(
      equipoId: equipoId ?? this.equipoId,
      componenteId: componenteId ?? this.componenteId,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (equipoId.present) {
      map['equipo_id'] = Variable<String>(equipoId.value);
    }
    if (componenteId.present) {
      map['componente_id'] = Variable<String>(componenteId.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('EquipoPartesCompanion(')
          ..write('equipoId: $equipoId, ')
          ..write('componenteId: $componenteId, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $LaptopsTable extends Laptops with TableInfo<$LaptopsTable, Laptop> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $LaptopsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _actualizadoMeta = const VerificationMeta(
    'actualizado',
  );
  @override
  late final GeneratedColumn<DateTime> actualizado = GeneratedColumn<DateTime>(
    'actualizado',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
    defaultValue: currentDateAndTime,
  );
  static const VerificationMeta _categoriaMeta = const VerificationMeta(
    'categoria',
  );
  @override
  late final GeneratedColumn<String> categoria = GeneratedColumn<String>(
    'categoria',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant('laptops'),
  );
  static const VerificationMeta _slugMeta = const VerificationMeta('slug');
  @override
  late final GeneratedColumn<String> slug = GeneratedColumn<String>(
    'slug',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _marcaMeta = const VerificationMeta('marca');
  @override
  late final GeneratedColumn<String> marca = GeneratedColumn<String>(
    'marca',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _nombreMeta = const VerificationMeta('nombre');
  @override
  late final GeneratedColumn<String> nombre = GeneratedColumn<String>(
    'nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _precioMeta = const VerificationMeta('precio');
  @override
  late final GeneratedColumn<int> precio = GeneratedColumn<int>(
    'precio',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _precioAntesMeta = const VerificationMeta(
    'precioAntes',
  );
  @override
  late final GeneratedColumn<int> precioAntes = GeneratedColumn<int>(
    'precio_antes',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _stockMeta = const VerificationMeta('stock');
  @override
  late final GeneratedColumn<int> stock = GeneratedColumn<int>(
    'stock',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _imagenMeta = const VerificationMeta('imagen');
  @override
  late final GeneratedColumn<String> imagen = GeneratedColumn<String>(
    'imagen',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _specsMeta = const VerificationMeta('specs');
  @override
  late final GeneratedColumn<String> specs = GeneratedColumn<String>(
    'specs',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant('{}'),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    actualizado,
    categoria,
    slug,
    marca,
    nombre,
    precio,
    precioAntes,
    stock,
    imagen,
    specs,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'laptops';
  @override
  VerificationContext validateIntegrity(
    Insertable<Laptop> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('actualizado')) {
      context.handle(
        _actualizadoMeta,
        actualizado.isAcceptableOrUnknown(
          data['actualizado']!,
          _actualizadoMeta,
        ),
      );
    }
    if (data.containsKey('categoria')) {
      context.handle(
        _categoriaMeta,
        categoria.isAcceptableOrUnknown(data['categoria']!, _categoriaMeta),
      );
    }
    if (data.containsKey('slug')) {
      context.handle(
        _slugMeta,
        slug.isAcceptableOrUnknown(data['slug']!, _slugMeta),
      );
    } else if (isInserting) {
      context.missing(_slugMeta);
    }
    if (data.containsKey('marca')) {
      context.handle(
        _marcaMeta,
        marca.isAcceptableOrUnknown(data['marca']!, _marcaMeta),
      );
    } else if (isInserting) {
      context.missing(_marcaMeta);
    }
    if (data.containsKey('nombre')) {
      context.handle(
        _nombreMeta,
        nombre.isAcceptableOrUnknown(data['nombre']!, _nombreMeta),
      );
    } else if (isInserting) {
      context.missing(_nombreMeta);
    }
    if (data.containsKey('precio')) {
      context.handle(
        _precioMeta,
        precio.isAcceptableOrUnknown(data['precio']!, _precioMeta),
      );
    } else if (isInserting) {
      context.missing(_precioMeta);
    }
    if (data.containsKey('precio_antes')) {
      context.handle(
        _precioAntesMeta,
        precioAntes.isAcceptableOrUnknown(
          data['precio_antes']!,
          _precioAntesMeta,
        ),
      );
    }
    if (data.containsKey('stock')) {
      context.handle(
        _stockMeta,
        stock.isAcceptableOrUnknown(data['stock']!, _stockMeta),
      );
    }
    if (data.containsKey('imagen')) {
      context.handle(
        _imagenMeta,
        imagen.isAcceptableOrUnknown(data['imagen']!, _imagenMeta),
      );
    }
    if (data.containsKey('specs')) {
      context.handle(
        _specsMeta,
        specs.isAcceptableOrUnknown(data['specs']!, _specsMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Laptop map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Laptop(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      actualizado: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}actualizado'],
      )!,
      categoria: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}categoria'],
      )!,
      slug: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}slug'],
      )!,
      marca: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}marca'],
      )!,
      nombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nombre'],
      )!,
      precio: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio'],
      )!,
      precioAntes: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio_antes'],
      ),
      stock: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}stock'],
      )!,
      imagen: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}imagen'],
      ),
      specs: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}specs'],
      )!,
    );
  }

  @override
  $LaptopsTable createAlias(String alias) {
    return $LaptopsTable(attachedDatabase, alias);
  }
}

class Laptop extends DataClass implements Insertable<Laptop> {
  final String id;
  final DateTime actualizado;
  final String categoria;
  final String slug;
  final String marca;
  final String nombre;
  final int precio;
  final int? precioAntes;
  final int stock;
  final String? imagen;

  /// Especificaciones en JSON, igual que en la tienda
  final String specs;
  const Laptop({
    required this.id,
    required this.actualizado,
    required this.categoria,
    required this.slug,
    required this.marca,
    required this.nombre,
    required this.precio,
    this.precioAntes,
    required this.stock,
    this.imagen,
    required this.specs,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['actualizado'] = Variable<DateTime>(actualizado);
    map['categoria'] = Variable<String>(categoria);
    map['slug'] = Variable<String>(slug);
    map['marca'] = Variable<String>(marca);
    map['nombre'] = Variable<String>(nombre);
    map['precio'] = Variable<int>(precio);
    if (!nullToAbsent || precioAntes != null) {
      map['precio_antes'] = Variable<int>(precioAntes);
    }
    map['stock'] = Variable<int>(stock);
    if (!nullToAbsent || imagen != null) {
      map['imagen'] = Variable<String>(imagen);
    }
    map['specs'] = Variable<String>(specs);
    return map;
  }

  LaptopsCompanion toCompanion(bool nullToAbsent) {
    return LaptopsCompanion(
      id: Value(id),
      actualizado: Value(actualizado),
      categoria: Value(categoria),
      slug: Value(slug),
      marca: Value(marca),
      nombre: Value(nombre),
      precio: Value(precio),
      precioAntes: precioAntes == null && nullToAbsent
          ? const Value.absent()
          : Value(precioAntes),
      stock: Value(stock),
      imagen: imagen == null && nullToAbsent
          ? const Value.absent()
          : Value(imagen),
      specs: Value(specs),
    );
  }

  factory Laptop.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Laptop(
      id: serializer.fromJson<String>(json['id']),
      actualizado: serializer.fromJson<DateTime>(json['actualizado']),
      categoria: serializer.fromJson<String>(json['categoria']),
      slug: serializer.fromJson<String>(json['slug']),
      marca: serializer.fromJson<String>(json['marca']),
      nombre: serializer.fromJson<String>(json['nombre']),
      precio: serializer.fromJson<int>(json['precio']),
      precioAntes: serializer.fromJson<int?>(json['precioAntes']),
      stock: serializer.fromJson<int>(json['stock']),
      imagen: serializer.fromJson<String?>(json['imagen']),
      specs: serializer.fromJson<String>(json['specs']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'actualizado': serializer.toJson<DateTime>(actualizado),
      'categoria': serializer.toJson<String>(categoria),
      'slug': serializer.toJson<String>(slug),
      'marca': serializer.toJson<String>(marca),
      'nombre': serializer.toJson<String>(nombre),
      'precio': serializer.toJson<int>(precio),
      'precioAntes': serializer.toJson<int?>(precioAntes),
      'stock': serializer.toJson<int>(stock),
      'imagen': serializer.toJson<String?>(imagen),
      'specs': serializer.toJson<String>(specs),
    };
  }

  Laptop copyWith({
    String? id,
    DateTime? actualizado,
    String? categoria,
    String? slug,
    String? marca,
    String? nombre,
    int? precio,
    Value<int?> precioAntes = const Value.absent(),
    int? stock,
    Value<String?> imagen = const Value.absent(),
    String? specs,
  }) => Laptop(
    id: id ?? this.id,
    actualizado: actualizado ?? this.actualizado,
    categoria: categoria ?? this.categoria,
    slug: slug ?? this.slug,
    marca: marca ?? this.marca,
    nombre: nombre ?? this.nombre,
    precio: precio ?? this.precio,
    precioAntes: precioAntes.present ? precioAntes.value : this.precioAntes,
    stock: stock ?? this.stock,
    imagen: imagen.present ? imagen.value : this.imagen,
    specs: specs ?? this.specs,
  );
  Laptop copyWithCompanion(LaptopsCompanion data) {
    return Laptop(
      id: data.id.present ? data.id.value : this.id,
      actualizado: data.actualizado.present
          ? data.actualizado.value
          : this.actualizado,
      categoria: data.categoria.present ? data.categoria.value : this.categoria,
      slug: data.slug.present ? data.slug.value : this.slug,
      marca: data.marca.present ? data.marca.value : this.marca,
      nombre: data.nombre.present ? data.nombre.value : this.nombre,
      precio: data.precio.present ? data.precio.value : this.precio,
      precioAntes: data.precioAntes.present
          ? data.precioAntes.value
          : this.precioAntes,
      stock: data.stock.present ? data.stock.value : this.stock,
      imagen: data.imagen.present ? data.imagen.value : this.imagen,
      specs: data.specs.present ? data.specs.value : this.specs,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Laptop(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('categoria: $categoria, ')
          ..write('slug: $slug, ')
          ..write('marca: $marca, ')
          ..write('nombre: $nombre, ')
          ..write('precio: $precio, ')
          ..write('precioAntes: $precioAntes, ')
          ..write('stock: $stock, ')
          ..write('imagen: $imagen, ')
          ..write('specs: $specs')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    actualizado,
    categoria,
    slug,
    marca,
    nombre,
    precio,
    precioAntes,
    stock,
    imagen,
    specs,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Laptop &&
          other.id == this.id &&
          other.actualizado == this.actualizado &&
          other.categoria == this.categoria &&
          other.slug == this.slug &&
          other.marca == this.marca &&
          other.nombre == this.nombre &&
          other.precio == this.precio &&
          other.precioAntes == this.precioAntes &&
          other.stock == this.stock &&
          other.imagen == this.imagen &&
          other.specs == this.specs);
}

class LaptopsCompanion extends UpdateCompanion<Laptop> {
  final Value<String> id;
  final Value<DateTime> actualizado;
  final Value<String> categoria;
  final Value<String> slug;
  final Value<String> marca;
  final Value<String> nombre;
  final Value<int> precio;
  final Value<int?> precioAntes;
  final Value<int> stock;
  final Value<String?> imagen;
  final Value<String> specs;
  final Value<int> rowid;
  const LaptopsCompanion({
    this.id = const Value.absent(),
    this.actualizado = const Value.absent(),
    this.categoria = const Value.absent(),
    this.slug = const Value.absent(),
    this.marca = const Value.absent(),
    this.nombre = const Value.absent(),
    this.precio = const Value.absent(),
    this.precioAntes = const Value.absent(),
    this.stock = const Value.absent(),
    this.imagen = const Value.absent(),
    this.specs = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  LaptopsCompanion.insert({
    required String id,
    this.actualizado = const Value.absent(),
    this.categoria = const Value.absent(),
    required String slug,
    required String marca,
    required String nombre,
    required int precio,
    this.precioAntes = const Value.absent(),
    this.stock = const Value.absent(),
    this.imagen = const Value.absent(),
    this.specs = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       slug = Value(slug),
       marca = Value(marca),
       nombre = Value(nombre),
       precio = Value(precio);
  static Insertable<Laptop> custom({
    Expression<String>? id,
    Expression<DateTime>? actualizado,
    Expression<String>? categoria,
    Expression<String>? slug,
    Expression<String>? marca,
    Expression<String>? nombre,
    Expression<int>? precio,
    Expression<int>? precioAntes,
    Expression<int>? stock,
    Expression<String>? imagen,
    Expression<String>? specs,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (actualizado != null) 'actualizado': actualizado,
      if (categoria != null) 'categoria': categoria,
      if (slug != null) 'slug': slug,
      if (marca != null) 'marca': marca,
      if (nombre != null) 'nombre': nombre,
      if (precio != null) 'precio': precio,
      if (precioAntes != null) 'precio_antes': precioAntes,
      if (stock != null) 'stock': stock,
      if (imagen != null) 'imagen': imagen,
      if (specs != null) 'specs': specs,
      if (rowid != null) 'rowid': rowid,
    });
  }

  LaptopsCompanion copyWith({
    Value<String>? id,
    Value<DateTime>? actualizado,
    Value<String>? categoria,
    Value<String>? slug,
    Value<String>? marca,
    Value<String>? nombre,
    Value<int>? precio,
    Value<int?>? precioAntes,
    Value<int>? stock,
    Value<String?>? imagen,
    Value<String>? specs,
    Value<int>? rowid,
  }) {
    return LaptopsCompanion(
      id: id ?? this.id,
      actualizado: actualizado ?? this.actualizado,
      categoria: categoria ?? this.categoria,
      slug: slug ?? this.slug,
      marca: marca ?? this.marca,
      nombre: nombre ?? this.nombre,
      precio: precio ?? this.precio,
      precioAntes: precioAntes ?? this.precioAntes,
      stock: stock ?? this.stock,
      imagen: imagen ?? this.imagen,
      specs: specs ?? this.specs,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (actualizado.present) {
      map['actualizado'] = Variable<DateTime>(actualizado.value);
    }
    if (categoria.present) {
      map['categoria'] = Variable<String>(categoria.value);
    }
    if (slug.present) {
      map['slug'] = Variable<String>(slug.value);
    }
    if (marca.present) {
      map['marca'] = Variable<String>(marca.value);
    }
    if (nombre.present) {
      map['nombre'] = Variable<String>(nombre.value);
    }
    if (precio.present) {
      map['precio'] = Variable<int>(precio.value);
    }
    if (precioAntes.present) {
      map['precio_antes'] = Variable<int>(precioAntes.value);
    }
    if (stock.present) {
      map['stock'] = Variable<int>(stock.value);
    }
    if (imagen.present) {
      map['imagen'] = Variable<String>(imagen.value);
    }
    if (specs.present) {
      map['specs'] = Variable<String>(specs.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('LaptopsCompanion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('categoria: $categoria, ')
          ..write('slug: $slug, ')
          ..write('marca: $marca, ')
          ..write('nombre: $nombre, ')
          ..write('precio: $precio, ')
          ..write('precioAntes: $precioAntes, ')
          ..write('stock: $stock, ')
          ..write('imagen: $imagen, ')
          ..write('specs: $specs, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $ProgramasTable extends Programas
    with TableInfo<$ProgramasTable, Programa> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ProgramasTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _actualizadoMeta = const VerificationMeta(
    'actualizado',
  );
  @override
  late final GeneratedColumn<DateTime> actualizado = GeneratedColumn<DateTime>(
    'actualizado',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
    defaultValue: currentDateAndTime,
  );
  static const VerificationMeta _nombreMeta = const VerificationMeta('nombre');
  @override
  late final GeneratedColumn<String> nombre = GeneratedColumn<String>(
    'nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _categoriaMeta = const VerificationMeta(
    'categoria',
  );
  @override
  late final GeneratedColumn<String> categoria = GeneratedColumn<String>(
    'categoria',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _descripcionMeta = const VerificationMeta(
    'descripcion',
  );
  @override
  late final GeneratedColumn<String> descripcion = GeneratedColumn<String>(
    'descripcion',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _ordenMeta = const VerificationMeta('orden');
  @override
  late final GeneratedColumn<int> orden = GeneratedColumn<int>(
    'orden',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _activoMeta = const VerificationMeta('activo');
  @override
  late final GeneratedColumn<bool> activo = GeneratedColumn<bool>(
    'activo',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("activo" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    actualizado,
    nombre,
    categoria,
    descripcion,
    orden,
    activo,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'programas';
  @override
  VerificationContext validateIntegrity(
    Insertable<Programa> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('actualizado')) {
      context.handle(
        _actualizadoMeta,
        actualizado.isAcceptableOrUnknown(
          data['actualizado']!,
          _actualizadoMeta,
        ),
      );
    }
    if (data.containsKey('nombre')) {
      context.handle(
        _nombreMeta,
        nombre.isAcceptableOrUnknown(data['nombre']!, _nombreMeta),
      );
    } else if (isInserting) {
      context.missing(_nombreMeta);
    }
    if (data.containsKey('categoria')) {
      context.handle(
        _categoriaMeta,
        categoria.isAcceptableOrUnknown(data['categoria']!, _categoriaMeta),
      );
    } else if (isInserting) {
      context.missing(_categoriaMeta);
    }
    if (data.containsKey('descripcion')) {
      context.handle(
        _descripcionMeta,
        descripcion.isAcceptableOrUnknown(
          data['descripcion']!,
          _descripcionMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_descripcionMeta);
    }
    if (data.containsKey('orden')) {
      context.handle(
        _ordenMeta,
        orden.isAcceptableOrUnknown(data['orden']!, _ordenMeta),
      );
    }
    if (data.containsKey('activo')) {
      context.handle(
        _activoMeta,
        activo.isAcceptableOrUnknown(data['activo']!, _activoMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Programa map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Programa(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      actualizado: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}actualizado'],
      )!,
      nombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nombre'],
      )!,
      categoria: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}categoria'],
      )!,
      descripcion: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}descripcion'],
      )!,
      orden: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}orden'],
      )!,
      activo: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}activo'],
      )!,
    );
  }

  @override
  $ProgramasTable createAlias(String alias) {
    return $ProgramasTable(attachedDatabase, alias);
  }
}

class Programa extends DataClass implements Insertable<Programa> {
  final String id;
  final DateTime actualizado;
  final String nombre;
  final String categoria;
  final String descripcion;
  final int orden;
  final bool activo;
  const Programa({
    required this.id,
    required this.actualizado,
    required this.nombre,
    required this.categoria,
    required this.descripcion,
    required this.orden,
    required this.activo,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['actualizado'] = Variable<DateTime>(actualizado);
    map['nombre'] = Variable<String>(nombre);
    map['categoria'] = Variable<String>(categoria);
    map['descripcion'] = Variable<String>(descripcion);
    map['orden'] = Variable<int>(orden);
    map['activo'] = Variable<bool>(activo);
    return map;
  }

  ProgramasCompanion toCompanion(bool nullToAbsent) {
    return ProgramasCompanion(
      id: Value(id),
      actualizado: Value(actualizado),
      nombre: Value(nombre),
      categoria: Value(categoria),
      descripcion: Value(descripcion),
      orden: Value(orden),
      activo: Value(activo),
    );
  }

  factory Programa.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Programa(
      id: serializer.fromJson<String>(json['id']),
      actualizado: serializer.fromJson<DateTime>(json['actualizado']),
      nombre: serializer.fromJson<String>(json['nombre']),
      categoria: serializer.fromJson<String>(json['categoria']),
      descripcion: serializer.fromJson<String>(json['descripcion']),
      orden: serializer.fromJson<int>(json['orden']),
      activo: serializer.fromJson<bool>(json['activo']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'actualizado': serializer.toJson<DateTime>(actualizado),
      'nombre': serializer.toJson<String>(nombre),
      'categoria': serializer.toJson<String>(categoria),
      'descripcion': serializer.toJson<String>(descripcion),
      'orden': serializer.toJson<int>(orden),
      'activo': serializer.toJson<bool>(activo),
    };
  }

  Programa copyWith({
    String? id,
    DateTime? actualizado,
    String? nombre,
    String? categoria,
    String? descripcion,
    int? orden,
    bool? activo,
  }) => Programa(
    id: id ?? this.id,
    actualizado: actualizado ?? this.actualizado,
    nombre: nombre ?? this.nombre,
    categoria: categoria ?? this.categoria,
    descripcion: descripcion ?? this.descripcion,
    orden: orden ?? this.orden,
    activo: activo ?? this.activo,
  );
  Programa copyWithCompanion(ProgramasCompanion data) {
    return Programa(
      id: data.id.present ? data.id.value : this.id,
      actualizado: data.actualizado.present
          ? data.actualizado.value
          : this.actualizado,
      nombre: data.nombre.present ? data.nombre.value : this.nombre,
      categoria: data.categoria.present ? data.categoria.value : this.categoria,
      descripcion: data.descripcion.present
          ? data.descripcion.value
          : this.descripcion,
      orden: data.orden.present ? data.orden.value : this.orden,
      activo: data.activo.present ? data.activo.value : this.activo,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Programa(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('nombre: $nombre, ')
          ..write('categoria: $categoria, ')
          ..write('descripcion: $descripcion, ')
          ..write('orden: $orden, ')
          ..write('activo: $activo')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    actualizado,
    nombre,
    categoria,
    descripcion,
    orden,
    activo,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Programa &&
          other.id == this.id &&
          other.actualizado == this.actualizado &&
          other.nombre == this.nombre &&
          other.categoria == this.categoria &&
          other.descripcion == this.descripcion &&
          other.orden == this.orden &&
          other.activo == this.activo);
}

class ProgramasCompanion extends UpdateCompanion<Programa> {
  final Value<String> id;
  final Value<DateTime> actualizado;
  final Value<String> nombre;
  final Value<String> categoria;
  final Value<String> descripcion;
  final Value<int> orden;
  final Value<bool> activo;
  final Value<int> rowid;
  const ProgramasCompanion({
    this.id = const Value.absent(),
    this.actualizado = const Value.absent(),
    this.nombre = const Value.absent(),
    this.categoria = const Value.absent(),
    this.descripcion = const Value.absent(),
    this.orden = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ProgramasCompanion.insert({
    required String id,
    this.actualizado = const Value.absent(),
    required String nombre,
    required String categoria,
    required String descripcion,
    this.orden = const Value.absent(),
    this.activo = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       nombre = Value(nombre),
       categoria = Value(categoria),
       descripcion = Value(descripcion);
  static Insertable<Programa> custom({
    Expression<String>? id,
    Expression<DateTime>? actualizado,
    Expression<String>? nombre,
    Expression<String>? categoria,
    Expression<String>? descripcion,
    Expression<int>? orden,
    Expression<bool>? activo,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (actualizado != null) 'actualizado': actualizado,
      if (nombre != null) 'nombre': nombre,
      if (categoria != null) 'categoria': categoria,
      if (descripcion != null) 'descripcion': descripcion,
      if (orden != null) 'orden': orden,
      if (activo != null) 'activo': activo,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ProgramasCompanion copyWith({
    Value<String>? id,
    Value<DateTime>? actualizado,
    Value<String>? nombre,
    Value<String>? categoria,
    Value<String>? descripcion,
    Value<int>? orden,
    Value<bool>? activo,
    Value<int>? rowid,
  }) {
    return ProgramasCompanion(
      id: id ?? this.id,
      actualizado: actualizado ?? this.actualizado,
      nombre: nombre ?? this.nombre,
      categoria: categoria ?? this.categoria,
      descripcion: descripcion ?? this.descripcion,
      orden: orden ?? this.orden,
      activo: activo ?? this.activo,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (actualizado.present) {
      map['actualizado'] = Variable<DateTime>(actualizado.value);
    }
    if (nombre.present) {
      map['nombre'] = Variable<String>(nombre.value);
    }
    if (categoria.present) {
      map['categoria'] = Variable<String>(categoria.value);
    }
    if (descripcion.present) {
      map['descripcion'] = Variable<String>(descripcion.value);
    }
    if (orden.present) {
      map['orden'] = Variable<int>(orden.value);
    }
    if (activo.present) {
      map['activo'] = Variable<bool>(activo.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ProgramasCompanion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('nombre: $nombre, ')
          ..write('categoria: $categoria, ')
          ..write('descripcion: $descripcion, ')
          ..write('orden: $orden, ')
          ..write('activo: $activo, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $CotizacionesTable extends Cotizaciones
    with TableInfo<$CotizacionesTable, Cotizacion> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $CotizacionesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _actualizadoMeta = const VerificationMeta(
    'actualizado',
  );
  @override
  late final GeneratedColumn<DateTime> actualizado = GeneratedColumn<DateTime>(
    'actualizado',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
    defaultValue: currentDateAndTime,
  );
  static const VerificationMeta _numeroMeta = const VerificationMeta('numero');
  @override
  late final GeneratedColumn<int> numero = GeneratedColumn<int>(
    'numero',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<TipoCotizacion, String> tipo =
      GeneratedColumn<String>(
        'tipo',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<TipoCotizacion>($CotizacionesTable.$convertertipo);
  @override
  late final GeneratedColumnWithTypeConverter<EstadoCotizacion, String> estado =
      GeneratedColumn<String>(
        'estado',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<EstadoCotizacion>($CotizacionesTable.$converterestado);
  static const VerificationMeta _clienteMeta = const VerificationMeta(
    'cliente',
  );
  @override
  late final GeneratedColumn<String> cliente = GeneratedColumn<String>(
    'cliente',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _telefonoMeta = const VerificationMeta(
    'telefono',
  );
  @override
  late final GeneratedColumn<String> telefono = GeneratedColumn<String>(
    'telefono',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _vendedorMeta = const VerificationMeta(
    'vendedor',
  );
  @override
  late final GeneratedColumn<String> vendedor = GeneratedColumn<String>(
    'vendedor',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _tiendaMeta = const VerificationMeta('tienda');
  @override
  late final GeneratedColumn<String> tienda = GeneratedColumn<String>(
    'tienda',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _equipoNombreMeta = const VerificationMeta(
    'equipoNombre',
  );
  @override
  late final GeneratedColumn<String> equipoNombre = GeneratedColumn<String>(
    'equipo_nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _precioBaseMeta = const VerificationMeta(
    'precioBase',
  );
  @override
  late final GeneratedColumn<int> precioBase = GeneratedColumn<int>(
    'precio_base',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _cantidadMeta = const VerificationMeta(
    'cantidad',
  );
  @override
  late final GeneratedColumn<int> cantidad = GeneratedColumn<int>(
    'cantidad',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(1),
  );
  static const VerificationMeta _descuentoMeta = const VerificationMeta(
    'descuento',
  );
  @override
  late final GeneratedColumn<int> descuento = GeneratedColumn<int>(
    'descuento',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _totalMeta = const VerificationMeta('total');
  @override
  late final GeneratedColumn<int> total = GeneratedColumn<int>(
    'total',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _validezDiasMeta = const VerificationMeta(
    'validezDias',
  );
  @override
  late final GeneratedColumn<int> validezDias = GeneratedColumn<int>(
    'validez_dias',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(7),
  );
  static const VerificationMeta _garantiaMesesMeta = const VerificationMeta(
    'garantiaMeses',
  );
  @override
  late final GeneratedColumn<int> garantiaMeses = GeneratedColumn<int>(
    'garantia_meses',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _mostrarPreciosMeta = const VerificationMeta(
    'mostrarPrecios',
  );
  @override
  late final GeneratedColumn<bool> mostrarPrecios = GeneratedColumn<bool>(
    'mostrar_precios',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("mostrar_precios" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _incluirProgramasMeta = const VerificationMeta(
    'incluirProgramas',
  );
  @override
  late final GeneratedColumn<bool> incluirProgramas = GeneratedColumn<bool>(
    'incluir_programas',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("incluir_programas" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _notasMeta = const VerificationMeta('notas');
  @override
  late final GeneratedColumn<String> notas = GeneratedColumn<String>(
    'notas',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _creadaMeta = const VerificationMeta('creada');
  @override
  late final GeneratedColumn<DateTime> creada = GeneratedColumn<DateTime>(
    'creada',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _pendienteMeta = const VerificationMeta(
    'pendiente',
  );
  @override
  late final GeneratedColumn<bool> pendiente = GeneratedColumn<bool>(
    'pendiente',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("pendiente" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  static const VerificationMeta _borradaMeta = const VerificationMeta(
    'borrada',
  );
  @override
  late final GeneratedColumn<bool> borrada = GeneratedColumn<bool>(
    'borrada',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("borrada" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _reservadoMeta = const VerificationMeta(
    'reservado',
  );
  @override
  late final GeneratedColumn<bool> reservado = GeneratedColumn<bool>(
    'reservado',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("reservado" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    actualizado,
    numero,
    tipo,
    estado,
    cliente,
    telefono,
    vendedor,
    tienda,
    equipoNombre,
    precioBase,
    cantidad,
    descuento,
    total,
    validezDias,
    garantiaMeses,
    mostrarPrecios,
    incluirProgramas,
    notas,
    creada,
    pendiente,
    borrada,
    reservado,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'cotizaciones';
  @override
  VerificationContext validateIntegrity(
    Insertable<Cotizacion> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('actualizado')) {
      context.handle(
        _actualizadoMeta,
        actualizado.isAcceptableOrUnknown(
          data['actualizado']!,
          _actualizadoMeta,
        ),
      );
    }
    if (data.containsKey('numero')) {
      context.handle(
        _numeroMeta,
        numero.isAcceptableOrUnknown(data['numero']!, _numeroMeta),
      );
    } else if (isInserting) {
      context.missing(_numeroMeta);
    }
    if (data.containsKey('cliente')) {
      context.handle(
        _clienteMeta,
        cliente.isAcceptableOrUnknown(data['cliente']!, _clienteMeta),
      );
    }
    if (data.containsKey('telefono')) {
      context.handle(
        _telefonoMeta,
        telefono.isAcceptableOrUnknown(data['telefono']!, _telefonoMeta),
      );
    }
    if (data.containsKey('vendedor')) {
      context.handle(
        _vendedorMeta,
        vendedor.isAcceptableOrUnknown(data['vendedor']!, _vendedorMeta),
      );
    }
    if (data.containsKey('tienda')) {
      context.handle(
        _tiendaMeta,
        tienda.isAcceptableOrUnknown(data['tienda']!, _tiendaMeta),
      );
    }
    if (data.containsKey('equipo_nombre')) {
      context.handle(
        _equipoNombreMeta,
        equipoNombre.isAcceptableOrUnknown(
          data['equipo_nombre']!,
          _equipoNombreMeta,
        ),
      );
    }
    if (data.containsKey('precio_base')) {
      context.handle(
        _precioBaseMeta,
        precioBase.isAcceptableOrUnknown(data['precio_base']!, _precioBaseMeta),
      );
    }
    if (data.containsKey('cantidad')) {
      context.handle(
        _cantidadMeta,
        cantidad.isAcceptableOrUnknown(data['cantidad']!, _cantidadMeta),
      );
    }
    if (data.containsKey('descuento')) {
      context.handle(
        _descuentoMeta,
        descuento.isAcceptableOrUnknown(data['descuento']!, _descuentoMeta),
      );
    }
    if (data.containsKey('total')) {
      context.handle(
        _totalMeta,
        total.isAcceptableOrUnknown(data['total']!, _totalMeta),
      );
    } else if (isInserting) {
      context.missing(_totalMeta);
    }
    if (data.containsKey('validez_dias')) {
      context.handle(
        _validezDiasMeta,
        validezDias.isAcceptableOrUnknown(
          data['validez_dias']!,
          _validezDiasMeta,
        ),
      );
    }
    if (data.containsKey('garantia_meses')) {
      context.handle(
        _garantiaMesesMeta,
        garantiaMeses.isAcceptableOrUnknown(
          data['garantia_meses']!,
          _garantiaMesesMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_garantiaMesesMeta);
    }
    if (data.containsKey('mostrar_precios')) {
      context.handle(
        _mostrarPreciosMeta,
        mostrarPrecios.isAcceptableOrUnknown(
          data['mostrar_precios']!,
          _mostrarPreciosMeta,
        ),
      );
    }
    if (data.containsKey('incluir_programas')) {
      context.handle(
        _incluirProgramasMeta,
        incluirProgramas.isAcceptableOrUnknown(
          data['incluir_programas']!,
          _incluirProgramasMeta,
        ),
      );
    }
    if (data.containsKey('notas')) {
      context.handle(
        _notasMeta,
        notas.isAcceptableOrUnknown(data['notas']!, _notasMeta),
      );
    }
    if (data.containsKey('creada')) {
      context.handle(
        _creadaMeta,
        creada.isAcceptableOrUnknown(data['creada']!, _creadaMeta),
      );
    } else if (isInserting) {
      context.missing(_creadaMeta);
    }
    if (data.containsKey('pendiente')) {
      context.handle(
        _pendienteMeta,
        pendiente.isAcceptableOrUnknown(data['pendiente']!, _pendienteMeta),
      );
    }
    if (data.containsKey('borrada')) {
      context.handle(
        _borradaMeta,
        borrada.isAcceptableOrUnknown(data['borrada']!, _borradaMeta),
      );
    }
    if (data.containsKey('reservado')) {
      context.handle(
        _reservadoMeta,
        reservado.isAcceptableOrUnknown(data['reservado']!, _reservadoMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  Cotizacion map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Cotizacion(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      actualizado: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}actualizado'],
      )!,
      numero: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}numero'],
      )!,
      tipo: $CotizacionesTable.$convertertipo.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}tipo'],
        )!,
      ),
      estado: $CotizacionesTable.$converterestado.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}estado'],
        )!,
      ),
      cliente: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}cliente'],
      )!,
      telefono: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}telefono'],
      )!,
      vendedor: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}vendedor'],
      )!,
      tienda: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tienda'],
      )!,
      equipoNombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}equipo_nombre'],
      )!,
      precioBase: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio_base'],
      )!,
      cantidad: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}cantidad'],
      )!,
      descuento: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}descuento'],
      )!,
      total: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}total'],
      )!,
      validezDias: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}validez_dias'],
      )!,
      garantiaMeses: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}garantia_meses'],
      )!,
      mostrarPrecios: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}mostrar_precios'],
      )!,
      incluirProgramas: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}incluir_programas'],
      )!,
      notas: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}notas'],
      )!,
      creada: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}creada'],
      )!,
      pendiente: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}pendiente'],
      )!,
      borrada: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}borrada'],
      )!,
      reservado: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}reservado'],
      )!,
    );
  }

  @override
  $CotizacionesTable createAlias(String alias) {
    return $CotizacionesTable(attachedDatabase, alias);
  }

  static JsonTypeConverter2<TipoCotizacion, String, String> $convertertipo =
      const EnumNameConverter<TipoCotizacion>(TipoCotizacion.values);
  static JsonTypeConverter2<EstadoCotizacion, String, String> $converterestado =
      const EnumNameConverter<EstadoCotizacion>(EstadoCotizacion.values);
}

class Cotizacion extends DataClass implements Insertable<Cotizacion> {
  final String id;
  final DateTime actualizado;
  final int numero;
  final TipoCotizacion tipo;
  final EstadoCotizacion estado;
  final String cliente;
  final String telefono;
  final String vendedor;

  /// Tienda o sucursal desde la que se cotiza
  final String tienda;

  /// Equipo del que se partió y su precio (0 si se armó desde cero)
  final String equipoNombre;
  final int precioBase;

  /// Cuántas PC iguales pide el cliente
  final int cantidad;
  final int descuento;
  final int total;
  final int validezDias;
  final int garantiaMeses;
  final bool mostrarPrecios;
  final bool incluirProgramas;
  final String notas;
  final DateTime creada;

  /// Tiene cambios que todavía no llegaron a la página web
  final bool pendiente;

  /// Eliminada aquí; la fila se queda hasta avisar a la página web
  final bool borrada;

  /// Su número lo apartó la página web para este equipo
  final bool reservado;
  const Cotizacion({
    required this.id,
    required this.actualizado,
    required this.numero,
    required this.tipo,
    required this.estado,
    required this.cliente,
    required this.telefono,
    required this.vendedor,
    required this.tienda,
    required this.equipoNombre,
    required this.precioBase,
    required this.cantidad,
    required this.descuento,
    required this.total,
    required this.validezDias,
    required this.garantiaMeses,
    required this.mostrarPrecios,
    required this.incluirProgramas,
    required this.notas,
    required this.creada,
    required this.pendiente,
    required this.borrada,
    required this.reservado,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['actualizado'] = Variable<DateTime>(actualizado);
    map['numero'] = Variable<int>(numero);
    {
      map['tipo'] = Variable<String>(
        $CotizacionesTable.$convertertipo.toSql(tipo),
      );
    }
    {
      map['estado'] = Variable<String>(
        $CotizacionesTable.$converterestado.toSql(estado),
      );
    }
    map['cliente'] = Variable<String>(cliente);
    map['telefono'] = Variable<String>(telefono);
    map['vendedor'] = Variable<String>(vendedor);
    map['tienda'] = Variable<String>(tienda);
    map['equipo_nombre'] = Variable<String>(equipoNombre);
    map['precio_base'] = Variable<int>(precioBase);
    map['cantidad'] = Variable<int>(cantidad);
    map['descuento'] = Variable<int>(descuento);
    map['total'] = Variable<int>(total);
    map['validez_dias'] = Variable<int>(validezDias);
    map['garantia_meses'] = Variable<int>(garantiaMeses);
    map['mostrar_precios'] = Variable<bool>(mostrarPrecios);
    map['incluir_programas'] = Variable<bool>(incluirProgramas);
    map['notas'] = Variable<String>(notas);
    map['creada'] = Variable<DateTime>(creada);
    map['pendiente'] = Variable<bool>(pendiente);
    map['borrada'] = Variable<bool>(borrada);
    map['reservado'] = Variable<bool>(reservado);
    return map;
  }

  CotizacionesCompanion toCompanion(bool nullToAbsent) {
    return CotizacionesCompanion(
      id: Value(id),
      actualizado: Value(actualizado),
      numero: Value(numero),
      tipo: Value(tipo),
      estado: Value(estado),
      cliente: Value(cliente),
      telefono: Value(telefono),
      vendedor: Value(vendedor),
      tienda: Value(tienda),
      equipoNombre: Value(equipoNombre),
      precioBase: Value(precioBase),
      cantidad: Value(cantidad),
      descuento: Value(descuento),
      total: Value(total),
      validezDias: Value(validezDias),
      garantiaMeses: Value(garantiaMeses),
      mostrarPrecios: Value(mostrarPrecios),
      incluirProgramas: Value(incluirProgramas),
      notas: Value(notas),
      creada: Value(creada),
      pendiente: Value(pendiente),
      borrada: Value(borrada),
      reservado: Value(reservado),
    );
  }

  factory Cotizacion.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Cotizacion(
      id: serializer.fromJson<String>(json['id']),
      actualizado: serializer.fromJson<DateTime>(json['actualizado']),
      numero: serializer.fromJson<int>(json['numero']),
      tipo: $CotizacionesTable.$convertertipo.fromJson(
        serializer.fromJson<String>(json['tipo']),
      ),
      estado: $CotizacionesTable.$converterestado.fromJson(
        serializer.fromJson<String>(json['estado']),
      ),
      cliente: serializer.fromJson<String>(json['cliente']),
      telefono: serializer.fromJson<String>(json['telefono']),
      vendedor: serializer.fromJson<String>(json['vendedor']),
      tienda: serializer.fromJson<String>(json['tienda']),
      equipoNombre: serializer.fromJson<String>(json['equipoNombre']),
      precioBase: serializer.fromJson<int>(json['precioBase']),
      cantidad: serializer.fromJson<int>(json['cantidad']),
      descuento: serializer.fromJson<int>(json['descuento']),
      total: serializer.fromJson<int>(json['total']),
      validezDias: serializer.fromJson<int>(json['validezDias']),
      garantiaMeses: serializer.fromJson<int>(json['garantiaMeses']),
      mostrarPrecios: serializer.fromJson<bool>(json['mostrarPrecios']),
      incluirProgramas: serializer.fromJson<bool>(json['incluirProgramas']),
      notas: serializer.fromJson<String>(json['notas']),
      creada: serializer.fromJson<DateTime>(json['creada']),
      pendiente: serializer.fromJson<bool>(json['pendiente']),
      borrada: serializer.fromJson<bool>(json['borrada']),
      reservado: serializer.fromJson<bool>(json['reservado']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'actualizado': serializer.toJson<DateTime>(actualizado),
      'numero': serializer.toJson<int>(numero),
      'tipo': serializer.toJson<String>(
        $CotizacionesTable.$convertertipo.toJson(tipo),
      ),
      'estado': serializer.toJson<String>(
        $CotizacionesTable.$converterestado.toJson(estado),
      ),
      'cliente': serializer.toJson<String>(cliente),
      'telefono': serializer.toJson<String>(telefono),
      'vendedor': serializer.toJson<String>(vendedor),
      'tienda': serializer.toJson<String>(tienda),
      'equipoNombre': serializer.toJson<String>(equipoNombre),
      'precioBase': serializer.toJson<int>(precioBase),
      'cantidad': serializer.toJson<int>(cantidad),
      'descuento': serializer.toJson<int>(descuento),
      'total': serializer.toJson<int>(total),
      'validezDias': serializer.toJson<int>(validezDias),
      'garantiaMeses': serializer.toJson<int>(garantiaMeses),
      'mostrarPrecios': serializer.toJson<bool>(mostrarPrecios),
      'incluirProgramas': serializer.toJson<bool>(incluirProgramas),
      'notas': serializer.toJson<String>(notas),
      'creada': serializer.toJson<DateTime>(creada),
      'pendiente': serializer.toJson<bool>(pendiente),
      'borrada': serializer.toJson<bool>(borrada),
      'reservado': serializer.toJson<bool>(reservado),
    };
  }

  Cotizacion copyWith({
    String? id,
    DateTime? actualizado,
    int? numero,
    TipoCotizacion? tipo,
    EstadoCotizacion? estado,
    String? cliente,
    String? telefono,
    String? vendedor,
    String? tienda,
    String? equipoNombre,
    int? precioBase,
    int? cantidad,
    int? descuento,
    int? total,
    int? validezDias,
    int? garantiaMeses,
    bool? mostrarPrecios,
    bool? incluirProgramas,
    String? notas,
    DateTime? creada,
    bool? pendiente,
    bool? borrada,
    bool? reservado,
  }) => Cotizacion(
    id: id ?? this.id,
    actualizado: actualizado ?? this.actualizado,
    numero: numero ?? this.numero,
    tipo: tipo ?? this.tipo,
    estado: estado ?? this.estado,
    cliente: cliente ?? this.cliente,
    telefono: telefono ?? this.telefono,
    vendedor: vendedor ?? this.vendedor,
    tienda: tienda ?? this.tienda,
    equipoNombre: equipoNombre ?? this.equipoNombre,
    precioBase: precioBase ?? this.precioBase,
    cantidad: cantidad ?? this.cantidad,
    descuento: descuento ?? this.descuento,
    total: total ?? this.total,
    validezDias: validezDias ?? this.validezDias,
    garantiaMeses: garantiaMeses ?? this.garantiaMeses,
    mostrarPrecios: mostrarPrecios ?? this.mostrarPrecios,
    incluirProgramas: incluirProgramas ?? this.incluirProgramas,
    notas: notas ?? this.notas,
    creada: creada ?? this.creada,
    pendiente: pendiente ?? this.pendiente,
    borrada: borrada ?? this.borrada,
    reservado: reservado ?? this.reservado,
  );
  Cotizacion copyWithCompanion(CotizacionesCompanion data) {
    return Cotizacion(
      id: data.id.present ? data.id.value : this.id,
      actualizado: data.actualizado.present
          ? data.actualizado.value
          : this.actualizado,
      numero: data.numero.present ? data.numero.value : this.numero,
      tipo: data.tipo.present ? data.tipo.value : this.tipo,
      estado: data.estado.present ? data.estado.value : this.estado,
      cliente: data.cliente.present ? data.cliente.value : this.cliente,
      telefono: data.telefono.present ? data.telefono.value : this.telefono,
      vendedor: data.vendedor.present ? data.vendedor.value : this.vendedor,
      tienda: data.tienda.present ? data.tienda.value : this.tienda,
      equipoNombre: data.equipoNombre.present
          ? data.equipoNombre.value
          : this.equipoNombre,
      precioBase: data.precioBase.present
          ? data.precioBase.value
          : this.precioBase,
      cantidad: data.cantidad.present ? data.cantidad.value : this.cantidad,
      descuento: data.descuento.present ? data.descuento.value : this.descuento,
      total: data.total.present ? data.total.value : this.total,
      validezDias: data.validezDias.present
          ? data.validezDias.value
          : this.validezDias,
      garantiaMeses: data.garantiaMeses.present
          ? data.garantiaMeses.value
          : this.garantiaMeses,
      mostrarPrecios: data.mostrarPrecios.present
          ? data.mostrarPrecios.value
          : this.mostrarPrecios,
      incluirProgramas: data.incluirProgramas.present
          ? data.incluirProgramas.value
          : this.incluirProgramas,
      notas: data.notas.present ? data.notas.value : this.notas,
      creada: data.creada.present ? data.creada.value : this.creada,
      pendiente: data.pendiente.present ? data.pendiente.value : this.pendiente,
      borrada: data.borrada.present ? data.borrada.value : this.borrada,
      reservado: data.reservado.present ? data.reservado.value : this.reservado,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Cotizacion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('numero: $numero, ')
          ..write('tipo: $tipo, ')
          ..write('estado: $estado, ')
          ..write('cliente: $cliente, ')
          ..write('telefono: $telefono, ')
          ..write('vendedor: $vendedor, ')
          ..write('tienda: $tienda, ')
          ..write('equipoNombre: $equipoNombre, ')
          ..write('precioBase: $precioBase, ')
          ..write('cantidad: $cantidad, ')
          ..write('descuento: $descuento, ')
          ..write('total: $total, ')
          ..write('validezDias: $validezDias, ')
          ..write('garantiaMeses: $garantiaMeses, ')
          ..write('mostrarPrecios: $mostrarPrecios, ')
          ..write('incluirProgramas: $incluirProgramas, ')
          ..write('notas: $notas, ')
          ..write('creada: $creada, ')
          ..write('pendiente: $pendiente, ')
          ..write('borrada: $borrada, ')
          ..write('reservado: $reservado')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hashAll([
    id,
    actualizado,
    numero,
    tipo,
    estado,
    cliente,
    telefono,
    vendedor,
    tienda,
    equipoNombre,
    precioBase,
    cantidad,
    descuento,
    total,
    validezDias,
    garantiaMeses,
    mostrarPrecios,
    incluirProgramas,
    notas,
    creada,
    pendiente,
    borrada,
    reservado,
  ]);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Cotizacion &&
          other.id == this.id &&
          other.actualizado == this.actualizado &&
          other.numero == this.numero &&
          other.tipo == this.tipo &&
          other.estado == this.estado &&
          other.cliente == this.cliente &&
          other.telefono == this.telefono &&
          other.vendedor == this.vendedor &&
          other.tienda == this.tienda &&
          other.equipoNombre == this.equipoNombre &&
          other.precioBase == this.precioBase &&
          other.cantidad == this.cantidad &&
          other.descuento == this.descuento &&
          other.total == this.total &&
          other.validezDias == this.validezDias &&
          other.garantiaMeses == this.garantiaMeses &&
          other.mostrarPrecios == this.mostrarPrecios &&
          other.incluirProgramas == this.incluirProgramas &&
          other.notas == this.notas &&
          other.creada == this.creada &&
          other.pendiente == this.pendiente &&
          other.borrada == this.borrada &&
          other.reservado == this.reservado);
}

class CotizacionesCompanion extends UpdateCompanion<Cotizacion> {
  final Value<String> id;
  final Value<DateTime> actualizado;
  final Value<int> numero;
  final Value<TipoCotizacion> tipo;
  final Value<EstadoCotizacion> estado;
  final Value<String> cliente;
  final Value<String> telefono;
  final Value<String> vendedor;
  final Value<String> tienda;
  final Value<String> equipoNombre;
  final Value<int> precioBase;
  final Value<int> cantidad;
  final Value<int> descuento;
  final Value<int> total;
  final Value<int> validezDias;
  final Value<int> garantiaMeses;
  final Value<bool> mostrarPrecios;
  final Value<bool> incluirProgramas;
  final Value<String> notas;
  final Value<DateTime> creada;
  final Value<bool> pendiente;
  final Value<bool> borrada;
  final Value<bool> reservado;
  final Value<int> rowid;
  const CotizacionesCompanion({
    this.id = const Value.absent(),
    this.actualizado = const Value.absent(),
    this.numero = const Value.absent(),
    this.tipo = const Value.absent(),
    this.estado = const Value.absent(),
    this.cliente = const Value.absent(),
    this.telefono = const Value.absent(),
    this.vendedor = const Value.absent(),
    this.tienda = const Value.absent(),
    this.equipoNombre = const Value.absent(),
    this.precioBase = const Value.absent(),
    this.cantidad = const Value.absent(),
    this.descuento = const Value.absent(),
    this.total = const Value.absent(),
    this.validezDias = const Value.absent(),
    this.garantiaMeses = const Value.absent(),
    this.mostrarPrecios = const Value.absent(),
    this.incluirProgramas = const Value.absent(),
    this.notas = const Value.absent(),
    this.creada = const Value.absent(),
    this.pendiente = const Value.absent(),
    this.borrada = const Value.absent(),
    this.reservado = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  CotizacionesCompanion.insert({
    required String id,
    this.actualizado = const Value.absent(),
    required int numero,
    required TipoCotizacion tipo,
    required EstadoCotizacion estado,
    this.cliente = const Value.absent(),
    this.telefono = const Value.absent(),
    this.vendedor = const Value.absent(),
    this.tienda = const Value.absent(),
    this.equipoNombre = const Value.absent(),
    this.precioBase = const Value.absent(),
    this.cantidad = const Value.absent(),
    this.descuento = const Value.absent(),
    required int total,
    this.validezDias = const Value.absent(),
    required int garantiaMeses,
    this.mostrarPrecios = const Value.absent(),
    this.incluirProgramas = const Value.absent(),
    this.notas = const Value.absent(),
    required DateTime creada,
    this.pendiente = const Value.absent(),
    this.borrada = const Value.absent(),
    this.reservado = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       numero = Value(numero),
       tipo = Value(tipo),
       estado = Value(estado),
       total = Value(total),
       garantiaMeses = Value(garantiaMeses),
       creada = Value(creada);
  static Insertable<Cotizacion> custom({
    Expression<String>? id,
    Expression<DateTime>? actualizado,
    Expression<int>? numero,
    Expression<String>? tipo,
    Expression<String>? estado,
    Expression<String>? cliente,
    Expression<String>? telefono,
    Expression<String>? vendedor,
    Expression<String>? tienda,
    Expression<String>? equipoNombre,
    Expression<int>? precioBase,
    Expression<int>? cantidad,
    Expression<int>? descuento,
    Expression<int>? total,
    Expression<int>? validezDias,
    Expression<int>? garantiaMeses,
    Expression<bool>? mostrarPrecios,
    Expression<bool>? incluirProgramas,
    Expression<String>? notas,
    Expression<DateTime>? creada,
    Expression<bool>? pendiente,
    Expression<bool>? borrada,
    Expression<bool>? reservado,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (actualizado != null) 'actualizado': actualizado,
      if (numero != null) 'numero': numero,
      if (tipo != null) 'tipo': tipo,
      if (estado != null) 'estado': estado,
      if (cliente != null) 'cliente': cliente,
      if (telefono != null) 'telefono': telefono,
      if (vendedor != null) 'vendedor': vendedor,
      if (tienda != null) 'tienda': tienda,
      if (equipoNombre != null) 'equipo_nombre': equipoNombre,
      if (precioBase != null) 'precio_base': precioBase,
      if (cantidad != null) 'cantidad': cantidad,
      if (descuento != null) 'descuento': descuento,
      if (total != null) 'total': total,
      if (validezDias != null) 'validez_dias': validezDias,
      if (garantiaMeses != null) 'garantia_meses': garantiaMeses,
      if (mostrarPrecios != null) 'mostrar_precios': mostrarPrecios,
      if (incluirProgramas != null) 'incluir_programas': incluirProgramas,
      if (notas != null) 'notas': notas,
      if (creada != null) 'creada': creada,
      if (pendiente != null) 'pendiente': pendiente,
      if (borrada != null) 'borrada': borrada,
      if (reservado != null) 'reservado': reservado,
      if (rowid != null) 'rowid': rowid,
    });
  }

  CotizacionesCompanion copyWith({
    Value<String>? id,
    Value<DateTime>? actualizado,
    Value<int>? numero,
    Value<TipoCotizacion>? tipo,
    Value<EstadoCotizacion>? estado,
    Value<String>? cliente,
    Value<String>? telefono,
    Value<String>? vendedor,
    Value<String>? tienda,
    Value<String>? equipoNombre,
    Value<int>? precioBase,
    Value<int>? cantidad,
    Value<int>? descuento,
    Value<int>? total,
    Value<int>? validezDias,
    Value<int>? garantiaMeses,
    Value<bool>? mostrarPrecios,
    Value<bool>? incluirProgramas,
    Value<String>? notas,
    Value<DateTime>? creada,
    Value<bool>? pendiente,
    Value<bool>? borrada,
    Value<bool>? reservado,
    Value<int>? rowid,
  }) {
    return CotizacionesCompanion(
      id: id ?? this.id,
      actualizado: actualizado ?? this.actualizado,
      numero: numero ?? this.numero,
      tipo: tipo ?? this.tipo,
      estado: estado ?? this.estado,
      cliente: cliente ?? this.cliente,
      telefono: telefono ?? this.telefono,
      vendedor: vendedor ?? this.vendedor,
      tienda: tienda ?? this.tienda,
      equipoNombre: equipoNombre ?? this.equipoNombre,
      precioBase: precioBase ?? this.precioBase,
      cantidad: cantidad ?? this.cantidad,
      descuento: descuento ?? this.descuento,
      total: total ?? this.total,
      validezDias: validezDias ?? this.validezDias,
      garantiaMeses: garantiaMeses ?? this.garantiaMeses,
      mostrarPrecios: mostrarPrecios ?? this.mostrarPrecios,
      incluirProgramas: incluirProgramas ?? this.incluirProgramas,
      notas: notas ?? this.notas,
      creada: creada ?? this.creada,
      pendiente: pendiente ?? this.pendiente,
      borrada: borrada ?? this.borrada,
      reservado: reservado ?? this.reservado,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (actualizado.present) {
      map['actualizado'] = Variable<DateTime>(actualizado.value);
    }
    if (numero.present) {
      map['numero'] = Variable<int>(numero.value);
    }
    if (tipo.present) {
      map['tipo'] = Variable<String>(
        $CotizacionesTable.$convertertipo.toSql(tipo.value),
      );
    }
    if (estado.present) {
      map['estado'] = Variable<String>(
        $CotizacionesTable.$converterestado.toSql(estado.value),
      );
    }
    if (cliente.present) {
      map['cliente'] = Variable<String>(cliente.value);
    }
    if (telefono.present) {
      map['telefono'] = Variable<String>(telefono.value);
    }
    if (vendedor.present) {
      map['vendedor'] = Variable<String>(vendedor.value);
    }
    if (tienda.present) {
      map['tienda'] = Variable<String>(tienda.value);
    }
    if (equipoNombre.present) {
      map['equipo_nombre'] = Variable<String>(equipoNombre.value);
    }
    if (precioBase.present) {
      map['precio_base'] = Variable<int>(precioBase.value);
    }
    if (cantidad.present) {
      map['cantidad'] = Variable<int>(cantidad.value);
    }
    if (descuento.present) {
      map['descuento'] = Variable<int>(descuento.value);
    }
    if (total.present) {
      map['total'] = Variable<int>(total.value);
    }
    if (validezDias.present) {
      map['validez_dias'] = Variable<int>(validezDias.value);
    }
    if (garantiaMeses.present) {
      map['garantia_meses'] = Variable<int>(garantiaMeses.value);
    }
    if (mostrarPrecios.present) {
      map['mostrar_precios'] = Variable<bool>(mostrarPrecios.value);
    }
    if (incluirProgramas.present) {
      map['incluir_programas'] = Variable<bool>(incluirProgramas.value);
    }
    if (notas.present) {
      map['notas'] = Variable<String>(notas.value);
    }
    if (creada.present) {
      map['creada'] = Variable<DateTime>(creada.value);
    }
    if (pendiente.present) {
      map['pendiente'] = Variable<bool>(pendiente.value);
    }
    if (borrada.present) {
      map['borrada'] = Variable<bool>(borrada.value);
    }
    if (reservado.present) {
      map['reservado'] = Variable<bool>(reservado.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('CotizacionesCompanion(')
          ..write('id: $id, ')
          ..write('actualizado: $actualizado, ')
          ..write('numero: $numero, ')
          ..write('tipo: $tipo, ')
          ..write('estado: $estado, ')
          ..write('cliente: $cliente, ')
          ..write('telefono: $telefono, ')
          ..write('vendedor: $vendedor, ')
          ..write('tienda: $tienda, ')
          ..write('equipoNombre: $equipoNombre, ')
          ..write('precioBase: $precioBase, ')
          ..write('cantidad: $cantidad, ')
          ..write('descuento: $descuento, ')
          ..write('total: $total, ')
          ..write('validezDias: $validezDias, ')
          ..write('garantiaMeses: $garantiaMeses, ')
          ..write('mostrarPrecios: $mostrarPrecios, ')
          ..write('incluirProgramas: $incluirProgramas, ')
          ..write('notas: $notas, ')
          ..write('creada: $creada, ')
          ..write('pendiente: $pendiente, ')
          ..write('borrada: $borrada, ')
          ..write('reservado: $reservado, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $CotizacionItemsTable extends CotizacionItems
    with TableInfo<$CotizacionItemsTable, CotizacionItem> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $CotizacionItemsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _cotizacionIdMeta = const VerificationMeta(
    'cotizacionId',
  );
  @override
  late final GeneratedColumn<String> cotizacionId = GeneratedColumn<String>(
    'cotizacion_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES cotizaciones (id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _ordenMeta = const VerificationMeta('orden');
  @override
  late final GeneratedColumn<int> orden = GeneratedColumn<int>(
    'orden',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<TipoParte, String> tipo =
      GeneratedColumn<String>(
        'tipo',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<TipoParte>($CotizacionItemsTable.$convertertipo);
  static const VerificationMeta _nombreMeta = const VerificationMeta('nombre');
  @override
  late final GeneratedColumn<String> nombre = GeneratedColumn<String>(
    'nombre',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _detalleMeta = const VerificationMeta(
    'detalle',
  );
  @override
  late final GeneratedColumn<String> detalle = GeneratedColumn<String>(
    'detalle',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant(''),
  );
  static const VerificationMeta _precioMeta = const VerificationMeta('precio');
  @override
  late final GeneratedColumn<int> precio = GeneratedColumn<int>(
    'precio',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _cantidadMeta = const VerificationMeta(
    'cantidad',
  );
  @override
  late final GeneratedColumn<int> cantidad = GeneratedColumn<int>(
    'cantidad',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(1),
  );
  static const VerificationMeta _origenIdMeta = const VerificationMeta(
    'origenId',
  );
  @override
  late final GeneratedColumn<String> origenId = GeneratedColumn<String>(
    'origen_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _incluidoIdMeta = const VerificationMeta(
    'incluidoId',
  );
  @override
  late final GeneratedColumn<String> incluidoId = GeneratedColumn<String>(
    'incluido_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _quitadoMeta = const VerificationMeta(
    'quitado',
  );
  @override
  late final GeneratedColumn<bool> quitado = GeneratedColumn<bool>(
    'quitado',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("quitado" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    cotizacionId,
    orden,
    tipo,
    nombre,
    detalle,
    precio,
    cantidad,
    origenId,
    incluidoId,
    quitado,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'cotizacion_items';
  @override
  VerificationContext validateIntegrity(
    Insertable<CotizacionItem> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('cotizacion_id')) {
      context.handle(
        _cotizacionIdMeta,
        cotizacionId.isAcceptableOrUnknown(
          data['cotizacion_id']!,
          _cotizacionIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_cotizacionIdMeta);
    }
    if (data.containsKey('orden')) {
      context.handle(
        _ordenMeta,
        orden.isAcceptableOrUnknown(data['orden']!, _ordenMeta),
      );
    } else if (isInserting) {
      context.missing(_ordenMeta);
    }
    if (data.containsKey('nombre')) {
      context.handle(
        _nombreMeta,
        nombre.isAcceptableOrUnknown(data['nombre']!, _nombreMeta),
      );
    } else if (isInserting) {
      context.missing(_nombreMeta);
    }
    if (data.containsKey('detalle')) {
      context.handle(
        _detalleMeta,
        detalle.isAcceptableOrUnknown(data['detalle']!, _detalleMeta),
      );
    }
    if (data.containsKey('precio')) {
      context.handle(
        _precioMeta,
        precio.isAcceptableOrUnknown(data['precio']!, _precioMeta),
      );
    } else if (isInserting) {
      context.missing(_precioMeta);
    }
    if (data.containsKey('cantidad')) {
      context.handle(
        _cantidadMeta,
        cantidad.isAcceptableOrUnknown(data['cantidad']!, _cantidadMeta),
      );
    }
    if (data.containsKey('origen_id')) {
      context.handle(
        _origenIdMeta,
        origenId.isAcceptableOrUnknown(data['origen_id']!, _origenIdMeta),
      );
    }
    if (data.containsKey('incluido_id')) {
      context.handle(
        _incluidoIdMeta,
        incluidoId.isAcceptableOrUnknown(data['incluido_id']!, _incluidoIdMeta),
      );
    }
    if (data.containsKey('quitado')) {
      context.handle(
        _quitadoMeta,
        quitado.isAcceptableOrUnknown(data['quitado']!, _quitadoMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  CotizacionItem map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return CotizacionItem(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      cotizacionId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}cotizacion_id'],
      )!,
      orden: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}orden'],
      )!,
      tipo: $CotizacionItemsTable.$convertertipo.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}tipo'],
        )!,
      ),
      nombre: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nombre'],
      )!,
      detalle: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}detalle'],
      )!,
      precio: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}precio'],
      )!,
      cantidad: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}cantidad'],
      )!,
      origenId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}origen_id'],
      ),
      incluidoId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}incluido_id'],
      ),
      quitado: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}quitado'],
      )!,
    );
  }

  @override
  $CotizacionItemsTable createAlias(String alias) {
    return $CotizacionItemsTable(attachedDatabase, alias);
  }

  static JsonTypeConverter2<TipoParte, String, String> $convertertipo =
      const EnumNameConverter<TipoParte>(TipoParte.values);
}

class CotizacionItem extends DataClass implements Insertable<CotizacionItem> {
  final String id;
  final String cotizacionId;
  final int orden;
  final TipoParte tipo;
  final String nombre;
  final String detalle;

  /// Lo que suma (o resta) al total cada unidad
  final int precio;
  final int cantidad;

  /// Componente o laptop de origen
  final String? origenId;

  /// Parte del equipo base que ocupa (o cambió) este renglón
  final String? incluidoId;

  /// Parte del equipo base que el cliente no quiso
  final bool quitado;
  const CotizacionItem({
    required this.id,
    required this.cotizacionId,
    required this.orden,
    required this.tipo,
    required this.nombre,
    required this.detalle,
    required this.precio,
    required this.cantidad,
    this.origenId,
    this.incluidoId,
    required this.quitado,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['cotizacion_id'] = Variable<String>(cotizacionId);
    map['orden'] = Variable<int>(orden);
    {
      map['tipo'] = Variable<String>(
        $CotizacionItemsTable.$convertertipo.toSql(tipo),
      );
    }
    map['nombre'] = Variable<String>(nombre);
    map['detalle'] = Variable<String>(detalle);
    map['precio'] = Variable<int>(precio);
    map['cantidad'] = Variable<int>(cantidad);
    if (!nullToAbsent || origenId != null) {
      map['origen_id'] = Variable<String>(origenId);
    }
    if (!nullToAbsent || incluidoId != null) {
      map['incluido_id'] = Variable<String>(incluidoId);
    }
    map['quitado'] = Variable<bool>(quitado);
    return map;
  }

  CotizacionItemsCompanion toCompanion(bool nullToAbsent) {
    return CotizacionItemsCompanion(
      id: Value(id),
      cotizacionId: Value(cotizacionId),
      orden: Value(orden),
      tipo: Value(tipo),
      nombre: Value(nombre),
      detalle: Value(detalle),
      precio: Value(precio),
      cantidad: Value(cantidad),
      origenId: origenId == null && nullToAbsent
          ? const Value.absent()
          : Value(origenId),
      incluidoId: incluidoId == null && nullToAbsent
          ? const Value.absent()
          : Value(incluidoId),
      quitado: Value(quitado),
    );
  }

  factory CotizacionItem.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return CotizacionItem(
      id: serializer.fromJson<String>(json['id']),
      cotizacionId: serializer.fromJson<String>(json['cotizacionId']),
      orden: serializer.fromJson<int>(json['orden']),
      tipo: $CotizacionItemsTable.$convertertipo.fromJson(
        serializer.fromJson<String>(json['tipo']),
      ),
      nombre: serializer.fromJson<String>(json['nombre']),
      detalle: serializer.fromJson<String>(json['detalle']),
      precio: serializer.fromJson<int>(json['precio']),
      cantidad: serializer.fromJson<int>(json['cantidad']),
      origenId: serializer.fromJson<String?>(json['origenId']),
      incluidoId: serializer.fromJson<String?>(json['incluidoId']),
      quitado: serializer.fromJson<bool>(json['quitado']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'cotizacionId': serializer.toJson<String>(cotizacionId),
      'orden': serializer.toJson<int>(orden),
      'tipo': serializer.toJson<String>(
        $CotizacionItemsTable.$convertertipo.toJson(tipo),
      ),
      'nombre': serializer.toJson<String>(nombre),
      'detalle': serializer.toJson<String>(detalle),
      'precio': serializer.toJson<int>(precio),
      'cantidad': serializer.toJson<int>(cantidad),
      'origenId': serializer.toJson<String?>(origenId),
      'incluidoId': serializer.toJson<String?>(incluidoId),
      'quitado': serializer.toJson<bool>(quitado),
    };
  }

  CotizacionItem copyWith({
    String? id,
    String? cotizacionId,
    int? orden,
    TipoParte? tipo,
    String? nombre,
    String? detalle,
    int? precio,
    int? cantidad,
    Value<String?> origenId = const Value.absent(),
    Value<String?> incluidoId = const Value.absent(),
    bool? quitado,
  }) => CotizacionItem(
    id: id ?? this.id,
    cotizacionId: cotizacionId ?? this.cotizacionId,
    orden: orden ?? this.orden,
    tipo: tipo ?? this.tipo,
    nombre: nombre ?? this.nombre,
    detalle: detalle ?? this.detalle,
    precio: precio ?? this.precio,
    cantidad: cantidad ?? this.cantidad,
    origenId: origenId.present ? origenId.value : this.origenId,
    incluidoId: incluidoId.present ? incluidoId.value : this.incluidoId,
    quitado: quitado ?? this.quitado,
  );
  CotizacionItem copyWithCompanion(CotizacionItemsCompanion data) {
    return CotizacionItem(
      id: data.id.present ? data.id.value : this.id,
      cotizacionId: data.cotizacionId.present
          ? data.cotizacionId.value
          : this.cotizacionId,
      orden: data.orden.present ? data.orden.value : this.orden,
      tipo: data.tipo.present ? data.tipo.value : this.tipo,
      nombre: data.nombre.present ? data.nombre.value : this.nombre,
      detalle: data.detalle.present ? data.detalle.value : this.detalle,
      precio: data.precio.present ? data.precio.value : this.precio,
      cantidad: data.cantidad.present ? data.cantidad.value : this.cantidad,
      origenId: data.origenId.present ? data.origenId.value : this.origenId,
      incluidoId: data.incluidoId.present
          ? data.incluidoId.value
          : this.incluidoId,
      quitado: data.quitado.present ? data.quitado.value : this.quitado,
    );
  }

  @override
  String toString() {
    return (StringBuffer('CotizacionItem(')
          ..write('id: $id, ')
          ..write('cotizacionId: $cotizacionId, ')
          ..write('orden: $orden, ')
          ..write('tipo: $tipo, ')
          ..write('nombre: $nombre, ')
          ..write('detalle: $detalle, ')
          ..write('precio: $precio, ')
          ..write('cantidad: $cantidad, ')
          ..write('origenId: $origenId, ')
          ..write('incluidoId: $incluidoId, ')
          ..write('quitado: $quitado')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    cotizacionId,
    orden,
    tipo,
    nombre,
    detalle,
    precio,
    cantidad,
    origenId,
    incluidoId,
    quitado,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CotizacionItem &&
          other.id == this.id &&
          other.cotizacionId == this.cotizacionId &&
          other.orden == this.orden &&
          other.tipo == this.tipo &&
          other.nombre == this.nombre &&
          other.detalle == this.detalle &&
          other.precio == this.precio &&
          other.cantidad == this.cantidad &&
          other.origenId == this.origenId &&
          other.incluidoId == this.incluidoId &&
          other.quitado == this.quitado);
}

class CotizacionItemsCompanion extends UpdateCompanion<CotizacionItem> {
  final Value<String> id;
  final Value<String> cotizacionId;
  final Value<int> orden;
  final Value<TipoParte> tipo;
  final Value<String> nombre;
  final Value<String> detalle;
  final Value<int> precio;
  final Value<int> cantidad;
  final Value<String?> origenId;
  final Value<String?> incluidoId;
  final Value<bool> quitado;
  final Value<int> rowid;
  const CotizacionItemsCompanion({
    this.id = const Value.absent(),
    this.cotizacionId = const Value.absent(),
    this.orden = const Value.absent(),
    this.tipo = const Value.absent(),
    this.nombre = const Value.absent(),
    this.detalle = const Value.absent(),
    this.precio = const Value.absent(),
    this.cantidad = const Value.absent(),
    this.origenId = const Value.absent(),
    this.incluidoId = const Value.absent(),
    this.quitado = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  CotizacionItemsCompanion.insert({
    required String id,
    required String cotizacionId,
    required int orden,
    required TipoParte tipo,
    required String nombre,
    this.detalle = const Value.absent(),
    required int precio,
    this.cantidad = const Value.absent(),
    this.origenId = const Value.absent(),
    this.incluidoId = const Value.absent(),
    this.quitado = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       cotizacionId = Value(cotizacionId),
       orden = Value(orden),
       tipo = Value(tipo),
       nombre = Value(nombre),
       precio = Value(precio);
  static Insertable<CotizacionItem> custom({
    Expression<String>? id,
    Expression<String>? cotizacionId,
    Expression<int>? orden,
    Expression<String>? tipo,
    Expression<String>? nombre,
    Expression<String>? detalle,
    Expression<int>? precio,
    Expression<int>? cantidad,
    Expression<String>? origenId,
    Expression<String>? incluidoId,
    Expression<bool>? quitado,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (cotizacionId != null) 'cotizacion_id': cotizacionId,
      if (orden != null) 'orden': orden,
      if (tipo != null) 'tipo': tipo,
      if (nombre != null) 'nombre': nombre,
      if (detalle != null) 'detalle': detalle,
      if (precio != null) 'precio': precio,
      if (cantidad != null) 'cantidad': cantidad,
      if (origenId != null) 'origen_id': origenId,
      if (incluidoId != null) 'incluido_id': incluidoId,
      if (quitado != null) 'quitado': quitado,
      if (rowid != null) 'rowid': rowid,
    });
  }

  CotizacionItemsCompanion copyWith({
    Value<String>? id,
    Value<String>? cotizacionId,
    Value<int>? orden,
    Value<TipoParte>? tipo,
    Value<String>? nombre,
    Value<String>? detalle,
    Value<int>? precio,
    Value<int>? cantidad,
    Value<String?>? origenId,
    Value<String?>? incluidoId,
    Value<bool>? quitado,
    Value<int>? rowid,
  }) {
    return CotizacionItemsCompanion(
      id: id ?? this.id,
      cotizacionId: cotizacionId ?? this.cotizacionId,
      orden: orden ?? this.orden,
      tipo: tipo ?? this.tipo,
      nombre: nombre ?? this.nombre,
      detalle: detalle ?? this.detalle,
      precio: precio ?? this.precio,
      cantidad: cantidad ?? this.cantidad,
      origenId: origenId ?? this.origenId,
      incluidoId: incluidoId ?? this.incluidoId,
      quitado: quitado ?? this.quitado,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (cotizacionId.present) {
      map['cotizacion_id'] = Variable<String>(cotizacionId.value);
    }
    if (orden.present) {
      map['orden'] = Variable<int>(orden.value);
    }
    if (tipo.present) {
      map['tipo'] = Variable<String>(
        $CotizacionItemsTable.$convertertipo.toSql(tipo.value),
      );
    }
    if (nombre.present) {
      map['nombre'] = Variable<String>(nombre.value);
    }
    if (detalle.present) {
      map['detalle'] = Variable<String>(detalle.value);
    }
    if (precio.present) {
      map['precio'] = Variable<int>(precio.value);
    }
    if (cantidad.present) {
      map['cantidad'] = Variable<int>(cantidad.value);
    }
    if (origenId.present) {
      map['origen_id'] = Variable<String>(origenId.value);
    }
    if (incluidoId.present) {
      map['incluido_id'] = Variable<String>(incluidoId.value);
    }
    if (quitado.present) {
      map['quitado'] = Variable<bool>(quitado.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('CotizacionItemsCompanion(')
          ..write('id: $id, ')
          ..write('cotizacionId: $cotizacionId, ')
          ..write('orden: $orden, ')
          ..write('tipo: $tipo, ')
          ..write('nombre: $nombre, ')
          ..write('detalle: $detalle, ')
          ..write('precio: $precio, ')
          ..write('cantidad: $cantidad, ')
          ..write('origenId: $origenId, ')
          ..write('incluidoId: $incluidoId, ')
          ..write('quitado: $quitado, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $AjustesTable extends Ajustes with TableInfo<$AjustesTable, Ajuste> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $AjustesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _claveMeta = const VerificationMeta('clave');
  @override
  late final GeneratedColumn<String> clave = GeneratedColumn<String>(
    'clave',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _valorMeta = const VerificationMeta('valor');
  @override
  late final GeneratedColumn<String> valor = GeneratedColumn<String>(
    'valor',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [clave, valor];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'ajustes';
  @override
  VerificationContext validateIntegrity(
    Insertable<Ajuste> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('clave')) {
      context.handle(
        _claveMeta,
        clave.isAcceptableOrUnknown(data['clave']!, _claveMeta),
      );
    } else if (isInserting) {
      context.missing(_claveMeta);
    }
    if (data.containsKey('valor')) {
      context.handle(
        _valorMeta,
        valor.isAcceptableOrUnknown(data['valor']!, _valorMeta),
      );
    } else if (isInserting) {
      context.missing(_valorMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {clave};
  @override
  Ajuste map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return Ajuste(
      clave: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}clave'],
      )!,
      valor: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}valor'],
      )!,
    );
  }

  @override
  $AjustesTable createAlias(String alias) {
    return $AjustesTable(attachedDatabase, alias);
  }
}

class Ajuste extends DataClass implements Insertable<Ajuste> {
  final String clave;
  final String valor;
  const Ajuste({required this.clave, required this.valor});
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['clave'] = Variable<String>(clave);
    map['valor'] = Variable<String>(valor);
    return map;
  }

  AjustesCompanion toCompanion(bool nullToAbsent) {
    return AjustesCompanion(clave: Value(clave), valor: Value(valor));
  }

  factory Ajuste.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return Ajuste(
      clave: serializer.fromJson<String>(json['clave']),
      valor: serializer.fromJson<String>(json['valor']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'clave': serializer.toJson<String>(clave),
      'valor': serializer.toJson<String>(valor),
    };
  }

  Ajuste copyWith({String? clave, String? valor}) =>
      Ajuste(clave: clave ?? this.clave, valor: valor ?? this.valor);
  Ajuste copyWithCompanion(AjustesCompanion data) {
    return Ajuste(
      clave: data.clave.present ? data.clave.value : this.clave,
      valor: data.valor.present ? data.valor.value : this.valor,
    );
  }

  @override
  String toString() {
    return (StringBuffer('Ajuste(')
          ..write('clave: $clave, ')
          ..write('valor: $valor')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(clave, valor);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is Ajuste &&
          other.clave == this.clave &&
          other.valor == this.valor);
}

class AjustesCompanion extends UpdateCompanion<Ajuste> {
  final Value<String> clave;
  final Value<String> valor;
  final Value<int> rowid;
  const AjustesCompanion({
    this.clave = const Value.absent(),
    this.valor = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  AjustesCompanion.insert({
    required String clave,
    required String valor,
    this.rowid = const Value.absent(),
  }) : clave = Value(clave),
       valor = Value(valor);
  static Insertable<Ajuste> custom({
    Expression<String>? clave,
    Expression<String>? valor,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (clave != null) 'clave': clave,
      if (valor != null) 'valor': valor,
      if (rowid != null) 'rowid': rowid,
    });
  }

  AjustesCompanion copyWith({
    Value<String>? clave,
    Value<String>? valor,
    Value<int>? rowid,
  }) {
    return AjustesCompanion(
      clave: clave ?? this.clave,
      valor: valor ?? this.valor,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (clave.present) {
      map['clave'] = Variable<String>(clave.value);
    }
    if (valor.present) {
      map['valor'] = Variable<String>(valor.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('AjustesCompanion(')
          ..write('clave: $clave, ')
          ..write('valor: $valor, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

abstract class _$BaseDatos extends GeneratedDatabase {
  _$BaseDatos(QueryExecutor e) : super(e);
  $BaseDatosManager get managers => $BaseDatosManager(this);
  late final $ComponentesTable componentes = $ComponentesTable(this);
  late final $EquiposTable equipos = $EquiposTable(this);
  late final $EquipoPartesTable equipoPartes = $EquipoPartesTable(this);
  late final $LaptopsTable laptops = $LaptopsTable(this);
  late final $ProgramasTable programas = $ProgramasTable(this);
  late final $CotizacionesTable cotizaciones = $CotizacionesTable(this);
  late final $CotizacionItemsTable cotizacionItems = $CotizacionItemsTable(
    this,
  );
  late final $AjustesTable ajustes = $AjustesTable(this);
  @override
  Iterable<TableInfo<Table, Object?>> get allTables =>
      allSchemaEntities.whereType<TableInfo<Table, Object?>>();
  @override
  List<DatabaseSchemaEntity> get allSchemaEntities => [
    componentes,
    equipos,
    equipoPartes,
    laptops,
    programas,
    cotizaciones,
    cotizacionItems,
    ajustes,
  ];
  @override
  StreamQueryUpdateRules get streamUpdateRules => const StreamQueryUpdateRules([
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'equipos',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('equipo_partes', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'componentes',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('equipo_partes', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'cotizaciones',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('cotizacion_items', kind: UpdateKind.delete)],
    ),
  ]);
  @override
  DriftDatabaseOptions get options =>
      const DriftDatabaseOptions(storeDateTimeAsText: true);
}

typedef $$ComponentesTableCreateCompanionBuilder =
    ComponentesCompanion Function({
      required String id,
      Value<DateTime> actualizado,
      required TipoParte tipo,
      required String nombre,
      Value<String> detalle,
      Value<int?> precio,
      Value<String?> zocalo,
      Value<String?> tipoRam,
      Value<String?> imagen,
      Value<bool> activo,
      Value<int> rowid,
    });
typedef $$ComponentesTableUpdateCompanionBuilder =
    ComponentesCompanion Function({
      Value<String> id,
      Value<DateTime> actualizado,
      Value<TipoParte> tipo,
      Value<String> nombre,
      Value<String> detalle,
      Value<int?> precio,
      Value<String?> zocalo,
      Value<String?> tipoRam,
      Value<String?> imagen,
      Value<bool> activo,
      Value<int> rowid,
    });

final class $$ComponentesTableReferences
    extends BaseReferences<_$BaseDatos, $ComponentesTable, Componente> {
  $$ComponentesTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$EquipoPartesTable, List<EquipoParte>>
  _equipoPartesRefsTable(_$BaseDatos db) => MultiTypedResultKey.fromTable(
    db.equipoPartes,
    aliasName: 'componentes__id__equipo_partes__componente_id',
  );

  $$EquipoPartesTableProcessedTableManager get equipoPartesRefs {
    final manager = $$EquipoPartesTableTableManager(
      $_db,
      $_db.equipoPartes,
    ).filter((f) => f.componenteId.id.sqlEquals($_itemColumn<String>('id')!));

    final cache = $_typedResult.readTableOrNull(_equipoPartesRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$ComponentesTableFilterComposer
    extends Composer<_$BaseDatos, $ComponentesTable> {
  $$ComponentesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<TipoParte, TipoParte, String> get tipo =>
      $composableBuilder(
        column: $table.tipo,
        builder: (column) => ColumnWithTypeConverterFilters(column),
      );

  ColumnFilters<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get detalle => $composableBuilder(
    column: $table.detalle,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get zocalo => $composableBuilder(
    column: $table.zocalo,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tipoRam => $composableBuilder(
    column: $table.tipoRam,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get imagen => $composableBuilder(
    column: $table.imagen,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> equipoPartesRefs(
    Expression<bool> Function($$EquipoPartesTableFilterComposer f) f,
  ) {
    final $$EquipoPartesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.equipoPartes,
      getReferencedColumn: (t) => t.componenteId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquipoPartesTableFilterComposer(
            $db: $db,
            $table: $db.equipoPartes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$ComponentesTableOrderingComposer
    extends Composer<_$BaseDatos, $ComponentesTable> {
  $$ComponentesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tipo => $composableBuilder(
    column: $table.tipo,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get detalle => $composableBuilder(
    column: $table.detalle,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get zocalo => $composableBuilder(
    column: $table.zocalo,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tipoRam => $composableBuilder(
    column: $table.tipoRam,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get imagen => $composableBuilder(
    column: $table.imagen,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$ComponentesTableAnnotationComposer
    extends Composer<_$BaseDatos, $ComponentesTable> {
  $$ComponentesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<TipoParte, String> get tipo =>
      $composableBuilder(column: $table.tipo, builder: (column) => column);

  GeneratedColumn<String> get nombre =>
      $composableBuilder(column: $table.nombre, builder: (column) => column);

  GeneratedColumn<String> get detalle =>
      $composableBuilder(column: $table.detalle, builder: (column) => column);

  GeneratedColumn<int> get precio =>
      $composableBuilder(column: $table.precio, builder: (column) => column);

  GeneratedColumn<String> get zocalo =>
      $composableBuilder(column: $table.zocalo, builder: (column) => column);

  GeneratedColumn<String> get tipoRam =>
      $composableBuilder(column: $table.tipoRam, builder: (column) => column);

  GeneratedColumn<String> get imagen =>
      $composableBuilder(column: $table.imagen, builder: (column) => column);

  GeneratedColumn<bool> get activo =>
      $composableBuilder(column: $table.activo, builder: (column) => column);

  Expression<T> equipoPartesRefs<T extends Object>(
    Expression<T> Function($$EquipoPartesTableAnnotationComposer a) f,
  ) {
    final $$EquipoPartesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.equipoPartes,
      getReferencedColumn: (t) => t.componenteId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquipoPartesTableAnnotationComposer(
            $db: $db,
            $table: $db.equipoPartes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$ComponentesTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $ComponentesTable,
          Componente,
          $$ComponentesTableFilterComposer,
          $$ComponentesTableOrderingComposer,
          $$ComponentesTableAnnotationComposer,
          $$ComponentesTableCreateCompanionBuilder,
          $$ComponentesTableUpdateCompanionBuilder,
          (Componente, $$ComponentesTableReferences),
          Componente,
          PrefetchHooks Function({bool equipoPartesRefs})
        > {
  $$ComponentesTableTableManager(_$BaseDatos db, $ComponentesTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ComponentesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ComponentesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ComponentesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<DateTime> actualizado = const Value.absent(),
                Value<TipoParte> tipo = const Value.absent(),
                Value<String> nombre = const Value.absent(),
                Value<String> detalle = const Value.absent(),
                Value<int?> precio = const Value.absent(),
                Value<String?> zocalo = const Value.absent(),
                Value<String?> tipoRam = const Value.absent(),
                Value<String?> imagen = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ComponentesCompanion(
                id: id,
                actualizado: actualizado,
                tipo: tipo,
                nombre: nombre,
                detalle: detalle,
                precio: precio,
                zocalo: zocalo,
                tipoRam: tipoRam,
                imagen: imagen,
                activo: activo,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                Value<DateTime> actualizado = const Value.absent(),
                required TipoParte tipo,
                required String nombre,
                Value<String> detalle = const Value.absent(),
                Value<int?> precio = const Value.absent(),
                Value<String?> zocalo = const Value.absent(),
                Value<String?> tipoRam = const Value.absent(),
                Value<String?> imagen = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ComponentesCompanion.insert(
                id: id,
                actualizado: actualizado,
                tipo: tipo,
                nombre: nombre,
                detalle: detalle,
                precio: precio,
                zocalo: zocalo,
                tipoRam: tipoRam,
                imagen: imagen,
                activo: activo,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ComponentesTable, Componente>(table),
                  $$ComponentesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({equipoPartesRefs = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [if (equipoPartesRefs) db.equipoPartes],
              addJoins: null,
              getPrefetchedDataCallback: (items) async {
                return [
                  if (equipoPartesRefs)
                    await $_getPrefetchedDataByColumns<
                      Componente,
                      $ComponentesTable,
                      EquipoParte,
                      $EquipoPartesTable
                    >(
                      currentTable: table,
                      referencedTable: $$ComponentesTableReferences
                          ._equipoPartesRefsTable(db),
                      managerFromTypedResult: (p0) =>
                          $$ComponentesTableReferences(
                            db,
                            table,
                            p0,
                          ).equipoPartesRefs,
                      currentColumn: 'id',
                      referencedColumn: 'componente_id',
                      typedResults: items,
                    ),
                ];
              },
            );
          },
        ),
      );
}

typedef $$ComponentesTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $ComponentesTable,
      Componente,
      $$ComponentesTableFilterComposer,
      $$ComponentesTableOrderingComposer,
      $$ComponentesTableAnnotationComposer,
      $$ComponentesTableCreateCompanionBuilder,
      $$ComponentesTableUpdateCompanionBuilder,
      (Componente, $$ComponentesTableReferences),
      Componente,
      PrefetchHooks Function({bool equipoPartesRefs})
    >;
typedef $$EquiposTableCreateCompanionBuilder =
    EquiposCompanion Function({
      required String id,
      Value<DateTime> actualizado,
      required String nombre,
      required int precio,
      Value<int> garantiaMeses,
      Value<int> orden,
      Value<bool> activo,
      Value<int> rowid,
    });
typedef $$EquiposTableUpdateCompanionBuilder =
    EquiposCompanion Function({
      Value<String> id,
      Value<DateTime> actualizado,
      Value<String> nombre,
      Value<int> precio,
      Value<int> garantiaMeses,
      Value<int> orden,
      Value<bool> activo,
      Value<int> rowid,
    });

final class $$EquiposTableReferences
    extends BaseReferences<_$BaseDatos, $EquiposTable, Equipo> {
  $$EquiposTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$EquipoPartesTable, List<EquipoParte>>
  _equipoPartesRefsTable(_$BaseDatos db) => MultiTypedResultKey.fromTable(
    db.equipoPartes,
    aliasName: 'equipos__id__equipo_partes__equipo_id',
  );

  $$EquipoPartesTableProcessedTableManager get equipoPartesRefs {
    final manager = $$EquipoPartesTableTableManager(
      $_db,
      $_db.equipoPartes,
    ).filter((f) => f.equipoId.id.sqlEquals($_itemColumn<String>('id')!));

    final cache = $_typedResult.readTableOrNull(_equipoPartesRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$EquiposTableFilterComposer
    extends Composer<_$BaseDatos, $EquiposTable> {
  $$EquiposTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> equipoPartesRefs(
    Expression<bool> Function($$EquipoPartesTableFilterComposer f) f,
  ) {
    final $$EquipoPartesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.equipoPartes,
      getReferencedColumn: (t) => t.equipoId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquipoPartesTableFilterComposer(
            $db: $db,
            $table: $db.equipoPartes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$EquiposTableOrderingComposer
    extends Composer<_$BaseDatos, $EquiposTable> {
  $$EquiposTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$EquiposTableAnnotationComposer
    extends Composer<_$BaseDatos, $EquiposTable> {
  $$EquiposTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => column,
  );

  GeneratedColumn<String> get nombre =>
      $composableBuilder(column: $table.nombre, builder: (column) => column);

  GeneratedColumn<int> get precio =>
      $composableBuilder(column: $table.precio, builder: (column) => column);

  GeneratedColumn<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => column,
  );

  GeneratedColumn<int> get orden =>
      $composableBuilder(column: $table.orden, builder: (column) => column);

  GeneratedColumn<bool> get activo =>
      $composableBuilder(column: $table.activo, builder: (column) => column);

  Expression<T> equipoPartesRefs<T extends Object>(
    Expression<T> Function($$EquipoPartesTableAnnotationComposer a) f,
  ) {
    final $$EquipoPartesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.equipoPartes,
      getReferencedColumn: (t) => t.equipoId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquipoPartesTableAnnotationComposer(
            $db: $db,
            $table: $db.equipoPartes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$EquiposTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $EquiposTable,
          Equipo,
          $$EquiposTableFilterComposer,
          $$EquiposTableOrderingComposer,
          $$EquiposTableAnnotationComposer,
          $$EquiposTableCreateCompanionBuilder,
          $$EquiposTableUpdateCompanionBuilder,
          (Equipo, $$EquiposTableReferences),
          Equipo,
          PrefetchHooks Function({bool equipoPartesRefs})
        > {
  $$EquiposTableTableManager(_$BaseDatos db, $EquiposTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$EquiposTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$EquiposTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$EquiposTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<DateTime> actualizado = const Value.absent(),
                Value<String> nombre = const Value.absent(),
                Value<int> precio = const Value.absent(),
                Value<int> garantiaMeses = const Value.absent(),
                Value<int> orden = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => EquiposCompanion(
                id: id,
                actualizado: actualizado,
                nombre: nombre,
                precio: precio,
                garantiaMeses: garantiaMeses,
                orden: orden,
                activo: activo,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                Value<DateTime> actualizado = const Value.absent(),
                required String nombre,
                required int precio,
                Value<int> garantiaMeses = const Value.absent(),
                Value<int> orden = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => EquiposCompanion.insert(
                id: id,
                actualizado: actualizado,
                nombre: nombre,
                precio: precio,
                garantiaMeses: garantiaMeses,
                orden: orden,
                activo: activo,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$EquiposTable, Equipo>(table),
                  $$EquiposTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({equipoPartesRefs = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [if (equipoPartesRefs) db.equipoPartes],
              addJoins: null,
              getPrefetchedDataCallback: (items) async {
                return [
                  if (equipoPartesRefs)
                    await $_getPrefetchedDataByColumns<
                      Equipo,
                      $EquiposTable,
                      EquipoParte,
                      $EquipoPartesTable
                    >(
                      currentTable: table,
                      referencedTable: $$EquiposTableReferences
                          ._equipoPartesRefsTable(db),
                      managerFromTypedResult: (p0) => $$EquiposTableReferences(
                        db,
                        table,
                        p0,
                      ).equipoPartesRefs,
                      currentColumn: 'id',
                      referencedColumn: 'equipo_id',
                      typedResults: items,
                    ),
                ];
              },
            );
          },
        ),
      );
}

typedef $$EquiposTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $EquiposTable,
      Equipo,
      $$EquiposTableFilterComposer,
      $$EquiposTableOrderingComposer,
      $$EquiposTableAnnotationComposer,
      $$EquiposTableCreateCompanionBuilder,
      $$EquiposTableUpdateCompanionBuilder,
      (Equipo, $$EquiposTableReferences),
      Equipo,
      PrefetchHooks Function({bool equipoPartesRefs})
    >;
typedef $$EquipoPartesTableCreateCompanionBuilder =
    EquipoPartesCompanion Function({
      required String equipoId,
      required String componenteId,
      Value<int> rowid,
    });
typedef $$EquipoPartesTableUpdateCompanionBuilder =
    EquipoPartesCompanion Function({
      Value<String> equipoId,
      Value<String> componenteId,
      Value<int> rowid,
    });

final class $$EquipoPartesTableReferences
    extends BaseReferences<_$BaseDatos, $EquipoPartesTable, EquipoParte> {
  $$EquipoPartesTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static $EquiposTable _equipoIdTable(_$BaseDatos db) =>
      db.equipos.createAlias('equipo_partes__equipo_id__equipos__id');

  $$EquiposTableProcessedTableManager get equipoId {
    final $_column = $_itemColumn<String>('equipo_id')!;

    final manager = $$EquiposTableTableManager(
      $_db,
      $_db.equipos,
    ).filter((f) => f.id.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_equipoIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $ComponentesTable _componenteIdTable(_$BaseDatos db) => db.componentes
      .createAlias('equipo_partes__componente_id__componentes__id');

  $$ComponentesTableProcessedTableManager get componenteId {
    final $_column = $_itemColumn<String>('componente_id')!;

    final manager = $$ComponentesTableTableManager(
      $_db,
      $_db.componentes,
    ).filter((f) => f.id.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_componenteIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$EquipoPartesTableFilterComposer
    extends Composer<_$BaseDatos, $EquipoPartesTable> {
  $$EquipoPartesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  $$EquiposTableFilterComposer get equipoId {
    final $$EquiposTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.equipoId,
      referencedTable: $db.equipos,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquiposTableFilterComposer(
            $db: $db,
            $table: $db.equipos,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ComponentesTableFilterComposer get componenteId {
    final $$ComponentesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.componenteId,
      referencedTable: $db.componentes,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ComponentesTableFilterComposer(
            $db: $db,
            $table: $db.componentes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$EquipoPartesTableOrderingComposer
    extends Composer<_$BaseDatos, $EquipoPartesTable> {
  $$EquipoPartesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  $$EquiposTableOrderingComposer get equipoId {
    final $$EquiposTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.equipoId,
      referencedTable: $db.equipos,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquiposTableOrderingComposer(
            $db: $db,
            $table: $db.equipos,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ComponentesTableOrderingComposer get componenteId {
    final $$ComponentesTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.componenteId,
      referencedTable: $db.componentes,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ComponentesTableOrderingComposer(
            $db: $db,
            $table: $db.componentes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$EquipoPartesTableAnnotationComposer
    extends Composer<_$BaseDatos, $EquipoPartesTable> {
  $$EquipoPartesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  $$EquiposTableAnnotationComposer get equipoId {
    final $$EquiposTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.equipoId,
      referencedTable: $db.equipos,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$EquiposTableAnnotationComposer(
            $db: $db,
            $table: $db.equipos,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ComponentesTableAnnotationComposer get componenteId {
    final $$ComponentesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.componenteId,
      referencedTable: $db.componentes,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ComponentesTableAnnotationComposer(
            $db: $db,
            $table: $db.componentes,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$EquipoPartesTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $EquipoPartesTable,
          EquipoParte,
          $$EquipoPartesTableFilterComposer,
          $$EquipoPartesTableOrderingComposer,
          $$EquipoPartesTableAnnotationComposer,
          $$EquipoPartesTableCreateCompanionBuilder,
          $$EquipoPartesTableUpdateCompanionBuilder,
          (EquipoParte, $$EquipoPartesTableReferences),
          EquipoParte,
          PrefetchHooks Function({bool equipoId, bool componenteId})
        > {
  $$EquipoPartesTableTableManager(_$BaseDatos db, $EquipoPartesTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$EquipoPartesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$EquipoPartesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$EquipoPartesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> equipoId = const Value.absent(),
                Value<String> componenteId = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => EquipoPartesCompanion(
                equipoId: equipoId,
                componenteId: componenteId,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String equipoId,
                required String componenteId,
                Value<int> rowid = const Value.absent(),
              }) => EquipoPartesCompanion.insert(
                equipoId: equipoId,
                componenteId: componenteId,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$EquipoPartesTable, EquipoParte>(table),
                  $$EquipoPartesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({equipoId = false, componenteId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (equipoId) {
                      state =
                          state.withJoin(
                                currentTable: table,
                                currentColumn: table.equipoId,
                                referencedTable: $$EquipoPartesTableReferences
                                    ._equipoIdTable(db),
                                referencedColumn: $$EquipoPartesTableReferences
                                    ._equipoIdTable(db)
                                    .id,
                              )
                              as T;
                    }
                    if (componenteId) {
                      state =
                          state.withJoin(
                                currentTable: table,
                                currentColumn: table.componenteId,
                                referencedTable: $$EquipoPartesTableReferences
                                    ._componenteIdTable(db),
                                referencedColumn: $$EquipoPartesTableReferences
                                    ._componenteIdTable(db)
                                    .id,
                              )
                              as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$EquipoPartesTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $EquipoPartesTable,
      EquipoParte,
      $$EquipoPartesTableFilterComposer,
      $$EquipoPartesTableOrderingComposer,
      $$EquipoPartesTableAnnotationComposer,
      $$EquipoPartesTableCreateCompanionBuilder,
      $$EquipoPartesTableUpdateCompanionBuilder,
      (EquipoParte, $$EquipoPartesTableReferences),
      EquipoParte,
      PrefetchHooks Function({bool equipoId, bool componenteId})
    >;
typedef $$LaptopsTableCreateCompanionBuilder =
    LaptopsCompanion Function({
      required String id,
      Value<DateTime> actualizado,
      Value<String> categoria,
      required String slug,
      required String marca,
      required String nombre,
      required int precio,
      Value<int?> precioAntes,
      Value<int> stock,
      Value<String?> imagen,
      Value<String> specs,
      Value<int> rowid,
    });
typedef $$LaptopsTableUpdateCompanionBuilder =
    LaptopsCompanion Function({
      Value<String> id,
      Value<DateTime> actualizado,
      Value<String> categoria,
      Value<String> slug,
      Value<String> marca,
      Value<String> nombre,
      Value<int> precio,
      Value<int?> precioAntes,
      Value<int> stock,
      Value<String?> imagen,
      Value<String> specs,
      Value<int> rowid,
    });

class $$LaptopsTableFilterComposer
    extends Composer<_$BaseDatos, $LaptopsTable> {
  $$LaptopsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get categoria => $composableBuilder(
    column: $table.categoria,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get slug => $composableBuilder(
    column: $table.slug,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get marca => $composableBuilder(
    column: $table.marca,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precioAntes => $composableBuilder(
    column: $table.precioAntes,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get stock => $composableBuilder(
    column: $table.stock,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get imagen => $composableBuilder(
    column: $table.imagen,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get specs => $composableBuilder(
    column: $table.specs,
    builder: (column) => ColumnFilters(column),
  );
}

class $$LaptopsTableOrderingComposer
    extends Composer<_$BaseDatos, $LaptopsTable> {
  $$LaptopsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get categoria => $composableBuilder(
    column: $table.categoria,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get slug => $composableBuilder(
    column: $table.slug,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get marca => $composableBuilder(
    column: $table.marca,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precioAntes => $composableBuilder(
    column: $table.precioAntes,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get stock => $composableBuilder(
    column: $table.stock,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get imagen => $composableBuilder(
    column: $table.imagen,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get specs => $composableBuilder(
    column: $table.specs,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$LaptopsTableAnnotationComposer
    extends Composer<_$BaseDatos, $LaptopsTable> {
  $$LaptopsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => column,
  );

  GeneratedColumn<String> get categoria =>
      $composableBuilder(column: $table.categoria, builder: (column) => column);

  GeneratedColumn<String> get slug =>
      $composableBuilder(column: $table.slug, builder: (column) => column);

  GeneratedColumn<String> get marca =>
      $composableBuilder(column: $table.marca, builder: (column) => column);

  GeneratedColumn<String> get nombre =>
      $composableBuilder(column: $table.nombre, builder: (column) => column);

  GeneratedColumn<int> get precio =>
      $composableBuilder(column: $table.precio, builder: (column) => column);

  GeneratedColumn<int> get precioAntes => $composableBuilder(
    column: $table.precioAntes,
    builder: (column) => column,
  );

  GeneratedColumn<int> get stock =>
      $composableBuilder(column: $table.stock, builder: (column) => column);

  GeneratedColumn<String> get imagen =>
      $composableBuilder(column: $table.imagen, builder: (column) => column);

  GeneratedColumn<String> get specs =>
      $composableBuilder(column: $table.specs, builder: (column) => column);
}

class $$LaptopsTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $LaptopsTable,
          Laptop,
          $$LaptopsTableFilterComposer,
          $$LaptopsTableOrderingComposer,
          $$LaptopsTableAnnotationComposer,
          $$LaptopsTableCreateCompanionBuilder,
          $$LaptopsTableUpdateCompanionBuilder,
          (Laptop, BaseReferences<_$BaseDatos, $LaptopsTable, Laptop>),
          Laptop,
          PrefetchHooks Function()
        > {
  $$LaptopsTableTableManager(_$BaseDatos db, $LaptopsTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$LaptopsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$LaptopsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$LaptopsTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<DateTime> actualizado = const Value.absent(),
                Value<String> categoria = const Value.absent(),
                Value<String> slug = const Value.absent(),
                Value<String> marca = const Value.absent(),
                Value<String> nombre = const Value.absent(),
                Value<int> precio = const Value.absent(),
                Value<int?> precioAntes = const Value.absent(),
                Value<int> stock = const Value.absent(),
                Value<String?> imagen = const Value.absent(),
                Value<String> specs = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => LaptopsCompanion(
                id: id,
                actualizado: actualizado,
                categoria: categoria,
                slug: slug,
                marca: marca,
                nombre: nombre,
                precio: precio,
                precioAntes: precioAntes,
                stock: stock,
                imagen: imagen,
                specs: specs,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                Value<DateTime> actualizado = const Value.absent(),
                Value<String> categoria = const Value.absent(),
                required String slug,
                required String marca,
                required String nombre,
                required int precio,
                Value<int?> precioAntes = const Value.absent(),
                Value<int> stock = const Value.absent(),
                Value<String?> imagen = const Value.absent(),
                Value<String> specs = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => LaptopsCompanion.insert(
                id: id,
                actualizado: actualizado,
                categoria: categoria,
                slug: slug,
                marca: marca,
                nombre: nombre,
                precio: precio,
                precioAntes: precioAntes,
                stock: stock,
                imagen: imagen,
                specs: specs,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$LaptopsTable, Laptop>(table),
                  BaseReferences<_$BaseDatos, $LaptopsTable, Laptop>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$LaptopsTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $LaptopsTable,
      Laptop,
      $$LaptopsTableFilterComposer,
      $$LaptopsTableOrderingComposer,
      $$LaptopsTableAnnotationComposer,
      $$LaptopsTableCreateCompanionBuilder,
      $$LaptopsTableUpdateCompanionBuilder,
      (Laptop, BaseReferences<_$BaseDatos, $LaptopsTable, Laptop>),
      Laptop,
      PrefetchHooks Function()
    >;
typedef $$ProgramasTableCreateCompanionBuilder =
    ProgramasCompanion Function({
      required String id,
      Value<DateTime> actualizado,
      required String nombre,
      required String categoria,
      required String descripcion,
      Value<int> orden,
      Value<bool> activo,
      Value<int> rowid,
    });
typedef $$ProgramasTableUpdateCompanionBuilder =
    ProgramasCompanion Function({
      Value<String> id,
      Value<DateTime> actualizado,
      Value<String> nombre,
      Value<String> categoria,
      Value<String> descripcion,
      Value<int> orden,
      Value<bool> activo,
      Value<int> rowid,
    });

class $$ProgramasTableFilterComposer
    extends Composer<_$BaseDatos, $ProgramasTable> {
  $$ProgramasTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get categoria => $composableBuilder(
    column: $table.categoria,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get descripcion => $composableBuilder(
    column: $table.descripcion,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnFilters(column),
  );
}

class $$ProgramasTableOrderingComposer
    extends Composer<_$BaseDatos, $ProgramasTable> {
  $$ProgramasTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get categoria => $composableBuilder(
    column: $table.categoria,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get descripcion => $composableBuilder(
    column: $table.descripcion,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get activo => $composableBuilder(
    column: $table.activo,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$ProgramasTableAnnotationComposer
    extends Composer<_$BaseDatos, $ProgramasTable> {
  $$ProgramasTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => column,
  );

  GeneratedColumn<String> get nombre =>
      $composableBuilder(column: $table.nombre, builder: (column) => column);

  GeneratedColumn<String> get categoria =>
      $composableBuilder(column: $table.categoria, builder: (column) => column);

  GeneratedColumn<String> get descripcion => $composableBuilder(
    column: $table.descripcion,
    builder: (column) => column,
  );

  GeneratedColumn<int> get orden =>
      $composableBuilder(column: $table.orden, builder: (column) => column);

  GeneratedColumn<bool> get activo =>
      $composableBuilder(column: $table.activo, builder: (column) => column);
}

class $$ProgramasTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $ProgramasTable,
          Programa,
          $$ProgramasTableFilterComposer,
          $$ProgramasTableOrderingComposer,
          $$ProgramasTableAnnotationComposer,
          $$ProgramasTableCreateCompanionBuilder,
          $$ProgramasTableUpdateCompanionBuilder,
          (Programa, BaseReferences<_$BaseDatos, $ProgramasTable, Programa>),
          Programa,
          PrefetchHooks Function()
        > {
  $$ProgramasTableTableManager(_$BaseDatos db, $ProgramasTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ProgramasTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ProgramasTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ProgramasTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<DateTime> actualizado = const Value.absent(),
                Value<String> nombre = const Value.absent(),
                Value<String> categoria = const Value.absent(),
                Value<String> descripcion = const Value.absent(),
                Value<int> orden = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ProgramasCompanion(
                id: id,
                actualizado: actualizado,
                nombre: nombre,
                categoria: categoria,
                descripcion: descripcion,
                orden: orden,
                activo: activo,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                Value<DateTime> actualizado = const Value.absent(),
                required String nombre,
                required String categoria,
                required String descripcion,
                Value<int> orden = const Value.absent(),
                Value<bool> activo = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ProgramasCompanion.insert(
                id: id,
                actualizado: actualizado,
                nombre: nombre,
                categoria: categoria,
                descripcion: descripcion,
                orden: orden,
                activo: activo,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ProgramasTable, Programa>(table),
                  BaseReferences<_$BaseDatos, $ProgramasTable, Programa>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$ProgramasTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $ProgramasTable,
      Programa,
      $$ProgramasTableFilterComposer,
      $$ProgramasTableOrderingComposer,
      $$ProgramasTableAnnotationComposer,
      $$ProgramasTableCreateCompanionBuilder,
      $$ProgramasTableUpdateCompanionBuilder,
      (Programa, BaseReferences<_$BaseDatos, $ProgramasTable, Programa>),
      Programa,
      PrefetchHooks Function()
    >;
typedef $$CotizacionesTableCreateCompanionBuilder =
    CotizacionesCompanion Function({
      required String id,
      Value<DateTime> actualizado,
      required int numero,
      required TipoCotizacion tipo,
      required EstadoCotizacion estado,
      Value<String> cliente,
      Value<String> telefono,
      Value<String> vendedor,
      Value<String> tienda,
      Value<String> equipoNombre,
      Value<int> precioBase,
      Value<int> cantidad,
      Value<int> descuento,
      required int total,
      Value<int> validezDias,
      required int garantiaMeses,
      Value<bool> mostrarPrecios,
      Value<bool> incluirProgramas,
      Value<String> notas,
      required DateTime creada,
      Value<bool> pendiente,
      Value<bool> borrada,
      Value<bool> reservado,
      Value<int> rowid,
    });
typedef $$CotizacionesTableUpdateCompanionBuilder =
    CotizacionesCompanion Function({
      Value<String> id,
      Value<DateTime> actualizado,
      Value<int> numero,
      Value<TipoCotizacion> tipo,
      Value<EstadoCotizacion> estado,
      Value<String> cliente,
      Value<String> telefono,
      Value<String> vendedor,
      Value<String> tienda,
      Value<String> equipoNombre,
      Value<int> precioBase,
      Value<int> cantidad,
      Value<int> descuento,
      Value<int> total,
      Value<int> validezDias,
      Value<int> garantiaMeses,
      Value<bool> mostrarPrecios,
      Value<bool> incluirProgramas,
      Value<String> notas,
      Value<DateTime> creada,
      Value<bool> pendiente,
      Value<bool> borrada,
      Value<bool> reservado,
      Value<int> rowid,
    });

final class $$CotizacionesTableReferences
    extends BaseReferences<_$BaseDatos, $CotizacionesTable, Cotizacion> {
  $$CotizacionesTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$CotizacionItemsTable, List<CotizacionItem>>
  _cotizacionItemsRefsTable(_$BaseDatos db) => MultiTypedResultKey.fromTable(
    db.cotizacionItems,
    aliasName: 'cotizaciones__id__cotizacion_items__cotizacion_id',
  );

  $$CotizacionItemsTableProcessedTableManager get cotizacionItemsRefs {
    final manager = $$CotizacionItemsTableTableManager(
      $_db,
      $_db.cotizacionItems,
    ).filter((f) => f.cotizacionId.id.sqlEquals($_itemColumn<String>('id')!));

    final cache = $_typedResult.readTableOrNull(
      _cotizacionItemsRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$CotizacionesTableFilterComposer
    extends Composer<_$BaseDatos, $CotizacionesTable> {
  $$CotizacionesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get numero => $composableBuilder(
    column: $table.numero,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<TipoCotizacion, TipoCotizacion, String>
  get tipo => $composableBuilder(
    column: $table.tipo,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnWithTypeConverterFilters<EstadoCotizacion, EstadoCotizacion, String>
  get estado => $composableBuilder(
    column: $table.estado,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<String> get cliente => $composableBuilder(
    column: $table.cliente,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get telefono => $composableBuilder(
    column: $table.telefono,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get vendedor => $composableBuilder(
    column: $table.vendedor,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tienda => $composableBuilder(
    column: $table.tienda,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get equipoNombre => $composableBuilder(
    column: $table.equipoNombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precioBase => $composableBuilder(
    column: $table.precioBase,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get cantidad => $composableBuilder(
    column: $table.cantidad,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get descuento => $composableBuilder(
    column: $table.descuento,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get total => $composableBuilder(
    column: $table.total,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get validezDias => $composableBuilder(
    column: $table.validezDias,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get mostrarPrecios => $composableBuilder(
    column: $table.mostrarPrecios,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get incluirProgramas => $composableBuilder(
    column: $table.incluirProgramas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get notas => $composableBuilder(
    column: $table.notas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get creada => $composableBuilder(
    column: $table.creada,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get pendiente => $composableBuilder(
    column: $table.pendiente,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get borrada => $composableBuilder(
    column: $table.borrada,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get reservado => $composableBuilder(
    column: $table.reservado,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> cotizacionItemsRefs(
    Expression<bool> Function($$CotizacionItemsTableFilterComposer f) f,
  ) {
    final $$CotizacionItemsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.cotizacionItems,
      getReferencedColumn: (t) => t.cotizacionId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$CotizacionItemsTableFilterComposer(
            $db: $db,
            $table: $db.cotizacionItems,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$CotizacionesTableOrderingComposer
    extends Composer<_$BaseDatos, $CotizacionesTable> {
  $$CotizacionesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get numero => $composableBuilder(
    column: $table.numero,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tipo => $composableBuilder(
    column: $table.tipo,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get estado => $composableBuilder(
    column: $table.estado,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get cliente => $composableBuilder(
    column: $table.cliente,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get telefono => $composableBuilder(
    column: $table.telefono,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get vendedor => $composableBuilder(
    column: $table.vendedor,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tienda => $composableBuilder(
    column: $table.tienda,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get equipoNombre => $composableBuilder(
    column: $table.equipoNombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precioBase => $composableBuilder(
    column: $table.precioBase,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get cantidad => $composableBuilder(
    column: $table.cantidad,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get descuento => $composableBuilder(
    column: $table.descuento,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get total => $composableBuilder(
    column: $table.total,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get validezDias => $composableBuilder(
    column: $table.validezDias,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get mostrarPrecios => $composableBuilder(
    column: $table.mostrarPrecios,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get incluirProgramas => $composableBuilder(
    column: $table.incluirProgramas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get notas => $composableBuilder(
    column: $table.notas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get creada => $composableBuilder(
    column: $table.creada,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get pendiente => $composableBuilder(
    column: $table.pendiente,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get borrada => $composableBuilder(
    column: $table.borrada,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get reservado => $composableBuilder(
    column: $table.reservado,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$CotizacionesTableAnnotationComposer
    extends Composer<_$BaseDatos, $CotizacionesTable> {
  $$CotizacionesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<DateTime> get actualizado => $composableBuilder(
    column: $table.actualizado,
    builder: (column) => column,
  );

  GeneratedColumn<int> get numero =>
      $composableBuilder(column: $table.numero, builder: (column) => column);

  GeneratedColumnWithTypeConverter<TipoCotizacion, String> get tipo =>
      $composableBuilder(column: $table.tipo, builder: (column) => column);

  GeneratedColumnWithTypeConverter<EstadoCotizacion, String> get estado =>
      $composableBuilder(column: $table.estado, builder: (column) => column);

  GeneratedColumn<String> get cliente =>
      $composableBuilder(column: $table.cliente, builder: (column) => column);

  GeneratedColumn<String> get telefono =>
      $composableBuilder(column: $table.telefono, builder: (column) => column);

  GeneratedColumn<String> get vendedor =>
      $composableBuilder(column: $table.vendedor, builder: (column) => column);

  GeneratedColumn<String> get tienda =>
      $composableBuilder(column: $table.tienda, builder: (column) => column);

  GeneratedColumn<String> get equipoNombre => $composableBuilder(
    column: $table.equipoNombre,
    builder: (column) => column,
  );

  GeneratedColumn<int> get precioBase => $composableBuilder(
    column: $table.precioBase,
    builder: (column) => column,
  );

  GeneratedColumn<int> get cantidad =>
      $composableBuilder(column: $table.cantidad, builder: (column) => column);

  GeneratedColumn<int> get descuento =>
      $composableBuilder(column: $table.descuento, builder: (column) => column);

  GeneratedColumn<int> get total =>
      $composableBuilder(column: $table.total, builder: (column) => column);

  GeneratedColumn<int> get validezDias => $composableBuilder(
    column: $table.validezDias,
    builder: (column) => column,
  );

  GeneratedColumn<int> get garantiaMeses => $composableBuilder(
    column: $table.garantiaMeses,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get mostrarPrecios => $composableBuilder(
    column: $table.mostrarPrecios,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get incluirProgramas => $composableBuilder(
    column: $table.incluirProgramas,
    builder: (column) => column,
  );

  GeneratedColumn<String> get notas =>
      $composableBuilder(column: $table.notas, builder: (column) => column);

  GeneratedColumn<DateTime> get creada =>
      $composableBuilder(column: $table.creada, builder: (column) => column);

  GeneratedColumn<bool> get pendiente =>
      $composableBuilder(column: $table.pendiente, builder: (column) => column);

  GeneratedColumn<bool> get borrada =>
      $composableBuilder(column: $table.borrada, builder: (column) => column);

  GeneratedColumn<bool> get reservado =>
      $composableBuilder(column: $table.reservado, builder: (column) => column);

  Expression<T> cotizacionItemsRefs<T extends Object>(
    Expression<T> Function($$CotizacionItemsTableAnnotationComposer a) f,
  ) {
    final $$CotizacionItemsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.id,
      referencedTable: $db.cotizacionItems,
      getReferencedColumn: (t) => t.cotizacionId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$CotizacionItemsTableAnnotationComposer(
            $db: $db,
            $table: $db.cotizacionItems,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$CotizacionesTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $CotizacionesTable,
          Cotizacion,
          $$CotizacionesTableFilterComposer,
          $$CotizacionesTableOrderingComposer,
          $$CotizacionesTableAnnotationComposer,
          $$CotizacionesTableCreateCompanionBuilder,
          $$CotizacionesTableUpdateCompanionBuilder,
          (Cotizacion, $$CotizacionesTableReferences),
          Cotizacion,
          PrefetchHooks Function({bool cotizacionItemsRefs})
        > {
  $$CotizacionesTableTableManager(_$BaseDatos db, $CotizacionesTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$CotizacionesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$CotizacionesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$CotizacionesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<DateTime> actualizado = const Value.absent(),
                Value<int> numero = const Value.absent(),
                Value<TipoCotizacion> tipo = const Value.absent(),
                Value<EstadoCotizacion> estado = const Value.absent(),
                Value<String> cliente = const Value.absent(),
                Value<String> telefono = const Value.absent(),
                Value<String> vendedor = const Value.absent(),
                Value<String> tienda = const Value.absent(),
                Value<String> equipoNombre = const Value.absent(),
                Value<int> precioBase = const Value.absent(),
                Value<int> cantidad = const Value.absent(),
                Value<int> descuento = const Value.absent(),
                Value<int> total = const Value.absent(),
                Value<int> validezDias = const Value.absent(),
                Value<int> garantiaMeses = const Value.absent(),
                Value<bool> mostrarPrecios = const Value.absent(),
                Value<bool> incluirProgramas = const Value.absent(),
                Value<String> notas = const Value.absent(),
                Value<DateTime> creada = const Value.absent(),
                Value<bool> pendiente = const Value.absent(),
                Value<bool> borrada = const Value.absent(),
                Value<bool> reservado = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => CotizacionesCompanion(
                id: id,
                actualizado: actualizado,
                numero: numero,
                tipo: tipo,
                estado: estado,
                cliente: cliente,
                telefono: telefono,
                vendedor: vendedor,
                tienda: tienda,
                equipoNombre: equipoNombre,
                precioBase: precioBase,
                cantidad: cantidad,
                descuento: descuento,
                total: total,
                validezDias: validezDias,
                garantiaMeses: garantiaMeses,
                mostrarPrecios: mostrarPrecios,
                incluirProgramas: incluirProgramas,
                notas: notas,
                creada: creada,
                pendiente: pendiente,
                borrada: borrada,
                reservado: reservado,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                Value<DateTime> actualizado = const Value.absent(),
                required int numero,
                required TipoCotizacion tipo,
                required EstadoCotizacion estado,
                Value<String> cliente = const Value.absent(),
                Value<String> telefono = const Value.absent(),
                Value<String> vendedor = const Value.absent(),
                Value<String> tienda = const Value.absent(),
                Value<String> equipoNombre = const Value.absent(),
                Value<int> precioBase = const Value.absent(),
                Value<int> cantidad = const Value.absent(),
                Value<int> descuento = const Value.absent(),
                required int total,
                Value<int> validezDias = const Value.absent(),
                required int garantiaMeses,
                Value<bool> mostrarPrecios = const Value.absent(),
                Value<bool> incluirProgramas = const Value.absent(),
                Value<String> notas = const Value.absent(),
                required DateTime creada,
                Value<bool> pendiente = const Value.absent(),
                Value<bool> borrada = const Value.absent(),
                Value<bool> reservado = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => CotizacionesCompanion.insert(
                id: id,
                actualizado: actualizado,
                numero: numero,
                tipo: tipo,
                estado: estado,
                cliente: cliente,
                telefono: telefono,
                vendedor: vendedor,
                tienda: tienda,
                equipoNombre: equipoNombre,
                precioBase: precioBase,
                cantidad: cantidad,
                descuento: descuento,
                total: total,
                validezDias: validezDias,
                garantiaMeses: garantiaMeses,
                mostrarPrecios: mostrarPrecios,
                incluirProgramas: incluirProgramas,
                notas: notas,
                creada: creada,
                pendiente: pendiente,
                borrada: borrada,
                reservado: reservado,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$CotizacionesTable, Cotizacion>(table),
                  $$CotizacionesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({cotizacionItemsRefs = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [
                if (cotizacionItemsRefs) db.cotizacionItems,
              ],
              addJoins: null,
              getPrefetchedDataCallback: (items) async {
                return [
                  if (cotizacionItemsRefs)
                    await $_getPrefetchedDataByColumns<
                      Cotizacion,
                      $CotizacionesTable,
                      CotizacionItem,
                      $CotizacionItemsTable
                    >(
                      currentTable: table,
                      referencedTable: $$CotizacionesTableReferences
                          ._cotizacionItemsRefsTable(db),
                      managerFromTypedResult: (p0) =>
                          $$CotizacionesTableReferences(
                            db,
                            table,
                            p0,
                          ).cotizacionItemsRefs,
                      currentColumn: 'id',
                      referencedColumn: 'cotizacion_id',
                      typedResults: items,
                    ),
                ];
              },
            );
          },
        ),
      );
}

typedef $$CotizacionesTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $CotizacionesTable,
      Cotizacion,
      $$CotizacionesTableFilterComposer,
      $$CotizacionesTableOrderingComposer,
      $$CotizacionesTableAnnotationComposer,
      $$CotizacionesTableCreateCompanionBuilder,
      $$CotizacionesTableUpdateCompanionBuilder,
      (Cotizacion, $$CotizacionesTableReferences),
      Cotizacion,
      PrefetchHooks Function({bool cotizacionItemsRefs})
    >;
typedef $$CotizacionItemsTableCreateCompanionBuilder =
    CotizacionItemsCompanion Function({
      required String id,
      required String cotizacionId,
      required int orden,
      required TipoParte tipo,
      required String nombre,
      Value<String> detalle,
      required int precio,
      Value<int> cantidad,
      Value<String?> origenId,
      Value<String?> incluidoId,
      Value<bool> quitado,
      Value<int> rowid,
    });
typedef $$CotizacionItemsTableUpdateCompanionBuilder =
    CotizacionItemsCompanion Function({
      Value<String> id,
      Value<String> cotizacionId,
      Value<int> orden,
      Value<TipoParte> tipo,
      Value<String> nombre,
      Value<String> detalle,
      Value<int> precio,
      Value<int> cantidad,
      Value<String?> origenId,
      Value<String?> incluidoId,
      Value<bool> quitado,
      Value<int> rowid,
    });

final class $$CotizacionItemsTableReferences
    extends BaseReferences<_$BaseDatos, $CotizacionItemsTable, CotizacionItem> {
  $$CotizacionItemsTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $CotizacionesTable _cotizacionIdTable(_$BaseDatos db) => db
      .cotizaciones
      .createAlias('cotizacion_items__cotizacion_id__cotizaciones__id');

  $$CotizacionesTableProcessedTableManager get cotizacionId {
    final $_column = $_itemColumn<String>('cotizacion_id')!;

    final manager = $$CotizacionesTableTableManager(
      $_db,
      $_db.cotizaciones,
    ).filter((f) => f.id.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_cotizacionIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$CotizacionItemsTableFilterComposer
    extends Composer<_$BaseDatos, $CotizacionItemsTable> {
  $$CotizacionItemsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<TipoParte, TipoParte, String> get tipo =>
      $composableBuilder(
        column: $table.tipo,
        builder: (column) => ColumnWithTypeConverterFilters(column),
      );

  ColumnFilters<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get detalle => $composableBuilder(
    column: $table.detalle,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get cantidad => $composableBuilder(
    column: $table.cantidad,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get origenId => $composableBuilder(
    column: $table.origenId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get incluidoId => $composableBuilder(
    column: $table.incluidoId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get quitado => $composableBuilder(
    column: $table.quitado,
    builder: (column) => ColumnFilters(column),
  );

  $$CotizacionesTableFilterComposer get cotizacionId {
    final $$CotizacionesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.cotizacionId,
      referencedTable: $db.cotizaciones,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$CotizacionesTableFilterComposer(
            $db: $db,
            $table: $db.cotizaciones,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$CotizacionItemsTableOrderingComposer
    extends Composer<_$BaseDatos, $CotizacionItemsTable> {
  $$CotizacionItemsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get orden => $composableBuilder(
    column: $table.orden,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tipo => $composableBuilder(
    column: $table.tipo,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nombre => $composableBuilder(
    column: $table.nombre,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get detalle => $composableBuilder(
    column: $table.detalle,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get precio => $composableBuilder(
    column: $table.precio,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get cantidad => $composableBuilder(
    column: $table.cantidad,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get origenId => $composableBuilder(
    column: $table.origenId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get incluidoId => $composableBuilder(
    column: $table.incluidoId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get quitado => $composableBuilder(
    column: $table.quitado,
    builder: (column) => ColumnOrderings(column),
  );

  $$CotizacionesTableOrderingComposer get cotizacionId {
    final $$CotizacionesTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.cotizacionId,
      referencedTable: $db.cotizaciones,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$CotizacionesTableOrderingComposer(
            $db: $db,
            $table: $db.cotizaciones,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$CotizacionItemsTableAnnotationComposer
    extends Composer<_$BaseDatos, $CotizacionItemsTable> {
  $$CotizacionItemsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<int> get orden =>
      $composableBuilder(column: $table.orden, builder: (column) => column);

  GeneratedColumnWithTypeConverter<TipoParte, String> get tipo =>
      $composableBuilder(column: $table.tipo, builder: (column) => column);

  GeneratedColumn<String> get nombre =>
      $composableBuilder(column: $table.nombre, builder: (column) => column);

  GeneratedColumn<String> get detalle =>
      $composableBuilder(column: $table.detalle, builder: (column) => column);

  GeneratedColumn<int> get precio =>
      $composableBuilder(column: $table.precio, builder: (column) => column);

  GeneratedColumn<int> get cantidad =>
      $composableBuilder(column: $table.cantidad, builder: (column) => column);

  GeneratedColumn<String> get origenId =>
      $composableBuilder(column: $table.origenId, builder: (column) => column);

  GeneratedColumn<String> get incluidoId => $composableBuilder(
    column: $table.incluidoId,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get quitado =>
      $composableBuilder(column: $table.quitado, builder: (column) => column);

  $$CotizacionesTableAnnotationComposer get cotizacionId {
    final $$CotizacionesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.cotizacionId,
      referencedTable: $db.cotizaciones,
      getReferencedColumn: (t) => t.id,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$CotizacionesTableAnnotationComposer(
            $db: $db,
            $table: $db.cotizaciones,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$CotizacionItemsTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $CotizacionItemsTable,
          CotizacionItem,
          $$CotizacionItemsTableFilterComposer,
          $$CotizacionItemsTableOrderingComposer,
          $$CotizacionItemsTableAnnotationComposer,
          $$CotizacionItemsTableCreateCompanionBuilder,
          $$CotizacionItemsTableUpdateCompanionBuilder,
          (CotizacionItem, $$CotizacionItemsTableReferences),
          CotizacionItem,
          PrefetchHooks Function({bool cotizacionId})
        > {
  $$CotizacionItemsTableTableManager(
    _$BaseDatos db,
    $CotizacionItemsTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$CotizacionItemsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$CotizacionItemsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$CotizacionItemsTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> cotizacionId = const Value.absent(),
                Value<int> orden = const Value.absent(),
                Value<TipoParte> tipo = const Value.absent(),
                Value<String> nombre = const Value.absent(),
                Value<String> detalle = const Value.absent(),
                Value<int> precio = const Value.absent(),
                Value<int> cantidad = const Value.absent(),
                Value<String?> origenId = const Value.absent(),
                Value<String?> incluidoId = const Value.absent(),
                Value<bool> quitado = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => CotizacionItemsCompanion(
                id: id,
                cotizacionId: cotizacionId,
                orden: orden,
                tipo: tipo,
                nombre: nombre,
                detalle: detalle,
                precio: precio,
                cantidad: cantidad,
                origenId: origenId,
                incluidoId: incluidoId,
                quitado: quitado,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String cotizacionId,
                required int orden,
                required TipoParte tipo,
                required String nombre,
                Value<String> detalle = const Value.absent(),
                required int precio,
                Value<int> cantidad = const Value.absent(),
                Value<String?> origenId = const Value.absent(),
                Value<String?> incluidoId = const Value.absent(),
                Value<bool> quitado = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => CotizacionItemsCompanion.insert(
                id: id,
                cotizacionId: cotizacionId,
                orden: orden,
                tipo: tipo,
                nombre: nombre,
                detalle: detalle,
                precio: precio,
                cantidad: cantidad,
                origenId: origenId,
                incluidoId: incluidoId,
                quitado: quitado,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$CotizacionItemsTable, CotizacionItem>(table),
                  $$CotizacionItemsTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({cotizacionId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (cotizacionId) {
                      state =
                          state.withJoin(
                                currentTable: table,
                                currentColumn: table.cotizacionId,
                                referencedTable:
                                    $$CotizacionItemsTableReferences
                                        ._cotizacionIdTable(db),
                                referencedColumn:
                                    $$CotizacionItemsTableReferences
                                        ._cotizacionIdTable(db)
                                        .id,
                              )
                              as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$CotizacionItemsTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $CotizacionItemsTable,
      CotizacionItem,
      $$CotizacionItemsTableFilterComposer,
      $$CotizacionItemsTableOrderingComposer,
      $$CotizacionItemsTableAnnotationComposer,
      $$CotizacionItemsTableCreateCompanionBuilder,
      $$CotizacionItemsTableUpdateCompanionBuilder,
      (CotizacionItem, $$CotizacionItemsTableReferences),
      CotizacionItem,
      PrefetchHooks Function({bool cotizacionId})
    >;
typedef $$AjustesTableCreateCompanionBuilder =
    AjustesCompanion Function({
      required String clave,
      required String valor,
      Value<int> rowid,
    });
typedef $$AjustesTableUpdateCompanionBuilder =
    AjustesCompanion Function({
      Value<String> clave,
      Value<String> valor,
      Value<int> rowid,
    });

class $$AjustesTableFilterComposer
    extends Composer<_$BaseDatos, $AjustesTable> {
  $$AjustesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get clave => $composableBuilder(
    column: $table.clave,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get valor => $composableBuilder(
    column: $table.valor,
    builder: (column) => ColumnFilters(column),
  );
}

class $$AjustesTableOrderingComposer
    extends Composer<_$BaseDatos, $AjustesTable> {
  $$AjustesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get clave => $composableBuilder(
    column: $table.clave,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get valor => $composableBuilder(
    column: $table.valor,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$AjustesTableAnnotationComposer
    extends Composer<_$BaseDatos, $AjustesTable> {
  $$AjustesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get clave =>
      $composableBuilder(column: $table.clave, builder: (column) => column);

  GeneratedColumn<String> get valor =>
      $composableBuilder(column: $table.valor, builder: (column) => column);
}

class $$AjustesTableTableManager
    extends
        RootTableManager<
          _$BaseDatos,
          $AjustesTable,
          Ajuste,
          $$AjustesTableFilterComposer,
          $$AjustesTableOrderingComposer,
          $$AjustesTableAnnotationComposer,
          $$AjustesTableCreateCompanionBuilder,
          $$AjustesTableUpdateCompanionBuilder,
          (Ajuste, BaseReferences<_$BaseDatos, $AjustesTable, Ajuste>),
          Ajuste,
          PrefetchHooks Function()
        > {
  $$AjustesTableTableManager(_$BaseDatos db, $AjustesTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$AjustesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$AjustesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$AjustesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> clave = const Value.absent(),
                Value<String> valor = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => AjustesCompanion(clave: clave, valor: valor, rowid: rowid),
          createCompanionCallback:
              ({
                required String clave,
                required String valor,
                Value<int> rowid = const Value.absent(),
              }) => AjustesCompanion.insert(
                clave: clave,
                valor: valor,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$AjustesTable, Ajuste>(table),
                  BaseReferences<_$BaseDatos, $AjustesTable, Ajuste>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$AjustesTableProcessedTableManager =
    ProcessedTableManager<
      _$BaseDatos,
      $AjustesTable,
      Ajuste,
      $$AjustesTableFilterComposer,
      $$AjustesTableOrderingComposer,
      $$AjustesTableAnnotationComposer,
      $$AjustesTableCreateCompanionBuilder,
      $$AjustesTableUpdateCompanionBuilder,
      (Ajuste, BaseReferences<_$BaseDatos, $AjustesTable, Ajuste>),
      Ajuste,
      PrefetchHooks Function()
    >;

class $BaseDatosManager {
  final _$BaseDatos _db;
  $BaseDatosManager(this._db);
  $$ComponentesTableTableManager get componentes =>
      $$ComponentesTableTableManager(_db, _db.componentes);
  $$EquiposTableTableManager get equipos =>
      $$EquiposTableTableManager(_db, _db.equipos);
  $$EquipoPartesTableTableManager get equipoPartes =>
      $$EquipoPartesTableTableManager(_db, _db.equipoPartes);
  $$LaptopsTableTableManager get laptops =>
      $$LaptopsTableTableManager(_db, _db.laptops);
  $$ProgramasTableTableManager get programas =>
      $$ProgramasTableTableManager(_db, _db.programas);
  $$CotizacionesTableTableManager get cotizaciones =>
      $$CotizacionesTableTableManager(_db, _db.cotizaciones);
  $$CotizacionItemsTableTableManager get cotizacionItems =>
      $$CotizacionItemsTableTableManager(_db, _db.cotizacionItems);
  $$AjustesTableTableManager get ajustes =>
      $$AjustesTableTableManager(_db, _db.ajustes);
}
