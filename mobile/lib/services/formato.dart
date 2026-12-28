/// "Bs 10.500", igual que en la tienda
String bs(int n) => 'Bs ${miles(n)}';
String miles(int n) => (n < 0 ? '-' : '') + n.abs().toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+$)'), (_) => '.');

/// "+ Bs 300" o "- Bs 200", para los cambios sobre un equipo base
String cambio(int n) => '${n < 0 ? '-' : '+'} ${bs(n.abs())}';

String fecha(DateTime d) => '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';

String garantia(int meses) => switch (meses) {
  0 => 'Sin garantía',
  12 => '1 año de garantía',
  _ when meses % 12 == 0 => '${meses ~/ 12} años de garantía',
  _ => '$meses meses de garantía',
};

String sinTildes(String s) {
  const con = 'áéíóúüñ', sin = 'aeiouun';
  return s.toLowerCase().split('').map((c) => con.contains(c) ? sin[con.indexOf(c)] : c).join();
}
