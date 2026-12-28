import 'dart:convert';
import 'dart:io';

import 'package:drift/drift.dart' show driftRuntimeOptions, Value;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:novatech_cotizador/controllers/ajustes_controlador.dart';
import 'package:novatech_cotizador/controllers/catalogo_controlador.dart';
import 'package:novatech_cotizador/controllers/cotizador_controlador.dart';
import 'package:novatech_cotizador/controllers/vinculo_controlador.dart';
import 'package:novatech_cotizador/models/base_datos.dart';
import 'package:novatech_cotizador/models/borrador.dart';
import 'package:novatech_cotizador/models/tipos.dart';
import 'package:novatech_cotizador/services/panel.dart';
import 'package:novatech_cotizador/services/tienda.dart';
import 'package:novatech_cotizador/version.dart';
import 'package:sqlite3/sqlite3.dart' show sqlite3;

/// Un celular o tablet completo, con su propia base
class Equipo {
  Equipo([BaseDatos? base]) : db = base ?? BaseDatos(NativeDatabase.memory()) {
    aj = AjustesControlador(db, ServicioTienda(cliente));
    cot = CotizadorControlador(db, aj)..nueva();
    cat = CatalogoControlador(db);
    vin = VinculoControlador(db, aj, cot, ServicioPanel(cliente));
  }
  final BaseDatos db;
  bool internet = true;
  late final AjustesControlador aj;
  late final CotizadorControlador cot;
  late final CatalogoControlador cat;
  late final VinculoControlador vin;
  late final http.Client cliente = _ConCorte(this);

  Future<Cotizacion> cotizar(String cliente, {String base = 'AMD Athlon'}) async {
    await pumpEventQueue();
    cot.nueva(TipoCotizacion.escritorio);
    final e = cat.equipos.firstWhere((e) => e.nombre == base);
    cot..usarEquipo(e, cat.partesDe(e))..editar((b) => b.cliente = cliente);
    await cot.guardar();
    return (await db.cotizacion(cot.b.id!))!;
  }
  Future<List<Cotizacion>> get lista => db.verCotizaciones().first;
  Future<void> cerrar() async {
    vin.dispose();
    cot.dispose();
    cat.dispose();
    await db.close();
  }
}

class _ConCorte extends http.BaseClient {
  _ConCorte(this.e);
  final Equipo e;
  final _real = http.Client();
  @override
  Future<http.StreamedResponse> send(http.BaseRequest r) => e.internet ? _real.send(r) : throw const SocketException('sin internet');
}

void main() {
  driftRuntimeOptions.dontWarnAboutMultipleDatabases = true;

  test('la versión de la app coincide con pubspec.yaml', () {
    expect(File('pubspec.yaml').readAsStringSync(), contains('\nversion: $versionApp+'));
    expect(esMasNueva('1.10.0', '1.9.9'), isTrue);
    expect(esMasNueva('1.2.0', '1.2.0'), isFalse);
    expect(esMasNueva('1.1.9', '1.2.0'), isFalse);
  });

  test('al actualizar desde la 1.1.0 no se pierde nada y lo guardado queda por enviar', () async {
    final archivo = File('${Directory.systemTemp.createTempSync('cotizador').path}/v1.sqlite');
    final vieja = Equipo(BaseDatos(NativeDatabase(archivo)));
    await vieja.cotizar('Cliente antiguo');
    await vieja.cat.ponerPrecio('ram-16-d4', 480);
    await vieja.cerrar();
    // Se deja la base exactamente como la tenía la 1.1.0
    final s = sqlite3.open(archivo.path);
    for (final c in ['pendiente', 'borrada', 'reservado']) {
      s.execute('ALTER TABLE cotizaciones DROP COLUMN $c');
    }
    s..execute('ALTER TABLE laptops DROP COLUMN categoria')..execute('ALTER TABLE componentes DROP COLUMN imagen')..execute('ALTER TABLE cotizaciones DROP COLUMN tienda')..execute('PRAGMA user_version = 1')..close();

    final nueva = Equipo(BaseDatos(NativeDatabase(archivo)));
    final c = (await nueva.lista).single;
    expect([c.cliente, c.total, c.pendiente, c.reservado], ['Cliente antiguo', 5300, true, false]);
    expect((await nueva.db.itemsDe(c.id)).length, 8);
    expect((await nueva.db.select(nueva.db.componentes).get()).firstWhere((x) => x.id == 'ram-16-d4').precio, 480);
    await nueva.cerrar();
    archivo.parent.deleteSync(recursive: true);
  });

  test('al actualizar desde la 1.2.0 se conservan cotizaciones y precios', () async {
    final dir = Directory.systemTemp.createTempSync('cotizador');
    final archivo = File('${dir.path}/v2.db');
    var db = BaseDatos(NativeDatabase(archivo));
    await db.guardarCotizacion(Borrador()..cliente = 'De la 1.2.0'..precioBase = 5600);
    await (db.update(db.componentes)..where((c) => c.id.equals('par-usb'))).write(const ComponentesCompanion(precio: Value(95)));
    await db.close();
    sqlite3.open(archivo.path)..execute('ALTER TABLE componentes DROP COLUMN imagen')..execute('ALTER TABLE cotizaciones DROP COLUMN tienda')..execute('PRAGMA user_version = 2')..close();
    db = BaseDatos(NativeDatabase(archivo));
    expect((await db.verCotizaciones().first).single.cliente, 'De la 1.2.0');
    final c = await (db.select(db.componentes)..where((c) => c.id.equals('par-usb'))).getSingle();
    expect((c.precio, c.imagen), (95, null));
    // La foto subida en el panel llega con su dirección completa
    await db.reemplazarCatalogo({'builds': [], 'programs': [], 'components': [
      {'id': 'a', 'type': 'video', 'name': 'GT 710', 'detail': '', 'price': null, 'socket': null, 'ramType': null, 'image': '/uploads/x.webp'},
    ]});
    expect((await db.select(db.componentes).getSingle()).imagen, '${ServicioPanel.base}/uploads/x.webp');
    await db.close();
    dir.deleteSync(recursive: true);
  });

  test('un panel sin publicar o una respuesta rara no rompen nada', () async {
    for (final (r, texto) in [
      (http.Response('{"error":"Ruta no encontrada"}', 404), 'todavía no tiene'),
      (http.Response('<html>', 502), 'no respondió bien'),
      (http.Response('{"error":"Usuario o contraseña incorrectos"}', 401, headers: {'content-type': 'application/json; charset=utf-8'}), 'incorrectos'),
    ]) {
      final db = BaseDatos(NativeDatabase.memory());
      final aj = AjustesControlador(db, ServicioTienda()), cot = CotizadorControlador(db, aj);
      final v = VinculoControlador(db, aj, cot, ServicioPanel(MockClient((_) async => r)));
      expect(await v.entrar('x', 'y'), contains(texto));
      expect([v.vinculado, v.preciosDelPanel, v.ocupado], [false, false, false]);
      v.dispose();
      cot.dispose();
      await db.close();
    }
  });

  // Con el servidor de prueba encendido:
  // CLAVE_PRUEBA=… flutter test --dart-define=TIENDA=http://localhost:3334 test/vinculo_test.dart
  final clave = Platform.environment['CLAVE_PRUEBA'];
  group('con el servidor de verdad', skip: clave == null ? 'Falta el servidor de prueba' : null, () {
    setUpAll(() => expect(ServicioTienda.urlInicial, startsWith('http://localhost'), reason: 'Nunca contra la tienda publicada'));

    test('dos equipos: numeración, permisos, cambios cruzados, sin internet y borrado', () async {
      final ana = Equipo(), jefe = Equipo();
      // Ana ya tenía una cotización de antes de vincularse
      final vieja = await ana.cotizar('De antes');
      expect(vieja.numero, 1);
      expect(await ana.vin.entrar('prueba.ana', 'mala'), contains('incorrectos'));
      expect(await ana.vin.entrar('prueba.ana', clave!), isNull);
      expect(ana.vin.problema, isNull);
      expect(ana.aj.vendedor, 'Ana Prueba');
      final yaEnviada = (await ana.db.cotizacion(vieja.id))!;
      expect(yaEnviada.pendiente, isFalse);
      expect(yaEnviada.numero, isNot(1), reason: 'el 1 ya existía en el panel');
      expect(ana.cot.b.numero, yaEnviada.numero, reason: 'la que está abierta toma el número del panel');

      // El jefe había puesto precios en su equipo: pasan al panel y llegan a Ana
      await pumpEventQueue();
      final precio = 300 + DateTime.now().second;
      await jefe.cat.ponerPrecio('par-usb', precio);
      expect(await jefe.vin.entrar('prueba.jefe', clave), isNull);
      expect(jefe.vin.problema, isNull);
      expect((await jefe.lista).map((c) => c.id), contains(vieja.id));
      await ana.vin.sincronizar();
      await pumpEventQueue();
      expect(ana.cat.componente('par-usb')!.precio, jefe.cat.componente('par-usb')!.precio);
      expect(ana.cat.equipos.length, 8);
      expect(ana.cat.componente('video-gt710')!.imagen, anyOf(isNull, startsWith('${ServicioPanel.base}/uploads/')));

      // Un regalo llega al panel y al otro equipo como regalo, sin tocar el total
      final conRegalo = await ana.cotizar('Con regalo');
      ana.cot.alternarRegalo('otro-llavero', 'Llavero');
      ana.cot.editar((b) => b.tienda = 'Sucursal Ceja');
      await ana.cot.guardar();
      expect(await ana.vin.sincronizar(), isNull);
      await jefe.vin.sincronizar();
      final recibida = (await jefe.db.cotizacion(conRegalo.id))!;
      expect((await jefe.db.abrirCotizacion(recibida)).regalos.single.nombre, 'Llavero');
      expect(recibida.total, conRegalo.total);
      expect(recibida.tienda, 'Sucursal Ceja');

      // Sin internet: usa un número apartado y lo conserva al enviarse
      ana.internet = false;
      final offline = await ana.cotizar("Sin señal O'Brien ñ");
      expect(offline.reservado, isTrue);
      expect(await ana.vin.sincronizar(), contains('internet'));
      expect(ana.vin.vinculado, isTrue);
      final delJefe = await jefe.cotizar('Del jefe');
      expect(delJefe.numero, isNot(offline.numero));
      await jefe.vin.sincronizar();
      ana.internet = true;
      expect(await ana.vin.sincronizar(), isNull);
      expect((await ana.db.cotizacion(offline.id))!.numero, offline.numero);
      expect((await ana.lista).map((c) => c.id), isNot(contains(delJefe.id)), reason: 'Ana no ve lo del jefe');

      // El jefe marca la de Ana como aceptada; a Ana le llega en la pantalla abierta
      await jefe.vin.sincronizar();
      final enJefe = (await jefe.lista).firstWhere((c) => c.id == offline.id);
      expect([enJefe.cliente, enJefe.vendedor, enJefe.total], ["Sin señal O'Brien ñ", 'Ana Prueba', 5300]);
      expect((await jefe.db.itemsDe(offline.id)).length, 8);
      await jefe.db.cambiarEstado(offline.id, EstadoCotizacion.aceptada);
      await jefe.vin.sincronizar();
      await ana.vin.sincronizar();
      expect(ana.cot.b.estado, EstadoCotizacion.aceptada);

      // El reloj de Ana está atrasado: su cambio posterior igual vale
      await (ana.db.update(ana.db.cotizaciones)..where((c) => c.id.equals(offline.id))).write(CotizacionesCompanion(actualizado: Value(DateTime.now().add(const Duration(minutes: 3)))));
      await ana.db.cambiarEstado(offline.id, EstadoCotizacion.rechazada);
      await ana.vin.sincronizar();
      await jefe.vin.sincronizar();
      expect((await jefe.db.cotizacion(offline.id))!.estado, EstadoCotizacion.rechazada);

      // Borrar en un equipo la quita del otro
      await jefe.db.borrarCotizacion(offline.id);
      expect((await jefe.lista).map((c) => c.id), isNot(contains(offline.id)));
      await jefe.vin.sincronizar();
      await ana.vin.sincronizar();
      expect(await ana.db.cotizacion(offline.id), isNull);
      expect(ana.cot.b.id, isNull);

      // Si otra persona entra en el equipo del jefe, no ve lo de los demás
      expect(await jefe.vin.entrar('prueba.ana', clave), isNull);
      expect((await jefe.lista).map((c) => c.id), isNot(contains(delJefe.id)));

      // Todos los productos publicados, con su categoría
      expect(await ana.aj.actualizarTienda(), isNull);
      final p = await ana.db.verLaptops().first;
      expect(p.map((x) => x.categoria).toSet(), containsAll(['laptops', 'tablets']));
      expect(utf8.encode(await ana.db.exportar()), isNotEmpty);
      expect(await ana.db.exportar(), isNot(contains('token')));
      await ana.cerrar();
      await jefe.cerrar();
    });
  });
}
