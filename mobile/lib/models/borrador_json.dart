import 'borrador.dart';
import 'tipos.dart';

/// La cotización a medio hacer se guarda sola: si se cierra la app, no se pierde.
Map<String, dynamic> borradorAJson(Borrador b) => {
  'id': b.id, 'numero': b.numero, 'creada': b.creada?.toIso8601String(), 'estado': b.estado.name, 'tipo': b.tipo.name,
  'cliente': b.cliente, 'telefono': b.telefono, 'vendedor': b.vendedor, 'tienda': b.tienda, 'notas': b.notas, 'equipoNombre': b.equipoNombre,
  'precioBase': b.precioBase, 'cantidad': b.cantidad, 'descuento': b.descuento, 'validezDias': b.validezDias,
  'garantiaMeses': b.garantiaMeses, 'mostrarPrecios': b.mostrarPrecios, 'incluirProgramas': b.incluirProgramas,
  'items': [
    for (final i in b.items)
      {'tipo': i.tipo.name, 'nombre': i.nombre, 'detalle': i.detalle, 'precio': i.precio, 'cantidad': i.cantidad,
       'origenId': i.origenId, 'incluidoId': i.incluidoId, 'quitado': i.quitado},
  ],
};

Borrador borradorDeJson(Map<String, dynamic> j) => Borrador(tipo: TipoCotizacion.values.byName(j['tipo']))
  ..id = j['id']
  ..numero = j['numero']
  ..creada = j['creada'] == null ? null : DateTime.parse(j['creada'])
  ..estado = EstadoCotizacion.values.byName(j['estado'])
  ..cliente = j['cliente']
  ..telefono = j['telefono']
  ..vendedor = j['vendedor']
  ..tienda = j['tienda'] ?? ''
  ..notas = j['notas']
  ..equipoNombre = j['equipoNombre']
  ..precioBase = j['precioBase']
  ..cantidad = j['cantidad']
  ..descuento = j['descuento']
  ..validezDias = j['validezDias']
  ..garantiaMeses = j['garantiaMeses']
  ..mostrarPrecios = j['mostrarPrecios']
  ..incluirProgramas = j['incluirProgramas']
  ..items.addAll([
    for (final i in j['items'] as List)
      ItemCotizado(
        tipo: TipoParte.values.byName(i['tipo']), nombre: i['nombre'], detalle: i['detalle'], precio: i['precio'],
        cantidad: i['cantidad'], origenId: i['origenId'], incluidoId: i['incluidoId'], quitado: i['quitado'],
      ),
  ]);
