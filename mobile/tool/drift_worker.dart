import 'package:drift/wasm.dart';

/// Base de datos de la versión web, en segundo plano. Se compila a web/drift_worker.js:
/// dart compile js -O4 --no-source-maps -o web/drift_worker.js tool/drift_worker.dart
void main() => WasmDatabase.workerMainForOpen();
