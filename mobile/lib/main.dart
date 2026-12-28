import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'controllers/ajustes_controlador.dart';
import 'controllers/catalogo_controlador.dart';
import 'controllers/cotizador_controlador.dart';
import 'controllers/historial_controlador.dart';
import 'controllers/vinculo_controlador.dart';
import 'models/base_datos.dart';
import 'services/panel.dart';
import 'services/pdf.dart';
import 'services/tienda.dart';
import 'views/inicio.dart';
import 'views/widgets/marca.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final db = BaseDatos();
  final ajustes = AjustesControlador(db, ServicioTienda());
  final cotizador = CotizadorControlador(db, ajustes);
  await ajustes.cargar();
  await cotizador.recuperar();
  final vinculo = VinculoControlador(db, ajustes, cotizador, ServicioPanel());
  await vinculo.cargar();
  runApp(App(db: db, ajustes: ajustes, cotizador: cotizador, vinculo: vinculo));
  // Los productos de la tienda y las cotizaciones se ponen al día solos
  unawaited(ajustes.actualizarTienda());
  vinculo.iniciar();
}

class App extends StatelessWidget {
  const App({super.key, required this.db, required this.ajustes, required this.cotizador, required this.vinculo});
  final BaseDatos db;
  final AjustesControlador ajustes;
  final CotizadorControlador cotizador;
  final VinculoControlador vinculo;

  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      Provider.value(value: db),
      Provider(create: (_) => ServicioPdf()),
      ChangeNotifierProvider.value(value: ajustes),
      ChangeNotifierProvider.value(value: cotizador),
      ChangeNotifierProvider.value(value: vinculo),
      ChangeNotifierProvider(create: (_) => CatalogoControlador(db)),
      ChangeNotifierProvider(create: (_) => HistorialControlador(db)),
    ],
    child: MaterialApp(
      title: 'Cotizador NovaTech',
      debugShowCheckedModeBanner: false,
      theme: Marca.tema(),
      locale: const Locale('es'),
      supportedLocales: const [Locale('es')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: const Inicio(),
    ),
  );
}
