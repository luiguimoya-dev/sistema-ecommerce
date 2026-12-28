/// Igual que `version` en pubspec.yaml (una prueba lo revisa)
const versionApp = '1.5.0';

/// 1.10.0 es más nueva que 1.9.0
bool esMasNueva(String a, String b) {
  List<int> n(String v) => v.split('.').map((x) => int.tryParse(x) ?? 0).toList();
  final x = n(a), y = n(b);
  for (var i = 0; i < 3; i++) {
    final p = i < x.length ? x[i] : 0, q = i < y.length ? y[i] : 0;
    if (p != q) return p > q;
  }
  return false;
}
