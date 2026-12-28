import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/ajustes_controlador.dart';
import '../controllers/catalogo_controlador.dart';
import '../models/base_datos.dart';
import '../models/datos_iniciales.dart';
import '../models/tipos.dart';
import '../services/formato.dart';
import 'widgets/ancho.dart';
import 'widgets/marca.dart';

Future<T?> _pagina<T>(BuildContext c, Widget w) => Navigator.push<T>(c, MaterialPageRoute(fullscreenDialog: true, builder: (_) => w));

/// Crea o edita un componente y lo devuelve. Con [soloEsta] no se guarda en la lista de precios.
Future<Componente?> editarComponente(BuildContext c, {required TipoParte tipo, Componente? actual, bool soloEsta = false}) => _pagina(c, _EditorComponente(tipo, actual, soloEsta));
Future<void> editarEquipo(BuildContext c, [Equipo? actual]) => _pagina(c, _EditorEquipo(actual));
Future<void> editarPrograma(BuildContext c, [Programa? actual]) => _pagina(c, _EditorPrograma(actual));

String? _obligatorio(String? t) => (t ?? '').trim().isEmpty ? 'Escribe el nombre' : null;

/// Marco común de los formularios
class _Formulario extends StatelessWidget {
  const _Formulario({required this.titulo, required this.llave, required this.campos, required this.alGuardar, this.alBorrar});
  final String titulo;
  final GlobalKey<FormState> llave;
  final List<Widget> campos;
  final VoidCallback alGuardar;
  final VoidCallback? alBorrar;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(titulo), actions: [
      if (alBorrar != null) IconButton(tooltip: 'Eliminar', onPressed: alBorrar, icon: const Icon(Icons.delete_outline)),
    ]),
    body: Centrado(child: Form(key: llave, child: ListView(padding: const EdgeInsets.all(16), children: [
      for (final c in campos) Padding(padding: const EdgeInsets.only(bottom: 14), child: c),
    ]))),
    bottomNavigationBar: SafeArea(child: Centrado(child: Padding(
      padding: EdgeInsets.fromLTRB(16, 8, 16, 12 + MediaQuery.viewInsetsOf(context).bottom),
      child: FilledButton(onPressed: () => llave.currentState!.validate() ? alGuardar() : null, child: const Text('Guardar')),
    ))),
  );
}

class _EditorComponente extends StatefulWidget {
  const _EditorComponente(this.tipo, this.actual, this.soloEsta);
  final bool soloEsta;
  final TipoParte tipo;
  final Componente? actual;
  @override
  State<_EditorComponente> createState() => _EditorComponenteState();
}

class _EditorComponenteState extends State<_EditorComponente> {
  final _llave = GlobalKey<FormState>();
  late final _a = widget.actual;
  late final _nombre = TextEditingController(text: _a?.nombre);
  late final _detalle = TextEditingController(text: _a?.detalle);
  late final _precio = TextEditingController(text: _a?.precio == null ? '' : miles(_a!.precio!));
  late TipoParte _tipo = widget.tipo;
  late String? _zocalo = _a?.zocalo, _ram = _a?.tipoRam;

  Widget _lista(String etiqueta, List<String> op, String? valor, ValueChanged<String?> f) => DropdownButtonFormField<String?>(
    initialValue: valor, onChanged: f,
    decoration: InputDecoration(labelText: etiqueta, helperText: 'Sirve para avisar si dos partes no son compatibles.'),
    items: [const DropdownMenuItem(value: null, child: Text('No sé')), for (final o in op) DropdownMenuItem(value: o, child: Text(o))],
  );

  @override
  Widget build(BuildContext context) {
    final cat = context.read<CatalogoControlador>();
    final conZocalo = _tipo == TipoParte.cpu || _tipo == TipoParte.placa;
    final conRam = _tipo == TipoParte.ram || _tipo == TipoParte.placa;
    return _Formulario(
      titulo: _a == null ? 'Nuevo: ${_tipo.nombre.toLowerCase()}' : 'Editar', llave: _llave,
      campos: [
        if (_a != null) DropdownButtonFormField<TipoParte>(
          initialValue: _tipo, onChanged: (t) => setState(() => _tipo = t!), decoration: const InputDecoration(labelText: 'Tipo'),
          items: [for (final t in TipoParte.componentes) DropdownMenuItem(value: t, child: Text(t.nombre))],
        ),
        TextFormField(controller: _nombre, validator: _obligatorio, textCapitalization: TextCapitalization.sentences, decoration: const InputDecoration(labelText: 'Nombre')),
        TextFormField(controller: _detalle, decoration: const InputDecoration(labelText: 'Detalle (opcional)')),
        CampoMonto(control: _precio, etiqueta: 'Precio', ayuda: 'Si lo dejas vacío, la app te lo pregunta al cotizar.'),
        if (conZocalo) _lista('Zócalo', zocalos, _zocalo, (v) => _zocalo = v),
        if (conRam) _lista('Tipo de memoria', tiposRam, _ram, (v) => _ram = v),
      ],
      alGuardar: () async {
        if (widget.soloEsta) {
          return Navigator.pop(context, Componente(
            id: nuevoId(), tipo: _tipo, nombre: _nombre.text.trim(), detalle: _detalle.text.trim(), precio: CampoMonto.leer(_precio.text),
            zocalo: conZocalo ? _zocalo : null, tipoRam: conRam ? _ram : null, activo: true, actualizado: DateTime.now()));
        }
        final n = await cat.guardarComponente(
          id: _a?.id, tipo: _tipo, nombre: _nombre.text, detalle: _detalle.text, precio: CampoMonto.leer(_precio.text),
          zocalo: conZocalo ? _zocalo : null, tipoRam: conRam ? _ram : null);
        if (context.mounted) Navigator.pop(context, n);
      },
      alBorrar: _a == null ? null : () async {
        final usan = cat.equiposCon(_a.id);
        if (usan.isNotEmpty) return avisar(context, 'Lo usa el equipo ${usan.map((e) => e.nombre).join(', ')}. Cámbialo ahí primero.');
        if (!await confirmar(context, titulo: '¿Eliminar ${_a.nombre}?', texto: 'Las cotizaciones guardadas no cambian.', si: 'Eliminar')) return;
        await cat.quitarComponente(_a.id);
        if (context.mounted) Navigator.pop(context);
      },
    );
  }
}

class _EditorEquipo extends StatefulWidget {
  const _EditorEquipo(this.actual);
  final Equipo? actual;
  @override
  State<_EditorEquipo> createState() => _EditorEquipoState();
}

class _EditorEquipoState extends State<_EditorEquipo> {
  final _llave = GlobalKey<FormState>();
  late final _a = widget.actual;
  late final _cat = context.read<CatalogoControlador>();
  late final _nombre = TextEditingController(text: _a?.nombre);
  late final _precio = TextEditingController(text: _a == null ? '' : miles(_a.precio));
  late int _garantia = _a?.garantiaMeses ?? context.read<AjustesControlador>().garantiaPcMeses;
  late final Map<TipoParte, String> _partes = {if (_a != null) for (final p in _cat.partesDe(_a)) p.tipo: p.id};

  @override
  Widget build(BuildContext context) => _Formulario(
    titulo: _a == null ? 'Nuevo equipo base' : 'Editar equipo', llave: _llave,
    campos: [
      TextFormField(controller: _nombre, validator: _obligatorio, decoration: const InputDecoration(labelText: 'Nombre')),
      CampoMonto(control: _precio, etiqueta: 'Precio de todo el equipo', validar: (n) => (n ?? 0) <= 0 ? 'Escribe el precio' : null),
      CampoGarantia(valor: _garantia, alCambiar: (g) => _garantia = g),
      Text('Partes que incluye', style: titulo(21)),
      for (final t in TipoParte.partesPc) DropdownButtonFormField<String?>(
        initialValue: _partes[t], isExpanded: true, decoration: InputDecoration(labelText: t.nombre, prefixIcon: Icon(t.icono, color: Marca.teal)),
        onChanged: (v) => v == null ? _partes.remove(t) : _partes[t] = v,
        items: [
          const DropdownMenuItem(value: null, child: Text('No incluye')),
          for (final c in _cat.deTipo(t)) DropdownMenuItem(value: c.id, child: Text([c.nombre, c.detalle].where((x) => x.isNotEmpty).join(', '), overflow: TextOverflow.ellipsis)),
        ],
      ),
    ],
    alGuardar: () async {
      await _cat.guardarEquipo(id: _a?.id, nombre: _nombre.text, precio: CampoMonto.leer(_precio.text)!, garantiaMeses: _garantia, partes: _partes.values);
      if (context.mounted) Navigator.pop(context);
    },
    alBorrar: _a == null ? null : () async {
      if (!await confirmar(context, titulo: '¿Eliminar ${_a.nombre}?', texto: 'Las cotizaciones guardadas no cambian.', si: 'Eliminar')) return;
      await _cat.quitarEquipo(_a.id);
      if (context.mounted) Navigator.pop(context);
    },
  );
}

class CampoGarantia extends StatelessWidget {
  const CampoGarantia({super.key, required this.valor, required this.alCambiar, this.etiqueta = 'Garantía'});
  final int valor;
  final String etiqueta;
  final ValueChanged<int> alCambiar;

  @override
  Widget build(BuildContext context) => DropdownButtonFormField<int>(
    initialValue: valor, decoration: InputDecoration(labelText: etiqueta), onChanged: (v) => alCambiar(v!),
    items: [for (final m in {0, 3, 6, 12, 24, 36, valor}.toList()..sort()) DropdownMenuItem(value: m, child: Text(garantia(m)))],
  );
}

class _EditorPrograma extends StatefulWidget {
  const _EditorPrograma(this.actual);
  final Programa? actual;
  @override
  State<_EditorPrograma> createState() => _EditorProgramaState();
}

class _EditorProgramaState extends State<_EditorPrograma> {
  final _llave = GlobalKey<FormState>();
  late final _a = widget.actual;
  late final _nombre = TextEditingController(text: _a?.nombre);
  late final _desc = TextEditingController(text: _a?.descripcion);
  late String _categoria = _a?.categoria ?? categoriasPrograma.first;

  @override
  Widget build(BuildContext context) {
    final cat = context.read<CatalogoControlador>();
    return _Formulario(
      titulo: _a == null ? 'Nuevo programa' : 'Editar programa', llave: _llave,
      campos: [
        TextFormField(controller: _nombre, validator: _obligatorio, decoration: const InputDecoration(labelText: 'Nombre')),
        DropdownButtonFormField<String>(
          initialValue: _categoria, onChanged: (v) => _categoria = v!, decoration: const InputDecoration(labelText: 'Categoría'),
          items: [for (final c in {...categoriasPrograma, _categoria}) DropdownMenuItem(value: c, child: Text(c))],
        ),
        TextFormField(controller: _desc, minLines: 2, maxLines: 4, maxLength: 120, decoration: const InputDecoration(labelText: 'Para qué sirve')),
      ],
      alGuardar: () async {
        await cat.guardarPrograma(id: _a?.id, nombre: _nombre.text, categoria: _categoria, descripcion: _desc.text);
        if (context.mounted) Navigator.pop(context);
      },
      alBorrar: _a == null ? null : () async {
        if (!await confirmar(context, titulo: '¿Eliminar ${_a.nombre}?', texto: 'Dejará de salir en el catálogo de programas.', si: 'Eliminar')) return;
        await cat.borrarPrograma(_a.id);
        if (context.mounted) Navigator.pop(context);
      },
    );
  }
}
