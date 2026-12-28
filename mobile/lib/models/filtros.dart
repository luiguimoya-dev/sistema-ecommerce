import '../services/formato.dart';
import '../services/tienda.dart';
import 'base_datos.dart';

/// Datos de un producto por los que se puede filtrar
enum Filtro {
  marca('Marca'),
  procesador('Procesador'),
  precio('Precio'),
  ram('Memoria RAM'),
  disco('Almacenamiento'),
  video('Tarjeta de video'),
  pantalla('Pantalla');

  const Filtro(this.nombre);
  final String nombre;

  String? de(Laptop l) {
    final d = l.datos;
    String? busca(String? t, String regla) => t == null ? null : RegExp(regla, caseSensitive: false).firstMatch(t)?[0];
    return switch (this) {
      marca => l.marca,
      procesador => familiaProcesador(d['Procesador'] ?? ''),
      ram => busca(d['Memoria RAM'], r'\d+ ?GB'),
      disco => busca(d['Almacenamiento'], r'\d+ ?(GB|TB)'),
      video => d['Tarjeta gráfica'] == null ? null : RegExp('RTX|GTX|dedicad', caseSensitive: false).hasMatch(d['Tarjeta gráfica']!) ? 'Dedicada' : 'Integrada',
      pantalla => busca(d['Pantalla'], r'\d+([.,]\d+)?')?.replaceAll('.', ',').replaceFirstMapped(RegExp(r'$'), (_) => ' pulgadas'),
      precio => tramos.firstWhere((t) => l.precio <= t.$1).$2,
    };
  }

  // Nada de «1 << 40»: en el navegador da 0
  static const tramos = [(5000, 'Hasta Bs 5.000'), (7000, 'Bs 5.001 a 7.000'), (10000, 'Bs 7.001 a 10.000'), (1000000000000, 'Más de Bs 10.000')];

  /// Opciones que existen en [lista], en un orden que se entiende
  List<String> opciones(Iterable<Laptop> lista) {
    final o = lista.map(de).nonNulls.toSet().toList();
    if (this == precio) return [for (final t in tramos) if (o.contains(t.$2)) t.$2];
    num peso(String s) => (num.tryParse(RegExp(r'\d+([.,]\d+)?').firstMatch(s)?[0]?.replaceAll(',', '.') ?? '') ?? 0) * (s.contains('TB') ? 1000 : 1);
    return o..sort(this == marca || this == procesador || this == video ? (a, b) => a.compareTo(b) : (a, b) => peso(a).compareTo(peso(b)));
  }
}

/// «Intel Core i5-12450HX» → «Intel Core i5»
String? familiaProcesador(String p) {
  final m = RegExp(r'(core ultra|core|ryzen)\s*(ai\s*)?(i?\d)(?!\d)|celeron|pentium|athlon|snapdragon', caseSensitive: false).firstMatch(p);
  if (m == null) return null;
  String may(String s) => s[0].toUpperCase() + s.substring(1).toLowerCase();
  final n = m[1] == null ? may(m[0]!) : '${m[1]!.split(' ').map(may).join(' ')} ${m[3]!.toLowerCase()}';
  return switch (n.split(' ').first) { 'Core' || 'Celeron' || 'Pentium' => 'Intel $n', 'Ryzen' || 'Athlon' => 'AMD $n', _ => n };
}

/// Lo que se eligió: varias opciones del mismo dato suman, datos distintos se combinan
typedef Eleccion = Map<Filtro, Set<String>>;

bool pasa(Laptop l, Eleccion e, String busqueda) {
  for (final MapEntry(key: f, value: v) in e.entries) {
    if (v.isNotEmpty && !v.contains(f.de(l))) return false;
  }
  final t = sinTildes('${l.nombreCompleto} ${l.resumen} ${l.datos['Modelo'] ?? ''}');
  return sinTildes(busqueda).split(' ').where((x) => x.isNotEmpty).every(t.contains);
}
