import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

/// Paleta de la marca, igual que la tienda en línea
abstract final class Marca {
  static const navy = Color(0xFF0B2D5B);
  static const teal = Color(0xFF0094B3);
  static const cian = Color(0xFF00D1C1);
  static const cielo = Color(0xFFA7E4F5);
  static const papel = Color(0xFFF5FAFF);
  static final suave = navy.withValues(alpha: .72);
  static final linea = navy.withValues(alpha: .13);

  static ThemeData tema() {
    final base = ThemeData(
      useMaterial3: true,
      fontFamily: 'Inter',
      scaffoldBackgroundColor: papel,
      colorScheme: ColorScheme.fromSeed(seedColor: navy).copyWith(
        primary: navy, onPrimary: Colors.white, secondary: teal, tertiary: cian, surface: Colors.white, onSurface: navy,
        onSurfaceVariant: suave, secondaryContainer: cielo, onSecondaryContainer: navy, outline: navy.withValues(alpha: .4), outlineVariant: linea,
        error: navy, surfaceTint: Colors.transparent,
        surfaceContainerLowest: Colors.white, surfaceContainerLow: Colors.white, surfaceContainer: Colors.white, surfaceContainerHigh: Colors.white, surfaceContainerHighest: papel,
      ),
    );
    final borde = OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: navy.withValues(alpha: .25)));
    return base.copyWith(
      iconTheme: const IconThemeData(color: navy),
      textTheme: base.textTheme.apply(bodyColor: navy, displayColor: navy),
      appBarTheme: const AppBarTheme(
        backgroundColor: navy, foregroundColor: Colors.white, elevation: 0, scrolledUnderElevation: 0,
        titleTextStyle: TextStyle(fontFamily: 'Barlow', fontWeight: FontWeight.w800, fontSize: 25, color: Colors.white),
        systemOverlayStyle: SystemUiOverlayStyle.light,
      ),
      dividerTheme: DividerThemeData(color: linea, thickness: 1, space: 1),
      filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
        backgroundColor: navy, foregroundColor: Colors.white, minimumSize: const Size(64, 52),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        textStyle: const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w700, fontSize: 16),
      )),
      outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(
        foregroundColor: navy, minimumSize: const Size(64, 52), side: BorderSide(color: navy.withValues(alpha: .35)),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        textStyle: const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, fontSize: 15),
      )),
      textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(
        foregroundColor: navy, minimumSize: const Size(48, 48),
        textStyle: const TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w700, fontSize: 15),
      )),
      inputDecorationTheme: InputDecorationTheme(
        filled: true, fillColor: Colors.white, border: borde, enabledBorder: borde,
        focusedBorder: borde.copyWith(borderSide: const BorderSide(color: teal, width: 2)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: Colors.white, indicatorColor: cielo, height: 68,
        labelTextStyle: WidgetStateProperty.resolveWith((s) => TextStyle(
          fontFamily: 'Inter', fontSize: 13, color: navy, fontWeight: s.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w400)),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: navy, behavior: SnackBarBehavior.floating, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        contentTextStyle: const TextStyle(fontFamily: 'Inter', color: Colors.white, fontSize: 15), actionTextColor: cian,
      ),
      bottomSheetTheme: const BottomSheetThemeData(backgroundColor: Colors.white, showDragHandle: true, shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24)))),
      dialogTheme: DialogThemeData(backgroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        titleTextStyle: const TextStyle(fontFamily: 'Barlow', fontWeight: FontWeight.w800, fontSize: 25, height: 1.1, color: navy)),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? Colors.white : navy.withValues(alpha: .55)),
        trackColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? teal : papel),
      ),
    );
  }
}

/// Títulos y montos
TextStyle titulo(double t, {Color color = Marca.navy, FontWeight peso = FontWeight.w800}) =>
    TextStyle(fontFamily: 'Barlow', fontWeight: peso, fontSize: t, height: 1.1, color: color);

void avisar(BuildContext c, String texto, {String? accion, VoidCallback? alTocar}) {
  ScaffoldMessenger.of(c)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Text(texto), persist: false, duration: Duration(seconds: texto.length > 60 ? 6 : 3),
      action: accion == null ? null : SnackBarAction(label: accion, onPressed: alTocar!),
    ));
}

Future<bool> confirmar(BuildContext c, {required String titulo, required String texto, required String si}) async =>
    await showDialog<bool>(context: c, builder: (c) => AlertDialog(
      title: Text(titulo), content: Text(texto),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancelar')),
        FilledButton(onPressed: () => Navigator.pop(c, true), child: Text(si)),
      ],
    )) ?? false;

/// Mensaje cuando una lista está vacía
class Vacio extends StatelessWidget {
  const Vacio({super.key, required this.icono, required this.texto, this.accion});
  final IconData icono;
  final String texto;
  final Widget? accion;

  @override
  Widget build(BuildContext context) => Center(child: SingleChildScrollView(
    padding: const EdgeInsets.all(32),
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      Icon(icono, size: 56, color: Marca.teal),
      const SizedBox(height: 14),
      Text(texto, textAlign: TextAlign.center, style: TextStyle(fontSize: 16, height: 1.4, color: Marca.suave)),
      if (accion != null) ...[const SizedBox(height: 18), accion!],
    ]),
  ));
}

/// Botones − 2 +
class Contador extends StatelessWidget {
  const Contador({super.key, required this.valor, required this.alCambiar, this.minimo = 0});
  final int valor, minimo;
  final ValueChanged<int> alCambiar;

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
    IconButton(
      tooltip: valor <= 1 && minimo == 0 ? 'Quitar' : 'Uno menos',
      onPressed: valor <= minimo ? null : () => alCambiar(valor - 1),
      icon: Icon(valor <= 1 && minimo == 0 ? Icons.delete_outline : Icons.remove_circle_outline, color: valor <= minimo ? Marca.linea : Marca.navy),
    ),
    ConstrainedBox(constraints: const BoxConstraints(minWidth: 26), child: Text('$valor', textAlign: TextAlign.center, style: titulo(21))),
    IconButton(tooltip: 'Uno más', onPressed: () => alCambiar(valor + 1), icon: const Icon(Icons.add_circle_outline)),
  ]);
}

/// Campo para montos en bolivianos: solo números, con puntos de miles
class CampoMonto extends StatelessWidget {
  const CampoMonto({super.key, required this.control, required this.etiqueta, this.ayuda, this.autofocus = false, this.alCambiar, this.validar});
  final TextEditingController control;
  final String etiqueta;
  final String? ayuda;
  final bool autofocus;
  final ValueChanged<int?>? alCambiar;
  final String? Function(int?)? validar;

  static int? leer(String t) => int.tryParse(t.replaceAll('.', ''));

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: control, autofocus: autofocus, keyboardType: TextInputType.number,
    inputFormatters: [_Miles()],
    decoration: InputDecoration(labelText: etiqueta, helperText: ayuda, helperMaxLines: 3, prefixText: 'Bs '),
    onChanged: alCambiar == null ? null : (t) => alCambiar!(leer(t)),
    validator: validar == null ? null : (t) => validar!(leer(t ?? '')),
  );
}

class _Miles extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue antes, TextEditingValue n) {
    var d = n.text.replaceAll(RegExp(r'\D'), '').replaceFirst(RegExp(r'^0+(?=\d)'), '');
    if (d.length > 7) d = d.substring(0, 7);
    final t = d.replaceAllMapped(RegExp(r'\B(?=(\d{3})+$)'), (_) => '.');
    return TextEditingValue(text: t, selection: TextSelection.collapsed(offset: t.length));
  }
}
