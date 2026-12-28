import 'base_datos.dart';
import 'tipos.dart';

/// Un renglón de la cotización que se está armando
class ItemCotizado {
  const ItemCotizado({
    required this.tipo, required this.nombre, this.detalle = '', required this.precio,
    this.cantidad = 1, this.origenId, this.incluidoId, this.quitado = false,
  });

  final TipoParte tipo;
  final String nombre;
  final String detalle;

  /// Lo que suma (o resta) al total cada unidad. 0 en las partes ya incluidas en el equipo base.
  final int precio;
  final int cantidad;
  final String? origenId;
  final String? incluidoId;
  final bool quitado;

  /// Cortesía de la tienda: va en la cotización sin costo
  bool get esRegalo => tipo == TipoParte.extra && (origenId ?? '').startsWith(marcaRegalo);
  static const marcaRegalo = 'regalo-';

  /// Viene en el equipo base, sin cambios
  bool get incluido => incluidoId != null && incluidoId == origenId && !quitado;
  int get subtotal => precio * cantidad;

  ItemCotizado con({int? cantidad, int? precio}) => ItemCotizado(
    tipo: tipo, nombre: nombre, detalle: detalle, precio: precio ?? this.precio,
    cantidad: cantidad ?? this.cantidad, origenId: origenId, incluidoId: incluidoId, quitado: quitado,
  );
}

/// La cotización que está en la pantalla principal
class Borrador {
  Borrador({this.tipo = TipoCotizacion.escritorio});

  String? id;
  int? numero;
  DateTime? creada;
  EstadoCotizacion estado = EstadoCotizacion.borrador;
  TipoCotizacion tipo;
  String cliente = '', telefono = '', vendedor = '', tienda = '', notas = '', equipoNombre = '';
  int precioBase = 0, cantidad = 1, descuento = 0, validezDias = 7;
  int garantiaMeses = 36;
  bool mostrarPrecios = false, incluirProgramas = false;
  final List<ItemCotizado> items = [];

  bool get vacio => items.every((i) => i.esRegalo) && precioBase == 0;
  List<ItemCotizado> get regalos => items.where((i) => i.esRegalo).toList();
  bool get esPc => tipo == TipoCotizacion.escritorio;
  ItemCotizado? parte(TipoParte t) => items.where((i) => i.tipo == t).firstOrNull;
  int get precioUnidad => precioBase + items.fold(0, (s, i) => s + i.subtotal);
  int get subtotal => precioUnidad * (esPc ? cantidad : 1);
  int get total => subtotal > descuento ? subtotal - descuento : 0;
  String get codigo => numero == null ? 'Nueva' : 'COT-${numero.toString().padLeft(5, '0')}';
  DateTime get vence => (creada ?? DateTime.now()).add(Duration(days: validezDias));

  /// Avisos de partes que no van juntas. Solo opina si conoce los datos de ambas.
  static List<String> revisar(Componente? cpu, Componente? placa, Componente? ram) => [
    if (cpu?.zocalo != null && placa?.zocalo != null && cpu!.zocalo != placa!.zocalo)
      'El procesador usa ${cpu.zocalo} y la tarjeta madre es ${placa.zocalo}: no son compatibles.',
    if (ram?.tipoRam != null && placa?.tipoRam != null && ram!.tipoRam != placa!.tipoRam)
      'La memoria es ${ram.tipoRam} y la tarjeta madre usa ${placa.tipoRam}: no son compatibles.',
  ];
}
