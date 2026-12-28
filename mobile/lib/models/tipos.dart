import 'package:material_ui/material_ui.dart';

/// Partes de una PC, en el mismo orden que las hojas de cotización de la tienda.
/// En la base se guarda el nombre (`cpu`, `placa`…), que cualquier otro sistema puede leer.
enum TipoParte {
  cpu('Procesador', Icons.memory),
  placa('Tarjeta madre', Icons.developer_board),
  ram('Memoria RAM', Icons.view_week_outlined),
  disco('Almacenamiento', Icons.storage),
  video('Tarjeta de video', Icons.videogame_asset_outlined),
  gabinete('Gabinete', Icons.dns_outlined),
  fuente('Fuente de poder', Icons.power_outlined),
  monitor('Monitor', Icons.desktop_windows_outlined),
  teclado('Teclado y mouse', Icons.keyboard_outlined),
  parlantes('Parlantes', Icons.speaker_outlined),
  sistema('Sistema operativo', Icons.window_outlined),
  extra('Extra', Icons.add_box_outlined),
  laptop('Producto', Icons.laptop_mac_outlined);

  const TipoParte(this.nombre, this.icono);
  final String nombre;
  final IconData icono;

  /// Partes que ocupan un lugar fijo en la PC (una de cada una)
  static const partesPc = [cpu, placa, ram, disco, video, gabinete, fuente, monitor, teclado, parlantes, sistema];

  /// Lo que se puede guardar en la lista de componentes
  static const componentes = [...partesPc, extra];
}

/// Categorías de la tienda, en el orden en que se muestran
const categoriasTienda = {
  'laptops': ('Laptops', Icons.laptop_mac_outlined),
  'tablets': ('Tablets', Icons.tablet_android_outlined),
  'desktops': ('PC de escritorio', Icons.dns_outlined),
  'all-in-one': ('All in One', Icons.desktop_mac_outlined),
  'printers': ('Impresoras', Icons.print_outlined),
  'projectors': ('Proyectores', Icons.videocam_outlined),
  'accessories': ('Accesorios', Icons.headphones_outlined),
};

enum TipoCotizacion {
  escritorio('PC de escritorio'),
  laptop('Laptops y más');

  const TipoCotizacion(this.nombre);
  final String nombre;
}

enum EstadoCotizacion {
  borrador('Borrador'),
  enviada('Enviada'),
  aceptada('Aceptada'),
  rechazada('Rechazada');

  const EstadoCotizacion(this.nombre);
  final String nombre;
}

const zocalos = ['AM4', 'AM5', 'LGA1151', 'LGA1200', 'LGA1700', 'LGA1851'];
const tiposRam = ['DDR4', 'DDR5'];
