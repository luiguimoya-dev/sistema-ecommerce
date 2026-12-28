import 'dart:convert';

import 'package:drift/drift.dart' show driftRuntimeOptions;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:novatech_cotizador/controllers/ajustes_controlador.dart';
import 'package:novatech_cotizador/controllers/catalogo_controlador.dart';
import 'package:novatech_cotizador/controllers/cotizador_controlador.dart';
import 'package:novatech_cotizador/models/base_datos.dart';
import 'package:novatech_cotizador/models/borrador.dart';
import 'package:novatech_cotizador/models/tipos.dart';
import 'package:novatech_cotizador/services/formato.dart';
import 'package:novatech_cotizador/services/tienda.dart';
import 'package:novatech_cotizador/services/envio.dart';

final producto = {
  'id': 'lap1', 'slug': 'x', 'name': 'TUF Gaming', 'brand': 'ASUS', 'price': 10500, 'stock': 3,
  'images': ['/uploads/a.webp'], 'specs': {'Procesador': 'Core 5', 'Memoria RAM': '8 GB', 'Tipo de RAM': 'DDR5'},
};

void main() {
  driftRuntimeOptions.dontWarnAboutMultipleDatabases = true;
  late BaseDatos db;
  late AjustesControlador aj;
  late CatalogoControlador cat;
  late CotizadorControlador cot;
  var internet = true;

  setUp(() async {
    db = BaseDatos(NativeDatabase.memory());
    aj = AjustesControlador(db, ServicioTienda(MockClient((r) async => !internet
      ? http.Response('x', 503)
      : http.Response.bytes(utf8.encode(jsonEncode(r.url.path.endsWith('settings')
          ? {'name': 'NovaTech', 'whatsapp': '59170000000', 'warrantyMonths': 12}
          : {'items': [producto], 'total': 1})), 200))));
    internet = true;
    await aj.cargar();
    cat = CatalogoControlador(db);
    cot = CotizadorControlador(db, aj)..nueva();
    await Future.delayed(const Duration(milliseconds: 50));
  });
  tearDown(() async {
    cot.dispose();
    cat.dispose();
    await db.close();
  });

  void usarBase(String nombre) {
    final e = cat.equipos.firstWhere((e) => e.nombre == nombre);
    cot.usarEquipo(e, cat.partesDe(e));
  }

  test('empieza con los 8 equipos y sus 8 partes', () {
    expect(cat.equipos.length, 8);
    for (final e in cat.equipos) {
      final p = cat.partesDe(e);
      expect(p.length, 8, reason: e.nombre);
      Componente de(TipoParte t) => p.firstWhere((c) => c.tipo == t);
      expect(Borrador.revisar(de(TipoParte.cpu), de(TipoParte.placa), de(TipoParte.ram)), isEmpty, reason: e.nombre);
    }
  });

  test('cambiar, volver y quitar partes de un equipo base', () {
    usarBase('AMD Ryzen 5 5600GT');
    expect(cot.b.total, 6800);
    cot.ponerParte(cat.componente('ram-16-d4')!, 300);
    expect(cot.b.total, 7100);
    expect(cot.b.parte(TipoParte.ram)!.incluido, isFalse);
    cot.ponerParte(cat.componente('ram-8-d4')!, 999); // volver a la incluida no cobra nada
    expect(cot.b.total, 6800);
    cot.quitarParte(TipoParte.monitor, descuento: 700);
    expect(cot.b.total, 6100);
    cot.ponerParte(cat.componente('mon-20')!, 0);
    expect(cot.b.total, 6800);
    cot.ponerParte(cat.componente('par-usb')!, 80); // no venía: suma entero y se quita entero
    expect(cot.b.total, 6880);
    cot.quitarParte(TipoParte.parlantes);
    expect(cot.b.total, 6800);
    cot.editar((b) => b..cantidad = 3..descuento = 400);
    expect(cot.b.total, 20000);
  });

  test('avisa partes incompatibles', () {
    cot.ponerParte(cat.componente('cpu-8500g')!, 1);
    cot.ponerParte(cat.componente('placa-a520m')!, 1);
    final c = cat.componente('cpu-8500g'), p = cat.componente('placa-a520m'), r = cat.componente('ram-8-d5');
    expect(Borrador.revisar(c, p, r).length, 2);
    expect(Borrador.revisar(c, null, r), isEmpty);
  });

  test('guardar, abrir, numerar y duplicar', () async {
    usarBase('AMD Athlon');
    cot.quitarParte(TipoParte.monitor, descuento: 500);
    cot.editar((b) => b.cliente = 'Ana');
    expect(cot.sinGuardar, isTrue);
    await cot.guardar();
    expect(cot.sinGuardar, isFalse);
    expect(cot.b.codigo, 'COT-00001');
    await cot.guardar(estado: EstadoCotizacion.enviada);
    final filas = await db.verCotizaciones().first;
    expect(filas.single.total, 4800);
    final b = await db.abrirCotizacion(filas.single);
    expect(b.total, 4800);
    expect(b.parte(TipoParte.monitor)!.quitado, isTrue);
    cot.duplicar(b);
    await cot.guardar();
    expect(cot.b.codigo, 'COT-00002');
    expect(cot.b.cliente, '');
    expect((await db.select(db.cotizacionItems).get()).length, 16);
    await db.borrarCotizacion(filas.single.id);
    expect((await db.select(db.cotizacionItems).get()).length, 8);
  });

  test('recupera lo que se estaba armando si se cierra la app', () async {
    usarBase('AMD Ryzen 3');
    cot.editar((b) => b.notas = 'Ojo');
    await cot.respaldar();
    final otro = CotizadorControlador(db, aj);
    await otro.recuperar();
    expect(otro.b.total, 5600);
    expect(otro.b.notas, 'Ojo');
    expect(otro.sinGuardar, isTrue);
    otro.dispose();
  });

  test('laptops: trae de la tienda, suma cantidades y aguanta sin internet', () async {
    expect(await aj.actualizarTienda(), isNull);
    final l = (await db.verLaptops().first).single;
    expect(l.nombreCompleto, 'ASUS TUF Gaming');
    expect(l.imagen, '${ServicioTienda.urlInicial}/uploads/a.webp');
    expect(l.resumen, 'Core 5 · 8 GB DDR5');
    cot.nueva(TipoCotizacion.laptop);
    cot..agregarLaptop(l)..agregarLaptop(l);
    expect(cot.b.items.single.cantidad, 2);
    expect(cot.b.total, 21000);
    expect(cot.b.garantiaMeses, 12);
    internet = false;
    expect(await aj.actualizarTienda(), contains('No se pudo conectar'));
    expect((await db.verLaptops().first).length, 1);
    expect(aj.tienda.whatsapp, '59170000000');
  });

  test('la copia de seguridad se restaura en otro celular sin pisar números', () async {
    usarBase('AMD Athlon');
    cot.editar((b) => b.cliente = "O'Brien \"Ñ\"");
    await cot.guardar();
    await cat.ponerPrecio('ram-16-d4', 650);
    final copia = await db.exportar();

    final otra = BaseDatos(NativeDatabase.memory());
    final aj2 = AjustesControlador(otra, ServicioTienda(MockClient((_) async => http.Response('', 500))));
    final cot2 = CotizadorControlador(otra, aj2)..nueva();
    cot2.ponerParte(cat.componente('cpu-athlon')!, 900);
    await cot2.guardar();
    expect(await otra.importar(copia), 1);
    expect(await otra.importar(copia), 1); // repetirla no duplica
    final filas = await otra.verCotizaciones().first;
    expect(filas.map((c) => c.numero), [2, 1]);
    expect(filas.first.cliente, "O'Brien \"Ñ\"");
    expect((await otra.abrirCotizacion(filas.first)).items.length, 8);
    expect((await otra.select(otra.componentes).get()).firstWhere((c) => c.id == 'ram-16-d4').precio, 650);
    expect((await otra.select(otra.equipoPartes).get()).length, 64);
    await expectLater(otra.importar('{"app":"otra"}'), throwsFormatException);
    await expectLater(otra.importar('hola'), throwsFormatException);
    cot2.dispose();
    await otra.close();
  });

  test('un componente usado por un equipo se detecta', () {
    expect(cat.equiposCon('mon-22').single.nombre, 'Intel Core i7 9na gen.');
    expect(cat.equiposCon('mon-20').length, 7);
  });

  test('formatos', () {
    expect(bs(1234567), 'Bs 1.234.567');
    expect(bs(0), 'Bs 0');
    expect(cambio(-700), '- Bs 700');
    expect(garantia(36), '3 años de garantía');
    expect(garantia(12), '1 año de garantía');
    expect(garantia(6), '6 meses de garantía');
    expect(numeroWhatsApp('7000 0000', '591'), '59170000000');
    expect(numeroWhatsApp('+591 70000000', '591'), '59170000000');
  });
}
