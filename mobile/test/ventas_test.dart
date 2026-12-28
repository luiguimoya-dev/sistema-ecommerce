import 'package:flutter_test/flutter_test.dart';
import 'package:novatech_cotizador/models/borrador.dart';
import 'package:novatech_cotizador/models/filtros.dart';
import 'package:novatech_cotizador/models/programas_info.dart';
import 'package:novatech_cotizador/models/respaldo.dart';
import 'package:novatech_cotizador/models/tipos.dart';
import 'package:novatech_cotizador/services/envio.dart';

void main() {
  test('la familia del procesador se reconoce como lo escribe la tienda', () {
    const casos = {
      'Intel Core i5-12450HX': 'Intel Core i5', 'Intel Core 5 210H': 'Intel Core 5', 'Intel Core i3-1315U': 'Intel Core i3',
      'AMD Ryzen 5 7535HS': 'AMD Ryzen 5', 'AMD Ryzen 3 30': 'AMD Ryzen 3', 'AMD Athlon Silver 7120U': 'AMD Athlon',
      'Intel Celeron N4500': 'Intel Celeron', 'Intel Core Ultra 7 155H': 'Intel Core Ultra 7', 'Octa-core': null, '': null,
    };
    casos.forEach((p, f) => expect(familiaProcesador(p), f, reason: p));
  });

  test('garantías y licencias según el equipo', () {
    final pc = Borrador();
    expect(garantiasDe(pc).map((g) => g.plazo), ['3 años', '1 año']);
    expect(conLicencias(pc), isFalse);
    pc.items.add(const ItemCotizado(tipo: TipoParte.sistema, nombre: 'Windows 11 Pro', precio: 0));
    expect(conLicencias(pc), isTrue);
    final laptop = Borrador(tipo: TipoCotizacion.laptop)..garantiaMeses = 12;
    expect(garantiasDe(laptop).single.plazo, '1 año');
    // Una tablet con Android no lleva Windows
    laptop.items.add(const ItemCotizado(tipo: TipoParte.laptop, nombre: 'TCL TAB 10L', detalle: 'Android 14', precio: 2000));
    expect(conLicencias(laptop), isFalse);
  });

  test('números de WhatsApp y logos', () {
    expect(numeroWhatsApp('700-00 000', '591'), '59170000000');
    expect(numeroWhatsApp('+591 70000000', '591'), '59170000000');
    expect(numeroWhatsApp('', '591'), '');
    expect(infoPrograma('Mozilla Firefox')!.$1, 'assets/programas/firefox.webp');
    expect(infoPrograma('Otro programa'), isNull);
  });
}
