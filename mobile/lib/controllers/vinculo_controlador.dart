import 'dart:async';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/widgets.dart';

import '../models/base_datos.dart';
import '../services/panel.dart';
import '../version.dart';
import 'ajustes_controlador.dart';
import 'cotizador_controlador.dart';

/// Une la app con la página web: el vendedor entra una vez y sus cotizaciones y precios se ponen al día solos.
/// Sin internet todo sigue funcionando; lo pendiente se envía cuando vuelve la conexión.
class VinculoControlador extends ChangeNotifier {
  VinculoControlador(this.db, this.ajustes, this.cotizador, this.servicio);
  final BaseDatos db;
  final AjustesControlador ajustes;
  final CotizadorControlador cotizador;
  final ServicioPanel servicio;

  String? _token, _usuarioId;
  String usuario = '', nombre = '', rol = '';
  DateTime? ultima;
  bool ocupado = false;

  /// Último problema al conectar, para mostrarlo en Ajustes
  String? problema;

  /// Cotizaciones que la página web no aceptó en el último intento
  int rechazadas = 0;
  String? versionNueva, _descarga;

  bool get vinculado => _token != null;

  /// Desde que un vendedor entra, los precios se cambian solo en el panel
  bool get preciosDelPanel => _usuarioId != null;
  bool get veTodas => rol == 'ADMIN' || rol == 'STAFF';
  String? get enlaceDescarga => versionNueva == null || kIsWeb ? null : '${ServicioPanel.base}$_descarga';

  Timer? _reloj, _espera;
  StreamSubscription? _pendientes;
  AppLifecycleListener? _ciclo;

  Future<void> cargar() async {
    final a = await db.leerAjustes();
    _token = a['token']?.isEmpty ?? true ? null : a['token'];
    _usuarioId = a['usuarioId'];
    usuario = a['usuario'] ?? '';
    nombre = a['usuarioNombre'] ?? '';
    rol = a['usuarioRol'] ?? '';
    ultima = DateTime.tryParse(a['ultimaSincronizacion'] ?? '');
    notifyListeners();
  }

  /// Se pone al día al abrir la app, al volver a ella, cada minuto y dos segundos después de cada cambio
  void iniciar() {
    _ciclo = AppLifecycleListener(onResume: _revisar);
    _reloj = Timer.periodic(const Duration(minutes: 1), (_) {
      if (WidgetsBinding.instance.lifecycleState != AppLifecycleState.paused) _revisar();
    });
    _pendientes = db.verPendientes().distinct().listen((huella) {
      if (huella.isEmpty) return;
      _espera?.cancel();
      _espera = Timer(const Duration(seconds: 2), sincronizar);
    });
    _revisar();
  }

  void _revisar() {
    unawaited(sincronizar());
    final u = ajustes.ultimaActualizacion;
    if (u == null || DateTime.now().difference(u).inMinutes >= 30) unawaited(ajustes.actualizarTienda());
  }

  /// Devuelve un mensaje si no se pudo entrar
  Future<String?> entrar(String usuario, String clave) async {
    if (ocupado) return 'Espera un momento y vuelve a intentar.';
    ocupado = true;
    notifyListeners();
    try {
      final r = await servicio.entrar(usuario.trim(), clave);
      final u = r['user'] as Map<String, dynamic>;
      // Si entra otra persona, no debe ver las cotizaciones de la anterior
      if (_usuarioId != null && _usuarioId != u['id']) await db.borrarSincronizadas();
      _token = r['token'];
      _usuarioId = u['id'];
      this.usuario = u['username'];
      await db.guardarAjuste('token', _token!);
      await db.guardarAjuste('usuarioId', _usuarioId!);
      await db.guardarAjuste('usuario', this.usuario);
      await db.guardarAjuste('cursor', '0');
      await db.guardarAjuste('versionCatalogo', '-1');
      await _identidad(u);
      problema = null;
    } on ErrorPanel catch (e) {
      return e.mensaje;
    } finally {
      ocupado = false;
      notifyListeners();
    }
    await sincronizar();
    return null;
  }

  Future<void> _identidad(Map<String, dynamic> u) async {
    nombre = u['name'];
    rol = u['role'];
    await db.guardarAjuste('usuarioNombre', nombre);
    await db.guardarAjuste('usuarioRol', rol);
    if (ajustes.vendedor != nombre) await ajustes.guardar(vendedor: nombre, validezDias: ajustes.validezDias, garantiaPcMeses: ajustes.garantiaPcMeses);
  }

  Future<void> salir() async {
    _token = null;
    await db.guardarAjuste('token', '');
    notifyListeners();
  }

  /// Envía lo pendiente y trae lo nuevo. Devuelve un mensaje si algo falló.
  Future<String?> sincronizar() async {
    final token = _token;
    if (token == null || ocupado) return null;
    ocupado = true;
    notifyListeners();
    try {
      var a = await db.leerAjustes();
      if (a['catalogoEnviado'] == null) {
        // Los precios que el administrador ya había puesto en este equipo pasan al panel, una sola vez
        if (rol == 'ADMIN') await servicio.enviarCatalogo(token, await db.catalogoParaPanel());
        await db.guardarAjuste('catalogoEnviado', '1');
        a = await db.leerAjustes();
      }
      var cursor = int.tryParse(a['cursor'] ?? '') ?? 0, version = int.tryParse(a['versionCatalogo'] ?? '') ?? -1;
      final negadas = <String>{};
      while (true) {
        final lote = (await db.pendientes()).where((c) => !negadas.contains(c.id)).take(50).toList();
        final r = await servicio.sincronizar(token, {
          'cursor': cursor, 'catalogVersion': version, 'numbers': (await db.numerosReservados()).length,
          'quotes': [for (final c in lote) cotizacionAJson(c, await db.itemsDe(c.id))],
        });
        // Si mientras tanto se salió de la cuenta, lo recibido ya no corresponde
        if (_token != token) return null;
        negadas.addAll((r['rejected'] as List).cast<String>());
        await db.recibir(r, {for (final c in lote) c.id: c.actualizado});
        cursor = r['cursor'];
        await db.guardarAjuste('cursor', '$cursor');
        final cat = r['catalog'] as Map<String, dynamic>?;
        if (cat != null) {
          await db.reemplazarCatalogo(cat);
          version = cat['version'];
          await db.guardarAjuste('versionCatalogo', '$version');
        }
        await _identidad(r['user']);
        final v = r['release'] as Map<String, dynamic>?;
        versionNueva = v != null && esMasNueva(v['version'], versionApp) ? v['version'] : null;
        _descarga = v?['url'];
        if (r['more'] != true && lote.length < 50) break;
      }
      rechazadas = negadas.length;
      problema = null;
      ultima = DateTime.now();
      await db.guardarAjuste('ultimaSincronizacion', ultima!.toIso8601String());
      await cotizador.trasSincronizar();
      return null;
    } on ErrorPanel catch (e) {
      if (e.sinAcceso && _token == token) {
        await salir();
        return problema = 'Tu sesión se cerró desde el panel. Vuelve a entrar con tu usuario.';
      }
      return problema = e.mensaje;
    } catch (e) {
      debugPrint('No se pudo sincronizar: $e');
      return problema = 'No se pudo poner al día. Se intentará de nuevo solo.';
    } finally {
      ocupado = false;
      notifyListeners();
    }
  }

  @override
  void dispose() {
    _reloj?.cancel();
    _espera?.cancel();
    _pendientes?.cancel();
    _ciclo?.dispose();
    super.dispose();
  }
}
