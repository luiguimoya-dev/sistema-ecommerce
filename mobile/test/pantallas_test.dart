import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:drift/drift.dart' show driftRuntimeOptions;
import 'package:drift/native.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:novatech_cotizador/controllers/ajustes_controlador.dart';
import 'package:novatech_cotizador/controllers/cotizador_controlador.dart';
import 'package:novatech_cotizador/controllers/vinculo_controlador.dart';
import 'package:novatech_cotizador/main.dart';
import 'package:novatech_cotizador/models/base_datos.dart';
import 'package:novatech_cotizador/models/borrador.dart';
import 'package:novatech_cotizador/models/respaldo.dart';
import 'package:novatech_cotizador/models/tipos.dart';
import 'package:novatech_cotizador/services/panel.dart';
import 'package:novatech_cotizador/services/pdf.dart';
import 'package:novatech_cotizador/services/tienda.dart';
import 'package:novatech_cotizador/views/widgets/combo_pc.dart';

/// Recorre la app como lo haría un vendedor, en un celular chico y con letra grande.
/// Con CAPTURAS=carpeta guarda imágenes de cada pantalla y los PDF para revisarlos.
final carpeta = Platform.environment['CAPTURAS'];

Map<String, Object> laptop(int n, String marca, String nombre, int precio) => {
  'id': 'l$n', 'slug': 'l$n', 'name': nombre, 'brand': marca, 'price': precio, 'stock': 10, 'images': [],
  'specs': {'Procesador': 'Intel Core i5 12450HX', 'Memoria RAM': '8 GB', 'Tipo de RAM': 'DDR5', 'Almacenamiento': '512 GB SSD NVMe', 'Tarjeta gráfica': 'NVIDIA RTX 3050', 'Pantalla': '15,6 pulgadas', 'Sistema operativo': 'Windows 11 Pro'},
};

void main() {
  driftRuntimeOptions.dontWarnAboutMultipleDatabases = true;

  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    Future<void> letra(String f, List<String> a) async {
      final l = FontLoader(f);
      for (final x in a) {
        l.addFont(rootBundle.load(x));
      }
      await l.load();
    }
    await letra('Barlow', ['assets/fonts/Barlow-600.ttf', 'assets/fonts/Barlow-800.ttf']);
    await letra('Inter', ['assets/fonts/Inter-400.ttf', 'assets/fonts/Inter-600.ttf', 'assets/fonts/Inter-700.ttf']);
    await letra('MaterialIcons', ['fonts/MaterialIcons-Regular.otf']);
  });

  Future<void> recorrer(WidgetTester t, {required Size tam, required double letra, required String pre}) async {
    t.view..physicalSize = tam * 2..devicePixelRatio = 2;
    t.platformDispatcher.textScaleFactorTestValue = letra;
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearAllTestValues);
    late BaseDatos db;
    late AjustesControlador aj;
    late CotizadorControlador cot;
    late VinculoControlador vin;

    Future<void> pausa() async {
      for (var i = 0; i < 6; i++) {
        await t.runAsync(() => Future.delayed(const Duration(milliseconds: 15)));
        await t.pump(const Duration(milliseconds: 200));
      }
    }
    Future<void> foto(String n) async {
      await pausa();
      expect(t.takeException(), isNull, reason: n);
      if (carpeta == null) return;
      await t.runAsync(() async {
        final capa = t.binding.renderViews.first.debugLayer! as OffsetLayer;
        final img = await capa.toImage(Offset.zero & (tam * 2));
        final b = await img.toByteData(format: ui.ImageByteFormat.png);
        File('$carpeta/$pre$n.png').writeAsBytesSync(b!.buffer.asUint8List());
      });
    }
    Future<void> tocar(Finder f) async {
      if (f.evaluate().isEmpty) await t.scrollUntilVisible(f, 150, scrollable: find.byType(Scrollable).hitTestable().first);
      await t.ensureVisible(f.first);
      await t.pump();
      await t.tap(f.first);
      await pausa();
    }

    await t.runAsync(() async {
      db = BaseDatos(NativeDatabase.memory());
      aj = AjustesControlador(db, ServicioTienda(MockClient((r) async => http.Response.bytes(utf8.encode(jsonEncode(
        r.url.path.endsWith('settings') ? {'name': 'NovaTech'} : {'items': [laptop(1, 'ASUS', 'TUF Gaming F16', 10500), laptop(2, 'Lenovo', 'V15 G4', 7000), {...laptop(3, 'TCL', 'TCL TAB 10L LTE Gen 4', 2000), 'category': 'tablets'}], 'total': 3})), 200))));
      cot = CotizadorControlador(db, aj);
      vin = VinculoControlador(db, aj, cot, ServicioPanel(MockClient((r) async => http.Response.bytes(utf8.encode(jsonEncode(
        r.url.path.endsWith('login') ? {'token': 't', 'user': {'id': 'u1', 'name': 'Ana Prueba', 'username': 'ana', 'role': 'ADMIN'}}
        : {'user': {'id': 'u1', 'name': 'Ana Prueba', 'role': 'ADMIN'}, 'quotes': [], 'rejected': [], 'cursor': 0, 'more': false, 'numbers': [], 'catalog': null, 'release': {'version': '9.0.0', 'url': '/x'}})), 200))));
      await aj.cargar();
      await cot.recuperar();
      await aj.actualizarTienda();
    });
    await t.pumpWidget(App(db: db, ajustes: aj, cotizador: cot, vinculo: vin));
    await foto('01-vacia');

    await tocar(find.text('Empezar con un equipo base'));
    await foto('02-equipos');
    await tocar(find.text('AMD Ryzen 5 5600GT').hitTestable());
    expect(cot.b.total, 6800);
    await foto('03-base');

    // Cambiar la memoria: pregunta la diferencia y aparece en la pantalla principal
    await tocar(find.text('Memoria RAM'));
    await foto('04-ram');
    await tocar(find.text('16 GB DDR4'));
    await t.enterText(find.byType(TextFormField), '350');
    await foto('05-diferencia');
    await tocar(find.text('Listo'));
    expect(cot.b.total, 7150);
    expect(find.text('+ Bs 350'), findsOneWidget);

    // Agregar parlantes, que no venían
    await tocar(find.text('Parlantes'));
    await tocar(find.text('Parlantes de escritorio'));
    await t.enterText(find.byType(TextFormField), '80');
    await foto('06-precio');
    await tocar(find.text('Listo'));
    expect(cot.b.total, 7230);
    await foto('07-armada');
    final celular = find.byType(CustomScrollView).evaluate().isNotEmpty;
    expect(find.byType(NavigationRail).evaluate().isEmpty, celular);
    if (celular) await t.drag(find.byType(CustomScrollView).first, const Offset(0, 300));
    await foto('07b-subiendo');

    await tocar(find.text('Continuar'));
    await t.enterText(find.widgetWithText(TextField, 'Nombre del cliente'), 'María Quispe');
    await t.enterText(find.widgetWithText(TextField, 'Celular (WhatsApp)'), '70000000');
    await t.enterText(find.widgetWithText(TextField, 'Cotizado por'), 'Luis Prueba');
    await t.enterText(find.widgetWithText(TextField, 'Tienda'), 'Sucursal Ceja');
    await foto('08-cliente');
    await tocar(find.text('Solo guardar'));
    expect(cot.b.codigo, 'COT-00001');
    expect([cot.b.vendedor, cot.b.tienda, aj.vendedor, aj.sucursal], ['Luis Prueba', 'Sucursal Ceja', 'Luis Prueba', 'Sucursal Ceja']);

    await tocar(find.text('Guardadas'));
    await foto('09-guardadas');
    await tocar(find.text('Precios'));
    await foto('10-precios');
    await tocar(find.text('Componentes'));
    await foto('11-componentes');
    await tocar(find.text('Programas'));
    await foto('12-programas');
    await tocar(find.text('Ajustes'));
    await foto('13-ajustes');
    await tocar(find.text('Entrar'));
    expect(find.text('Escribe tu usuario y tu contraseña.'), findsOneWidget);
    await t.enterText(find.widgetWithText(TextField, 'Usuario'), 'ana');
    await t.enterText(find.widgetWithText(TextField, 'Contraseña'), 'x');
    await pausa();
    await tocar(find.text('Entrar'));
    expect(vin.vinculado, isTrue);
    expect(aj.vendedor, 'Ana Prueba');
    await foto('13b-conectado');
    await tocar(find.text('Precios'));
    await foto('13c-precios-panel');
    expect(find.text('Agregar programa'), findsNothing);
    await tocar(find.text('Guardadas'));
    await foto('13d-guardadas');

    // Cotizar laptops
    await tocar(find.text('Cotizar'));
    if (celular) await t.drag(find.byType(CustomScrollView).first, const Offset(0, 1500));
    await pausa();
    await tocar(find.text('Laptops y más').hitTestable());
    await tocar(find.text('Agregar producto'));
    await foto('14-laptops');
    // Filtrar por marca
    await tocar(find.text('Marca').hitTestable());
    await tocar(find.widgetWithText(CheckboxListTile, 'Lenovo'));
    await foto('14b-filtro');
    await tocar(find.text('Ver 1 producto'));
    await foto('14c-filtrado');
    expect(find.text('Lenovo V15 G4'), findsOneWidget);
    expect(find.text('ASUS TUF Gaming F16'), findsNothing);
    await tocar(find.text('Quitar filtros'));
    await t.enterText(find.byType(TextField), 'tuf');
    await pausa();
    await tocar(find.text('ASUS TUF Gaming F16').hitTestable());
    expect(cot.b.total, 10500);
    await foto('15-laptop');

    // Regalos: van sin costo y se pueden quitar
    await tocar(find.text('Continuar'));
    await tocar(find.text('Mouse'));
    await tocar(find.text('Funda'));
    await tocar(find.text('Mochila'));
    await tocar(find.text('Mochila'));
    await tocar(find.text('Otro…'));
    await t.enterText(find.widgetWithText(TextField, '¿Qué vas a regalar?'), 'Llavero');
    await tocar(find.text('Agregar'));
    await foto('16-regalos');
    expect(cot.b.regalos.map((i) => i.nombre), ['Mouse', 'Funda', 'Llavero']);
    expect(cot.b.total, 10500);

    await t.pumpWidget(const SizedBox());
    cot.dispose();
    await t.pump(const Duration(seconds: 5));
  }

  testWidgets('recorrido en un celular normal', (t) => recorrer(t, tam: const Size(393, 851), letra: 1, pre: ''));
  testWidgets('recorrido en un celular chico con letra grande', (t) => recorrer(t, tam: const Size(330, 620), letra: 1.4, pre: 'chico-'));

  testWidgets('recorrido en una tablet acostada', (t) => recorrer(t, tam: const Size(1691, 1056), letra: 1, pre: 'tablet-'));
  testWidgets('recorrido en una tablet parada', (t) => recorrer(t, tam: const Size(1056, 1691), letra: 1, pre: 'parada-'));
  testWidgets('recorrido en una tablet mediana con letra grande', (t) => recorrer(t, tam: const Size(900, 560), letra: 1.4, pre: 'mediana-'));
  testWidgets('recorrido en un celular acostado', (t) => recorrer(t, tam: const Size(851, 393), letra: 1, pre: 'acostado-'));

  testWidgets('los PDF se generan', (t) async {
    await t.runAsync(() async {
      final db = BaseDatos(NativeDatabase.memory());
      final programas = await db.verProgramas().first;
      final e = (await db.verEquipos().first)[2];
      final partes = await db.select(db.componentes).get();
      final ids = (await db.verPartes().first).where((p) => p.equipoId == e.id).map((p) => p.componenteId).toSet();
      final aj = AjustesControlador(db, ServicioTienda());
      final cot = CotizadorControlador(db, aj)
        ..nueva()
        ..usarEquipo(e, partes.where((p) => ids.contains(p.id)).toList()..sort((a, b) => a.tipo.index.compareTo(b.tipo.index)))
        ..ponerParte(partes.firstWhere((p) => p.id == 'ram-16-d4'), 350)
        ..quitarParte(TipoParte.monitor, descuento: 700)
        ..editar((b) => b..cliente = 'María Quispe 😀'..telefono = '70000000'..vendedor = 'Vendedor de prueba'..tienda = 'Sucursal Ceja'..cantidad = 2..descuento = 200..mostrarPrecios = true..incluirProgramas = true..notas = 'Incluye instalación en tu oficina.');
      final s = ServicioPdf();
      final pc = await s.cotizacion(cot.b..numero = 12, const DatosTienda(), dibujo: await imagenCombo(partesDelCombo(cot.b)), programas: programas);
      final lap = Borrador(tipo: TipoCotizacion.laptop)..numero = 13..garantiaMeses = 12;
      lap.items.addAll([
        for (var i = 0; i < 7; i++) ItemCotizado(tipo: TipoParte.laptop, nombre: 'ASUS TUF Gaming F16', detalle: 'Intel Core 5 210H · 8 GB DDR5 · 512 GB SSD NVMe · NVIDIA RTX 3050 · 15,6 pulgadas · Windows 11 Pro', precio: 10500, cantidad: i + 1),
        const ItemCotizado(tipo: TipoParte.extra, nombre: 'Cable HDMI', precio: 150),
        for (final MapEntry(:key, :value) in {...regalos, 'otro-llavero': 'Llavero'}.entries) ItemCotizado(tipo: TipoParte.extra, nombre: value, detalle: 'Regalo', precio: 0, origenId: 'regalo-$key'),
      ]);
      final laptops = await s.cotizacion(lap, const DatosTienda(), dibujo: null);
      final cat = await s.catalogoProgramas(programas, const DatosTienda());
      for (final (n, b) in [('pc', pc), ('laptops', laptops), ('programas', cat)]) {
        expect(b.length, greaterThan(5000));
        if (carpeta != null) File('$carpeta/$n.pdf').writeAsBytesSync(b);
      }
      cot.dispose();
      await db.close();
    });
    await t.pump(const Duration(seconds: 1));
  });
}
