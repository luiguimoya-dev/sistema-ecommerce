import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:novatech_cotizador/views/widgets/envio_pasos.dart';

void main() {
  testWidgets('el mensaje sale primero y, al volver de WhatsApp, el PDF al mismo número', (t) async {
    final llamadas = <MethodCall>[];
    t.binding.defaultBinaryMessenger.setMockMethodCallHandler(const MethodChannel('novatech/envio'), (c) async {
      llamadas.add(c);
      return true;
    });
    bool? enviado;
    await t.pumpWidget(MaterialApp(home: Builder(builder: (c) => TextButton(child: const Text('ir'), onPressed: () async => enviado = await enviarPorWhatsApp(c,
      titulo: 'Enviar al cliente', numero: '59170000000', mensaje: 'Hola *Ana* & 1+1', archivo: 'COT-1 Ana/Eva', bytes: Uint8List(3))))));
    await t.tap(find.text('ir'));
    await t.pumpAndSettle();
    expect(llamadas.map((c) => c.method), ['mensaje']);
    final url = Uri.parse(llamadas.single.arguments['url']);
    expect((url.path, url.queryParameters['text']), ('/59170000000', 'Hola *Ana* & 1+1'));

    Future<void> salirYVolver() async {
      for (final s in [AppLifecycleState.inactive, AppLifecycleState.hidden, AppLifecycleState.paused, AppLifecycleState.hidden, AppLifecycleState.inactive, AppLifecycleState.resumed]) {
        t.binding.handleAppLifecycleStateChanged(s);
      }
      await t.pumpAndSettle();
    }
    await salirYVolver();
    expect(llamadas.map((c) => c.method), ['mensaje', 'pdf']);
    expect((llamadas.last.arguments['numero'], llamadas.last.arguments['nombre']), ('59170000000', 'COT-1 AnaEva.pdf'));
    // No se repite solo
    await salirYVolver();
    expect(llamadas.length, 2);
    await t.tap(find.text('Listo'));
    await t.pumpAndSettle();
    expect(enviado, isTrue);
  });
}
