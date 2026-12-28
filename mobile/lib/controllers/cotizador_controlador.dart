import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../models/base_datos.dart';
import '../models/borrador.dart';
import '../models/borrador_json.dart';
import '../models/tipos.dart';
import '../services/tienda.dart';
import 'ajustes_controlador.dart';

/// La cotización que se arma en la pantalla principal
class CotizadorControlador extends ChangeNotifier {
  CotizadorControlador(this.db, this.ajustes);
  final BaseDatos db;
  final AjustesControlador ajustes;
  Borrador b = Borrador();
  Timer? _espera;

  /// Hay cambios que todavía no están en «Guardadas»
  bool sinGuardar = false;

  Future<void> recuperar() async {
    final texto = (await db.leerAjustes())['borrador'];
    if (texto == null) return nueva();
    try {
      final j = jsonDecode(texto) as Map<String, dynamic>;
      b = borradorDeJson(j);
      sinGuardar = j['sinGuardar'] == true;
      notifyListeners();
    } catch (_) {
      nueva();
    }
  }

  void _cambio({bool guardado = false}) {
    sinGuardar = !guardado && !b.vacio;
    notifyListeners();
    _espera?.cancel();
    _espera = Timer(const Duration(milliseconds: 400), respaldar);
  }

  Future<void> respaldar() {
    _espera?.cancel();
    return db.guardarAjuste('borrador', jsonEncode({...borradorAJson(b), 'sinGuardar': sinGuardar}));
  }

  int get _garantia => b.esPc ? ajustes.garantiaPcMeses : ajustes.tienda.garantiaMeses;

  void nueva([TipoCotizacion? tipo]) {
    b = Borrador(tipo: tipo ?? b.tipo)..validezDias = ajustes.validezDias;
    b.garantiaMeses = _garantia;
    _cambio();
  }

  void abrir(Borrador otro) {
    b = otro;
    _cambio(guardado: true);
  }

  /// Copia una cotización guardada para hacer otra parecida, con otro cliente
  void duplicar(Borrador otro) {
    b = otro
      ..id = null
      ..numero = null
      ..creada = null
      ..estado = EstadoCotizacion.borrador
      ..vendedor = ''
      ..tienda = ''
      ..cliente = ''
      ..telefono = '';
    _cambio();
  }

  void usarEquipo(Equipo e, List<Componente> partes) {
    b
      ..equipoNombre = e.nombre
      ..precioBase = e.precio
      ..garantiaMeses = e.garantiaMeses
      ..items.removeWhere((i) => i.tipo != TipoParte.extra);
    b.items.insertAll(0, partes.map((c) => ItemCotizado(tipo: c.tipo, nombre: c.nombre, detalle: c.detalle, precio: 0, origenId: c.id, incluidoId: c.id)));
    _cambio();
  }

  /// Pone una parte en su lugar. [precio] es lo que suma al total: el precio de la parte o,
  /// si reemplaza a una del equipo base, la diferencia.
  void ponerParte(Componente c, int precio) {
    final antes = b.parte(c.tipo);
    final incluido = antes?.incluidoId;
    _reemplazar(antes, ItemCotizado(
      tipo: c.tipo, nombre: c.nombre, detalle: c.detalle, origenId: c.id, incluidoId: incluido,
      precio: incluido == c.id ? 0 : precio, cantidad: 1,
    ));
  }

  /// Quita una parte. Si venía en el equipo base queda anotada, con lo que se descuenta.
  void quitarParte(TipoParte tipo, {int descuento = 0}) {
    final antes = b.parte(tipo);
    if (antes == null) return;
    if (antes.incluidoId == null) {
      b.items.remove(antes);
      _cambio();
    } else {
      _reemplazar(antes, ItemCotizado(tipo: tipo, nombre: 'Sin ${tipo.nombre.toLowerCase()}', precio: -descuento, incluidoId: antes.incluidoId, quitado: true));
    }
  }

  void _reemplazar(ItemCotizado? antes, ItemCotizado nuevo) {
    if (antes == null) {
      b.items.add(nuevo);
      b.items.sort((x, y) => x.tipo.index.compareTo(y.tipo.index));
    } else {
      b.items[b.items.indexOf(antes)] = nuevo;
    }
    _cambio();
  }

  void agregarExtra(Componente c, int precio) => _sumar(ItemCotizado(tipo: TipoParte.extra, nombre: c.nombre, detalle: c.detalle, precio: precio, origenId: c.id));
  void agregarLaptop(Laptop l) => _sumar(ItemCotizado(tipo: TipoParte.laptop, nombre: l.nombreCompleto, detalle: l.resumen, precio: l.precio, origenId: l.id));

  /// Pone o quita un regalo. Es un extra sin costo, así también lo recibe el panel.
  void alternarRegalo(String id, String nombre) {
    final origen = '${ItemCotizado.marcaRegalo}$id';
    final n = b.items.indexWhere((i) => i.origenId == origen);
    if (n >= 0) {
      b.items.removeAt(n);
      return _cambio();
    }
    _sumar(ItemCotizado(tipo: TipoParte.extra, nombre: nombre, detalle: 'Regalo', precio: 0, origenId: origen));
  }

  void _sumar(ItemCotizado n) {
    final ya = b.items.indexWhere((i) => i.origenId == n.origenId && i.tipo == n.tipo && i.precio == n.precio);
    if (ya >= 0) {
      b.items[ya] = b.items[ya].con(cantidad: b.items[ya].cantidad + 1);
    } else {
      b.items.add(n);
      b.items.sort((x, y) => (x.tipo == TipoParte.extra ? 1 : 0).compareTo(y.tipo == TipoParte.extra ? 1 : 0));
    }
    _cambio();
  }

  void cambiarCantidad(ItemCotizado i, int cantidad) {
    final n = b.items.indexOf(i);
    if (n < 0) return;
    cantidad < 1 ? b.items.removeAt(n) : b.items[n] = i.con(cantidad: cantidad);
    _cambio();
  }

  void cambiarPrecio(ItemCotizado i, int precio) {
    final n = b.items.indexOf(i);
    if (n < 0) return;
    b.items[n] = i.con(precio: precio);
    _cambio();
  }

  /// Para los datos sueltos: cliente, descuento, notas…
  void editar(void Function(Borrador) f) {
    f(b);
    _cambio();
  }

  Future<void> guardar({EstadoCotizacion? estado}) async {
    if (estado != null) b.estado = estado;
    if (b.vendedor.isEmpty) b.vendedor = ajustes.vendedor;
    if (b.tienda.isEmpty) b.tienda = ajustes.sucursal;
    await db.guardarCotizacion(b);
    _cambio(guardado: true);
    await respaldar();
  }

  /// Si se cambia el estado o se borra desde «Guardadas» la misma cotización que está abierta
  void sincronizar(String id, {EstadoCotizacion? estado, bool borrada = false}) {
    if (b.id != id) return;
    if (borrada) return nueva();
    if (estado != null) b.estado = estado;
    _cambio(guardado: !sinGuardar);
  }

  /// Tras recibir cambios de la página web, la cotización abierta se pone al día sin perder lo que se está editando
  Future<void> trasSincronizar() async {
    final id = b.id;
    if (id == null) return;
    final fila = await db.cotizacion(id);
    if (b.id != id) return;
    if (fila == null || fila.borrada) {
      if (!sinGuardar) return nueva();
      // La borraron en el panel mientras se editaba: al guardar será una nueva
      b
        ..id = null
        ..numero = null
        ..creada = null;
    } else if (sinGuardar) {
      if (b.numero == fila.numero) return;
      b.numero = fila.numero;
    } else {
      final nueva = await db.abrirCotizacion(fila);
      if (b.id != id || sinGuardar) return;
      b = nueva;
    }
    _cambio(guardado: !sinGuardar);
  }

  @override
  void dispose() {
    _espera?.cancel();
    super.dispose();
  }
}
