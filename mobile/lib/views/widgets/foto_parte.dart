import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/catalogo_controlador.dart';
import '../../models/tipos.dart';
import 'marca.dart';

/// Fotos que trae la app, buscadas por el nombre: sirven también para lo que se escribe a mano.
/// La primera regla que coincide gana. Son de referencia; en el panel se puede subir la foto exacta.
const _reglas = <TipoParte, List<(String, String)>>{
  TipoParte.cpu: [
    ('athlon', 'cpu-athlon'),
    (r'ryzen 7.*\b[89]\d{3}', 'cpu-ryzen-8000'),
    (r'ryzen.*\b[789]\d{3}', 'cpu-chip-amd'),
    ('ryzen 3', 'cpu-ryzen-3'), ('ryzen 5', 'cpu-ryzen-5'), ('ryzen 7', 'cpu-ryzen-7'),
    (r'i3\b.*\b12', 'cpu-i3'), (r'i5\b.*\b12', 'cpu-i5'), (r'i7\b.*\b12', 'cpu-i7'),
    (r'intel|core|celeron|pentium|\bi[3579]\b', 'cpu-chip-intel'),
    ('amd|ryzen', 'cpu-chip-amd'),
  ],
  TipoParte.placa: [
    ('a620|b650|b840|b850|x670|x870|am5', 'placa-a620m'),
    ('h[1-9]10|b[1-9]60|z[1-9]90|intel|lga', 'placa-h610m'),
    ('a[35]20|b[45]50|x[45]70|amd|am4', 'placa-a520m'),
  ],
  TipoParte.ram: [('hyperx', 'ram-hyperx'), ('ddr5|fury', 'ram-ddr5'), ('', 'ram-ddr4')],
  TipoParte.disco: [('nv1', 'disco-nv1'), ('nv2', 'disco-nv2'), (r'nvme|m\.?2', 'disco-m2'), ('hdd|disco duro', ''), ('ssd|sata', 'disco-sata')],
  TipoParte.video: [('integrad', 'video-integrada'), ('', 'video')],
  TipoParte.gabinete: [('delux|oficina', 'gabinete-delux'), ('', 'gabinete-rgb')],
  TipoParte.fuente: [('', 'fuente')],
  TipoParte.monitor: [('', 'monitor')],
  TipoParte.teclado: [('', 'teclado-mouse')],
  TipoParte.parlantes: [('', 'parlantes')],
  TipoParte.sistema: [('windows', 'windows')],
};

/// Archivo de la foto que trae la app, o nada si no tiene una parecida
String? fotoIncluida(TipoParte tipo, String nombre, [String detalle = '']) {
  final t = '$nombre $detalle'.toLowerCase();
  for (final (regla, foto) in _reglas[tipo] ?? const <(String, String)>[]) {
    if (RegExp(regla).hasMatch(t)) return foto.isEmpty ? null : 'assets/partes/$foto.webp';
  }
  return null;
}

/// Foto de un componente: la que se subió en el panel, la que trae la app o su ícono
class FotoParte extends StatelessWidget {
  const FotoParte({super.key, required this.tipo, required this.nombre, this.detalle = '', this.origenId});
  final TipoParte tipo;
  final String nombre, detalle;
  final String? origenId;

  @override
  Widget build(BuildContext context) {
    final subida = context.select<CatalogoControlador, String?>((c) => c.componente(origenId)?.imagen);
    final incluida = fotoIncluida(tipo, nombre, detalle);
    final sin = incluida == null
        ? FittedBox(child: Padding(padding: const EdgeInsets.all(10), child: Icon(tipo.icono, color: Marca.teal)))
        : Image.asset(incluida, fit: BoxFit.contain, filterQuality: FilterQuality.medium, excludeFromSemantics: true);
    return subida == null ? sin : Image.network(subida, fit: BoxFit.contain, cacheWidth: 700, excludeFromSemantics: true, errorBuilder: (_, _, _) => sin);
  }
}

/// La foto en un cuadro del mismo tamaño, para las listas
class CuadroParte extends StatelessWidget {
  const CuadroParte(this.foto, {super.key, this.tam = 64});
  final Widget foto;
  final double tam;

  @override
  Widget build(BuildContext context) => Container(
    width: tam, height: tam, padding: const EdgeInsets.all(5), alignment: Alignment.center,
    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Marca.linea)),
    child: foto,
  );
}
