import 'dart:io';

import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:novatech_cotizador/models/base_datos.dart';
import 'package:novatech_cotizador/models/tipos.dart';
import 'package:novatech_cotizador/views/widgets/foto_parte.dart';

void main() {
  test('cada componente con el que empieza la app tiene su foto', () async {
    final db = BaseDatos(NativeDatabase.memory());
    for (final c in await db.select(db.componentes).get()) {
      final f = fotoIncluida(c.tipo, c.nombre, c.detalle);
      expect(f, isNotNull, reason: c.nombre);
      expect(File(f!).existsSync(), isTrue, reason: f);
    }
    await db.close();
  });

  test('la foto corresponde al modelo', () {
    String? f(TipoParte t, String n) => fotoIncluida(t, n)?.split('/').last.replaceAll('.webp', '');
    expect(f(TipoParte.cpu, 'AMD Ryzen 7 5700G'), 'cpu-ryzen-7');
    expect(f(TipoParte.cpu, 'AMD Ryzen 7 8700G'), 'cpu-ryzen-8000');
    // La caja de la foto dice «7»: el Ryzen 5 nuevo usa la del chip
    expect(f(TipoParte.cpu, 'AMD Ryzen 5 8500G'), 'cpu-chip-amd');
    expect(f(TipoParte.cpu, 'Intel Core i7 9na gen.'), 'cpu-chip-intel');
    expect(f(TipoParte.cpu, 'Intel Core i3 12va gen.'), 'cpu-i3');
    expect(f(TipoParte.cpu, 'Intel Core i5-12400F'), 'cpu-i5');
    expect(f(TipoParte.placa, 'ASUS PRIME B650M'), 'placa-a620m');
    expect(f(TipoParte.placa, 'H610M-HDV'), 'placa-h610m');
    expect(f(TipoParte.placa, 'ASRock B450M'), 'placa-a520m');
    expect(f(TipoParte.gabinete, 'Delux negro'), 'gabinete-delux');
    expect(f(TipoParte.disco, 'Disco duro 1 TB'), isNull);
    expect(f(TipoParte.extra, 'Mochila'), isNull);
  });
}
