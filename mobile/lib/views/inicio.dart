import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../controllers/cotizador_controlador.dart';
import 'ajustes_vista.dart';
import 'cotizar_vista.dart';
import 'guardadas_vista.dart';
import 'precios_vista.dart';
import 'widgets/ancho.dart';
import 'widgets/marca.dart';

/// Marco de la app: cuatro secciones, abajo en el celular y a la izquierda en la tablet
class Inicio extends StatefulWidget {
  const Inicio({super.key});
  @override
  State<Inicio> createState() => _InicioState();
}

class _InicioState extends State<Inicio> with WidgetsBindingObserver {
  int _seccion = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  // Al salir de la app se guarda lo que se estaba armando
  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.paused) context.read<CotizadorControlador>().respaldar();
  }

  static const _secciones = [
    (Icons.request_quote_outlined, Icons.request_quote, 'Cotizar'),
    (Icons.folder_outlined, Icons.folder, 'Guardadas'),
    (Icons.sell_outlined, Icons.sell, 'Precios'),
    (Icons.settings_outlined, Icons.settings, 'Ajustes'),
  ];

  void _ir(int i) => setState(() => _seccion = i);

  Widget _lateral() => Material(color: Marca.navy, child: MediaQuery.withClampedTextScaling(maxScaleFactor: 1.2, child: NavigationRail(
    backgroundColor: Marca.navy, indicatorColor: Marca.cian, minWidth: 96, groupAlignment: -.9, labelType: NavigationRailLabelType.all,
    selectedIconTheme: const IconThemeData(color: Marca.navy), unselectedIconTheme: const IconThemeData(color: Colors.white),
    selectedLabelTextStyle: const TextStyle(fontFamily: 'Inter', fontSize: 13, fontWeight: FontWeight.w700, color: Colors.white),
    unselectedLabelTextStyle: const TextStyle(fontFamily: 'Inter', fontSize: 13, color: Marca.cielo),
    selectedIndex: _seccion, onDestinationSelected: _ir,
    destinations: [for (final (i, s, t) in _secciones) NavigationRailDestination(
      icon: Icon(i), selectedIcon: Icon(s), label: Text(t), padding: const EdgeInsets.symmetric(vertical: 6))],
  )));

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: _seccion == 0,
    onPopInvokedWithResult: (salio, _) => salio ? null : setState(() => _seccion = 0),
    child: Scaffold(
      body: Row(children: [
        if (pantallaAncha(context)) _lateral(),
        // La llave conserva lo escrito al girar la tablet
        Expanded(key: const ValueKey('secciones'), child: SafeArea(top: false, left: false, right: false, child: IndexedStack(index: _seccion, children: [
        const CotizarVista(),
        GuardadasVista(alAbrir: () => setState(() => _seccion = 0)),
        const PreciosVista(),
        const AjustesVista(),
        ]))),
      ]),
      bottomNavigationBar: pantallaAncha(context) ? null : MediaQuery.withClampedTextScaling(maxScaleFactor: 1.1, child: NavigationBar(
        selectedIndex: _seccion,
        onDestinationSelected: _ir,
        destinations: [for (final (i, s, t) in _secciones) NavigationDestination(icon: Icon(i), selectedIcon: Icon(s), label: t)],
      )),
    ),
  );
}
