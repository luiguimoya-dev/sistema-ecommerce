import 'dart:convert';
import 'dart:typed_data';

import 'package:file_selector/file_selector.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../controllers/ajustes_controlador.dart';
import '../controllers/vinculo_controlador.dart';
import '../models/base_datos.dart';
import '../services/formato.dart';
import 'editores.dart';
import 'widgets/ancho.dart';
import 'widgets/marca.dart';
import 'widgets/vinculo.dart';

class AjustesVista extends StatefulWidget {
  const AjustesVista({super.key});
  @override
  State<AjustesVista> createState() => _AjustesVistaState();
}

class _AjustesVistaState extends State<AjustesVista> {
  late final _aj = context.read<AjustesControlador>();

  void _guardar({int? validez, int? garantia}) =>
      _aj.guardar(vendedor: _aj.vendedor, validezDias: validez ?? _aj.validezDias, garantiaPcMeses: garantia ?? _aj.garantiaPcMeses);

  Future<void> _exportar() async {
    final texto = await context.read<BaseDatos>().exportar();
    final nombre = 'cotizador-${DateTime.now().toIso8601String().substring(0, 10)}.json';
    await SharePlus.instance.share(ShareParams(
      files: [XFile.fromData(Uint8List.fromList(utf8.encode(texto)), mimeType: 'application/json', name: nombre)], fileNameOverrides: [nombre]));
  }

  Future<void> _importar() async {
    final db = context.read<BaseDatos>();
    final f = await openFile(acceptedTypeGroups: const [XTypeGroup(label: 'Copia', extensions: ['json'], mimeTypes: ['application/json', 'text/plain', 'application/octet-stream'])]);
    if (f == null || !mounted) return;
    if (!await confirmar(context, titulo: '¿Traer esta copia?', texto: 'Se suman sus cotizaciones y se actualizan los precios repetidos. No se borra nada.', si: 'Traer')) return;
    try {
      final n = await db.importar(utf8.decode(await f.readAsBytes()));
      if (mounted) avisar(context, n == 1 ? 'Listo: 1 cotización traída' : 'Listo: $n cotizaciones traídas');
    } catch (e) {
      debugPrint('$e');
      if (mounted) avisar(context, e is FormatException && e.source == null ? e.message : 'Ese archivo está dañado o no es una copia del cotizador.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final aj = context.watch<AjustesControlador>();
    final t = aj.tienda;
    final v = context.watch<VinculoControlador>();
    const sep = SizedBox(height: 14);
    return Scaffold(
      appBar: AppBar(title: const Text('Ajustes')),
      body: ListView(padding: const EdgeInsets.fromLTRB(16, 18, 16, 28), children: [DosColumnas(separacion: 40, izquierda: [
        const TarjetaVinculo(),
        const SizedBox(height: 26),
        Text('Para cotizaciones nuevas', style: titulo(22)), sep,
        DropdownButtonFormField<int>(
          initialValue: aj.validezDias, decoration: const InputDecoration(labelText: 'Precio válido por'), onChanged: (v) => _guardar(validez: v),
          items: [for (final d in {1, 3, 7, 15, 30, aj.validezDias}.toList()..sort()) DropdownMenuItem(value: d, child: Text(d == 1 ? '1 día' : '$d días'))]),
        sep,
        CampoGarantia(etiqueta: 'Garantía de las PC armadas desde cero', valor: aj.garantiaPcMeses, alCambiar: (g) => _guardar(garantia: g)),
        const SizedBox(height: 26),
        Text('Datos de la tienda', style: titulo(22)), const SizedBox(height: 8),
        Text('${t.nombre}\nWhatsApp ${t.telefonoLocal}\n${t.direccion}, ${t.ciudad}\n${t.horario}\nProductos: ${garantia(t.garantiaMeses).toLowerCase()}', style: const TextStyle(height: 1.55, fontSize: 15)),
        const SizedBox(height: 6),
        Text('Se leen de la página web. Se cambian en su panel, en Configuración.', style: TextStyle(color: Marca.suave, fontSize: 14, height: 1.4)),
        sep,
        OutlinedButton.icon(
          onPressed: aj.actualizando ? null : () async {
            final e = await aj.actualizarTienda() ?? await v.sincronizar();
            if (context.mounted) avisar(context, e ?? 'Todo al día');
          },
          icon: const Icon(Icons.sync), label: Text(aj.actualizando ? 'Actualizando…' : 'Actualizar ahora')),
        const SizedBox(height: 26),
      ], derecha: [
        Text('Copia de seguridad', style: titulo(22)), const SizedBox(height: 8),
        Text('${v.vinculado ? 'Tus cotizaciones también quedan guardadas en la página web. Si quieres, puedes hacer además una copia aparte.' : 'Las cotizaciones se guardan solo en este dispositivo. Haz una copia de vez en cuando y guárdala en Drive o envíatela.'} Lleva los nombres y celulares de tus clientes: no la compartas con cualquiera.',
          style: TextStyle(color: Marca.suave, fontSize: 14.5, height: 1.45)),
        sep,
        FilledButton.icon(onPressed: _exportar, icon: const Icon(Icons.save_alt), label: const Text('Hacer una copia')),
        const SizedBox(height: 10),
        OutlinedButton.icon(onPressed: _importar, icon: const Icon(Icons.restore), label: const Text('Traer una copia')),
      ])]),
    );
  }
}
