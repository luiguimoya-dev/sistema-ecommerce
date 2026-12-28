import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../controllers/ajustes_controlador.dart';
import '../../controllers/historial_controlador.dart';
import '../../controllers/vinculo_controlador.dart';
import '../../services/formato.dart';
import '../../version.dart';
import 'marca.dart';

/// Ingreso del vendedor y estado de la conexión con la página web
class TarjetaVinculo extends StatefulWidget {
  const TarjetaVinculo({super.key});
  @override
  State<TarjetaVinculo> createState() => _TarjetaVinculoState();
}

class _TarjetaVinculoState extends State<TarjetaVinculo> {
  late final _v = context.read<VinculoControlador>();
  late final _usuario = TextEditingController(text: _v.usuario);
  final _clave = TextEditingController();
  bool _ver = false;
  String? _error;

  @override
  void dispose() {
    _usuario.dispose();
    _clave.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    if (_usuario.text.trim().isEmpty || _clave.text.isEmpty) return setState(() => _error = 'Escribe tu usuario y tu contraseña.');
    FocusScope.of(context).unfocus();
    setState(() => _error = null);
    final e = await _v.entrar(_usuario.text, _clave.text);
    if (!mounted) return;
    if (e != null) return setState(() => _error = e);
    _clave.clear();
    avisar(context, _v.problema ?? 'Listo, ${_v.nombre}. Ya estás conectado.');
  }

  Future<void> _salir() async {
    if (!await confirmar(context, titulo: '¿Salir de tu cuenta?', texto: 'Podrás seguir cotizando, pero lo nuevo no llegará al panel hasta que vuelvas a entrar.', si: 'Salir')) return;
    await _v.salir();
  }

  @override
  Widget build(BuildContext context) {
    final v = context.watch<VinculoControlador>();
    final nota = TextStyle(color: Marca.suave, fontSize: 14.5, height: 1.45);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(v.vinculado ? 'Conectado a la página web' : 'Conéctate a la página web', style: titulo(22)),
      const SizedBox(height: 8),
      ...v.vinculado ? _conectado(v, nota) : _ingreso(v, nota),
      const SizedBox(height: 12),
      if (v.versionNueva != null) Container(
        padding: const EdgeInsets.all(14), margin: const EdgeInsets.only(bottom: 4),
        decoration: BoxDecoration(color: Marca.cielo, borderRadius: BorderRadius.circular(16)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('Hay una versión nueva de la app: ${v.versionNueva}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5)),
          const SizedBox(height: 4),
          const Text('Se descarga y se instala encima. No pierdes nada.', style: TextStyle(height: 1.4)),
          const SizedBox(height: 10),
          FilledButton.icon(
            onPressed: () async {
              final ok = await launchUrl(Uri.parse(v.enlaceDescarga!), mode: LaunchMode.externalApplication).catchError((_) => false);
              if (!ok && context.mounted) avisar(context, 'No se pudo abrir el navegador.');
            },
            icon: const Icon(Icons.download), label: const Text('Descargar')),
        ]),
      ) else Text('Versión $versionApp', style: TextStyle(color: Marca.suave, fontSize: 13)),
    ]);
  }

  List<Widget> _ingreso(VinculoControlador v, TextStyle nota) => [
    Text('Entra con el usuario que te dio el administrador. Tus cotizaciones llegarán al panel y los precios se actualizarán solos.', style: nota),
    const SizedBox(height: 14),
    if (!v.preciosDelPanel) ...[
      TextFormField(
        initialValue: context.read<AjustesControlador>().vendedor, textCapitalization: TextCapitalization.words,
        onChanged: (t) { final aj = context.read<AjustesControlador>(); aj.guardar(vendedor: t, validezDias: aj.validezDias, garantiaPcMeses: aj.garantiaPcMeses); },
        decoration: const InputDecoration(labelText: 'Tu nombre', helperText: 'Sale en las cotizaciones como «Te atiende».', prefixIcon: Icon(Icons.badge_outlined))),
      const SizedBox(height: 14),
    ],
    AutofillGroup(child: Column(children: [
      TextField(controller: _usuario, autocorrect: false, enableSuggestions: false, textInputAction: TextInputAction.next, autofillHints: const [AutofillHints.username],
        decoration: const InputDecoration(labelText: 'Usuario', prefixIcon: Icon(Icons.person_outline))),
      const SizedBox(height: 14),
      TextField(controller: _clave, obscureText: !_ver, autocorrect: false, enableSuggestions: false, onSubmitted: (_) => _entrar(), autofillHints: const [AutofillHints.password],
        decoration: InputDecoration(labelText: 'Contraseña', prefixIcon: const Icon(Icons.lock_outline), suffixIcon: IconButton(
          tooltip: _ver ? 'Ocultar contraseña' : 'Ver contraseña', onPressed: () => setState(() => _ver = !_ver), icon: Icon(_ver ? Icons.visibility_off_outlined : Icons.visibility_outlined)))),
    ])),
    if (_error ?? v.problema case final e?) Padding(padding: const EdgeInsets.only(top: 12), child: Semantics(liveRegion: true, child: _Problema(e))),
    const SizedBox(height: 14),
    FilledButton(onPressed: v.ocupado ? null : _entrar, child: Text(v.ocupado ? 'Conectando…' : 'Entrar')),
  ];

  List<Widget> _conectado(VinculoControlador v, TextStyle nota) => [
    Row(children: [
      const CircleAvatar(backgroundColor: Marca.cian, foregroundColor: Marca.navy, child: Icon(Icons.person)),
      const SizedBox(width: 12),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(v.nombre, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
        Text(v.veTodas ? 'Ves las cotizaciones de todos' : 'Ves tus cotizaciones', style: nota),
      ])),
      TextButton(onPressed: _salir, child: const Text('Salir')),
    ]),
    const SizedBox(height: 10),
    Builder(
      builder: (context) {
        final faltan = context.watch<HistorialControlador>().todas.where((c) => c.pendiente).length;
        final u = v.ultima;
        return Text([
          faltan == 0 ? 'Todas tus cotizaciones están en el panel.' : faltan == 1 ? 'Falta enviar 1 cotización.' : 'Faltan enviar $faltan cotizaciones.',
          if (u != null) 'Última conexión: ${fecha(u)}, ${u.hour}:${u.minute.toString().padLeft(2, '0')}.',
        ].join('\n'), style: nota);
      },
    ),
    if (v.problema != null) Padding(padding: const EdgeInsets.only(top: 12), child: _Problema(v.problema!))
    else if (v.rechazadas > 0) Padding(padding: const EdgeInsets.only(top: 12), child: _Problema('La página web no aceptó ${v.rechazadas == 1 ? 'una cotización' : '${v.rechazadas} cotizaciones'}. Siguen guardadas en este equipo.')),
  ];
}

class _Problema extends StatelessWidget {
  const _Problema(this.texto);
  final String texto;
  @override
  Widget build(BuildContext context) => Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
    const Icon(Icons.info_outline, color: Marca.teal), const SizedBox(width: 10),
    Expanded(child: Text(texto, style: const TextStyle(height: 1.4, fontWeight: FontWeight.w600))),
  ]);
}
