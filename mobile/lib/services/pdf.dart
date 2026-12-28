import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart' show rootBundle;
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../models/base_datos.dart';
import '../models/borrador.dart';
import '../models/programas_info.dart';
import '../models/respaldo.dart';
import '../models/tipos.dart';
import 'formato.dart';
import 'tienda.dart';

const _navy = PdfColor.fromInt(0xFF0B2D5B), _teal = PdfColor.fromInt(0xFF0094B3), _cian = PdfColor.fromInt(0xFF00D1C1);
const _cielo = PdfColor.fromInt(0xFFA7E4F5), _papel = PdfColor.fromInt(0xFFF5FAFF), _suave = PdfColor.fromInt(0xFF48607F);

/// Las letras del PDF no traen emojis: se quitan para que no salgan cuadros vacíos
String _l(String s) => s.replaceAll(RegExp(r'[^\n\u0020-\u00FF\u2013\u2014\u2018-\u201D\u2022\u2026]'), '').trim();

/// Hojas PDF tamaño carta: cotización y catálogo de programas
class ServicioPdf {
  pw.ThemeData? _tema;
  late pw.Font _barlow, _barlow6, _inter7;
  late pw.MemoryImage _logo;

  Future<void> _preparar() async {
    if (_tema != null) return;
    Future<pw.Font> f(String n) async => pw.Font.ttf(await rootBundle.load('assets/fonts/$n.ttf'));
    _barlow = await f('Barlow-800');
    _barlow6 = await f('Barlow-600');
    _inter7 = await f('Inter-700');
    _logo = pw.MemoryImage((await rootBundle.load('assets/img/logo.png')).buffer.asUint8List());
    _tema = pw.ThemeData.withFont(base: await f('Inter-400'), bold: await f('Inter-600'));
  }

  pw.TextStyle _t(double s, {PdfColor color = _navy, bool medio = false}) => pw.TextStyle(font: medio ? _barlow6 : _barlow, fontSize: s, color: color);

  /// Las fotos de la tienda son WebP, que el PDF no admite: se pasan a PNG
  static Future<Uint8List?> aPng(Uint8List? b, {int? ancho = 420}) async {
    if (b == null) return null;
    try {
      final c = await ui.instantiateImageCodec(b, targetWidth: ancho);
      final img = (await c.getNextFrame()).image;
      return (await img.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List();
    } catch (_) {
      return null;
    }
  }

  final _dibujos = <String, pw.MemoryImage>{};
  Future<void> _cargar(Iterable<String> archivos) async {
    for (final a in archivos) {
      if (_dibujos.containsKey(a)) continue;
      final png = await aPng((await rootBundle.load(a)).buffer.asUint8List(), ancho: null);
      if (png != null) _dibujos[a] = pw.MemoryImage(png);
    }
  }

  pw.Widget _cabecera(DatosTienda t, String arriba, String abajo) => pw.Padding(
    padding: const pw.EdgeInsets.only(bottom: 14),
    child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.center, children: [
      pw.Image(_logo, height: 62),
      pw.SizedBox(width: 14),
      pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
        pw.Text(_l(t.nombre), style: _t(26)),
        pw.Text(_l(t.lema), style: const pw.TextStyle(fontSize: 9, color: _suave)),
      ])),
      pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.end, children: [
        pw.Text(arriba, style: _t(19, color: _teal)),
        pw.Text(abajo, style: const pw.TextStyle(fontSize: 9.5, color: _suave)),
      ]),
    ]),
  );

  pw.Widget _pie(pw.Context c, DatosTienda t) => pw.Container(
    margin: const pw.EdgeInsets.only(top: 12),
    padding: const pw.EdgeInsets.symmetric(horizontal: 16, vertical: 11),
    decoration: const pw.BoxDecoration(color: _navy, borderRadius: pw.BorderRadius.all(pw.Radius.circular(10))),
    child: pw.Row(children: [
      pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
        pw.Text(_l('${t.direccion}, ${t.ciudad}'), style: const pw.TextStyle(fontSize: 8.5, color: PdfColors.white)),
        pw.SizedBox(height: 2),
        pw.Text(_l(t.horario), style: const pw.TextStyle(fontSize: 8.5, color: _cielo)),
      ])),
      pw.SizedBox(width: 16),
      pw.UrlLink(destination: 'https://wa.me/${t.whatsapp}', child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.end, children: [
        pw.Text('WhatsApp ${t.telefonoLocal}', style: _t(15, color: _cian)),
        if (c.pagesCount > 1) pw.Text('Hoja ${c.pageNumber} de ${c.pagesCount}', style: const pw.TextStyle(fontSize: 8.5, color: _cielo)),
      ])),
    ]),
  );

  static const _hoja = PdfPageFormat(8.5 * PdfPageFormat.inch, 11 * PdfPageFormat.inch, marginAll: 34);

  Future<Uint8List> cotizacion(Borrador b, DatosTienda t, {required Uint8List? dibujo, Map<String, Uint8List> fotos = const {}, List<Programa> programas = const []}) async {
    await _preparar();
    await _cargar(['assets/partes/windows.webp', 'assets/programas/office.webp', for (final i in b.regalos) dibujoRegalo(i)]);
    if (b.incluirProgramas) await _cargar(programas.map((p) => infoPrograma(p.nombre)?.$1).nonNulls);
    final doc = pw.Document(theme: _tema, title: 'Cotización ${b.codigo}', author: t.nombre);
    final creada = b.creada ?? DateTime.now();
    doc.addPage(pw.MultiPage(
      pageFormat: _hoja,
      header: (_) => _cabecera(t, 'COTIZACIÓN ${b.codigo}', 'Fecha: ${fecha(creada)}'),
      footer: (c) => _pie(c, t),
      build: (_) => [
        if ('${b.cliente}${b.vendedor}${b.tienda}'.isNotEmpty) pw.Padding(
          padding: const pw.EdgeInsets.only(bottom: 12),
          child: pw.Row(children: [
            if (b.cliente.isNotEmpty) pw.Expanded(child: _dato('Cliente', [b.cliente, b.telefono].where((x) => x.isNotEmpty).join('  ·  '))),
            if (b.vendedor.isNotEmpty) pw.Expanded(child: _dato('Cotizado por', b.vendedor)),
            if (b.tienda.isNotEmpty) pw.Expanded(child: _dato('Tienda', b.tienda)),
          ]),
        ),
        ...b.esPc ? _pc(b, dibujo) : _laptops(b, fotos),
        if (b.regalos.isNotEmpty) _regalos(b),
        if (b.notas.trim().isNotEmpty) pw.Padding(padding: const pw.EdgeInsets.only(top: 10), child: _dato('Notas', b.notas)),
        pw.SizedBox(height: 12),
        _totales(b),
      ],
    ));
    _paginaRespaldo(doc, t, b);
    if (b.incluirProgramas && programas.isNotEmpty) _paginasProgramas(doc, t, programas, 'Información sobre los programas instalados en tu computadora');
    return doc.save();
  }

  pw.Widget _dato(String k, String v) => pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
    pw.Text(k, style: const pw.TextStyle(fontSize: 9, color: _suave)),
    pw.Text(_l(v), style: pw.TextStyle(font: _inter7, fontSize: 11.5, color: _navy)),
  ]);

  List<pw.Widget> _pc(Borrador b, Uint8List? dibujo) {
    final nombre = b.equipoNombre.isNotEmpty ? b.equipoNombre : b.parte(TipoParte.cpu)?.nombre ?? 'A tu medida';
    return [
      pw.ClipRRect(horizontalRadius: 14, verticalRadius: 14, child: pw.Container(
        color: _navy,
        child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.center, children: [
          pw.Expanded(child: pw.Padding(padding: const pw.EdgeInsets.fromLTRB(22, 14, 0, 14), child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
            pw.Text('PC de escritorio', style: _t(15, color: _cian, medio: true)),
            pw.SizedBox(height: 3),
            pw.Text(_l(nombre), style: _t(30, color: PdfColors.white)),
            pw.SizedBox(height: 9),
            pw.Container(
              padding: const pw.EdgeInsets.symmetric(horizontal: 11, vertical: 5),
              decoration: const pw.BoxDecoration(color: _cian, borderRadius: pw.BorderRadius.all(pw.Radius.circular(10))),
              child: pw.Text(garantia(b.garantiaMeses), style: pw.TextStyle(font: _inter7, fontSize: 10.5, color: _navy)),
            ),
            if (dibujo != null) pw.Padding(padding: const pw.EdgeInsets.only(top: 10), child: pw.Text('Imágenes de referencia', style: const pw.TextStyle(fontSize: 7.5, color: _cielo))),
          ]))),
          if (dibujo != null) pw.Image(pw.MemoryImage(dibujo), width: 292),
        ]),
      )),
      pw.SizedBox(height: 10),
      for (final (n, i) in b.items.where((i) => !i.esRegalo).indexed) _fila(b, i, n.isEven),
    ];
  }

  pw.Widget _fila(Borrador b, ItemCotizado i, bool sombra) => pw.Container(
    padding: const pw.EdgeInsets.symmetric(horizontal: 14, vertical: 4.6),
    decoration: pw.BoxDecoration(color: sombra ? _papel : PdfColors.white, borderRadius: const pw.BorderRadius.all(pw.Radius.circular(7))),
    child: pw.Row(children: [
      pw.SizedBox(width: 128, child: pw.Text(i.tipo.nombre, style: const pw.TextStyle(fontSize: 10.5, color: _suave))),
      pw.Expanded(child: pw.RichText(text: pw.TextSpan(children: [
        pw.TextSpan(text: _l('${i.cantidad > 1 ? '${i.cantidad} x ' : ''}${i.quitado ? 'No incluye' : i.nombre}'), style: pw.TextStyle(font: _inter7, fontSize: 11.5, color: _navy)),
        if (i.detalle.isNotEmpty) pw.TextSpan(text: _l('  ${i.detalle}').padLeft(i.detalle.length + 2), style: const pw.TextStyle(fontSize: 10, color: _suave)),
      ]))),
      if (b.mostrarPrecios) pw.Text(
        i.incluido ? 'Incluido' : i.incluidoId != null ? cambio(i.subtotal) : bs(i.subtotal),
        style: pw.TextStyle(font: _inter7, fontSize: 11, color: i.incluido ? _suave : _navy)),
    ]),
  );

  List<pw.Widget> _laptops(Borrador b, Map<String, Uint8List> fotos) => [
    for (final i in b.items.where((i) => i.tipo == TipoParte.laptop)) pw.Container(
      margin: const pw.EdgeInsets.only(bottom: 10),
      padding: const pw.EdgeInsets.all(14),
      decoration: const pw.BoxDecoration(color: _papel, borderRadius: pw.BorderRadius.all(pw.Radius.circular(12))),
      child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.center, children: [
        if (fotos[i.origenId] != null) pw.Container(width: 120, height: 92, margin: const pw.EdgeInsets.only(right: 14), child: pw.Image(pw.MemoryImage(fotos[i.origenId]!), fit: pw.BoxFit.contain)),
        pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          pw.Text(_l(i.nombre), style: _t(21)),
          pw.SizedBox(height: 4),
          pw.Text(_l(i.detalle), style: const pw.TextStyle(fontSize: 10, color: _suave, lineSpacing: 2.5)),
        ])),
        pw.SizedBox(width: 12),
        pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.end, children: [
          pw.Text(bs(i.subtotal), style: _t(19)),
          if (i.cantidad > 1) pw.Text('${i.cantidad} x ${bs(i.precio)}', style: const pw.TextStyle(fontSize: 9.5, color: _suave)),
        ]),
      ]),
    ),
    for (final i in b.items.where((i) => i.tipo != TipoParte.laptop && !i.esRegalo)) pw.Padding(
      padding: const pw.EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      child: pw.Row(children: [
        pw.Expanded(child: pw.Text(_l('${i.cantidad > 1 ? '${i.cantidad} x ' : ''}${i.nombre}'), style: pw.TextStyle(font: _inter7, fontSize: 11.5, color: _navy))),
        pw.Text(bs(i.subtotal), style: pw.TextStyle(font: _inter7, fontSize: 11.5, color: _navy)),
      ]),
    ),
  ];

  pw.Widget _totales(Borrador b) {
    pw.Widget linea(String k, String v) => pw.Padding(padding: const pw.EdgeInsets.only(bottom: 3), child: pw.Row(mainAxisSize: pw.MainAxisSize.min, children: [
      pw.Text('$k   ', style: const pw.TextStyle(fontSize: 10, color: _cielo)),
      pw.Text(v, style: pw.TextStyle(font: _inter7, fontSize: 11, color: PdfColors.white)),
    ]));
    return pw.Container(
      padding: const pw.EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      decoration: const pw.BoxDecoration(color: _navy, borderRadius: pw.BorderRadius.all(pw.Radius.circular(14))),
      child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.center, children: [
        pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          if (!b.esPc) linea('Garantía', b.garantiaMeses == 0 ? 'No incluye' : plazo(b.garantiaMeses)),
          linea('Precio válido hasta', fecha(b.vence)),
          pw.Text('Precios en bolivianos', style: const pw.TextStyle(fontSize: 9, color: _cielo)),
        ])),
        pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.end, children: [
          if (b.esPc && b.cantidad > 1) linea('${b.cantidad} equipos x', bs(b.precioUnidad)),
          if (b.descuento > 0) ...[linea('Subtotal', bs(b.subtotal)), linea('Descuento', '- ${bs(b.descuento)}')],
          pw.Text(bs(b.total), style: _t(38, color: _cian)),
        ]),
      ]),
    );
  }

  Future<Uint8List> catalogoProgramas(List<Programa> programas, DatosTienda t) async {
    await _preparar();
    await _cargar(programas.map((p) => infoPrograma(p.nombre)?.$1).nonNulls);
    final doc = pw.Document(theme: _tema, title: 'Catálogo de programas', author: t.nombre);
    _paginasProgramas(doc, t, programas, 'Instalados en tu computadora');
    return doc.save();
  }

  pw.Widget _regalos(Borrador b) => pw.Container(
    margin: const pw.EdgeInsets.only(top: 6), padding: const pw.EdgeInsets.symmetric(horizontal: 16, vertical: 10),
    decoration: const pw.BoxDecoration(color: _cielo, borderRadius: pw.BorderRadius.all(pw.Radius.circular(12))),
    child: pw.Row(children: [
      pw.Text('De regalo', style: _t(19)),
      pw.SizedBox(width: 18),
      pw.Expanded(child: pw.Wrap(spacing: 14, runSpacing: 6, crossAxisAlignment: pw.WrapCrossAlignment.center, children: [
        for (final i in b.regalos) pw.Row(mainAxisSize: pw.MainAxisSize.min, children: [
          if (_dibujos[dibujoRegalo(i)] != null) pw.Image(_dibujos[dibujoRegalo(i)]!, width: 30, height: 30),
          pw.SizedBox(width: 6),
          pw.Text(_l(i.nombre), style: pw.TextStyle(font: _inter7, fontSize: 11, color: _navy)),
        ]),
      ])),
    ]),
  );

  /// Garantías, licencias y servicio técnico, en una hoja
  void _paginaRespaldo(pw.Document doc, DatosTienda t, Borrador b) {
    pw.Widget seccion(String s) => pw.Padding(padding: const pw.EdgeInsets.only(top: 2, bottom: 6), child: pw.Text(s, style: _t(20)));
    pw.Widget punto(PuntoRespaldo p, {String? dibujo, bool oscuro = false}) => pw.Container(
      padding: const pw.EdgeInsets.all(16),
      decoration: pw.BoxDecoration(color: oscuro ? _navy : _papel, borderRadius: const pw.BorderRadius.all(pw.Radius.circular(14))),
      child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
        if (dibujo != null && _dibujos[dibujo] != null) ...[pw.Container(width: 46, height: 46, child: pw.Image(_dibujos[dibujo]!, fit: pw.BoxFit.contain)), pw.SizedBox(width: 14)],
        pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          pw.Text(p.plazo, style: _t(oscuro ? 30 : 24, color: oscuro ? _cian : _teal)),
          pw.Text(p.titulo, style: pw.TextStyle(font: _inter7, fontSize: 12, color: oscuro ? PdfColors.white : _navy)),
          pw.SizedBox(height: 5),
          pw.Text(p.texto, style: pw.TextStyle(fontSize: 10, color: oscuro ? _cielo : _suave, lineSpacing: 2.5)),
        ])),
      ]),
    );
    pw.Widget par(List<pw.Widget> w) => pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
      for (final (n, x) in w.indexed) ...[if (n > 0) pw.SizedBox(width: 12), pw.Expanded(child: x)],
    ]);
    final garantias = garantiasDe(b);
    doc.addPage(pw.MultiPage(
      pageFormat: _hoja,
      header: (_) => _cabecera(t, 'GARANTÍA Y RESPALDO', 'Cotización ${b.codigo}'),
      footer: (c) => _pie(c, t),
      build: (_) => [
        if (garantias.isNotEmpty) ...[
          seccion('Tu garantía'),
          par([for (final g in garantias) punto(g, oscuro: true)]),
          pw.SizedBox(height: 10),
        ],
        if (conLicencias(b)) ...[
          seccion('Licencias incluidas'),
          par([punto(licencias[0], dibujo: 'assets/partes/windows.webp'), punto(licencias[1], dibujo: 'assets/programas/office.webp')]),
          pw.SizedBox(height: 10),
        ],
        seccion('Servicio técnico propio'),
        pw.Container(
          padding: const pw.EdgeInsets.all(18),
          decoration: const pw.BoxDecoration(color: _cielo, borderRadius: pw.BorderRadius.all(pw.Radius.circular(14))),
          child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
            pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
              pw.Text(Taller.nombre, style: _t(26)),
              pw.Text(Taller.texto, style: const pw.TextStyle(fontSize: 10.5, color: _navy, lineSpacing: 2.5)),
              pw.SizedBox(height: 10),
              par([for (final mitad in [Taller.servicios.take(4), Taller.servicios.skip(4)]) pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                for (final s in mitad) pw.Padding(padding: const pw.EdgeInsets.only(bottom: 6), child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                  pw.Container(width: 5, height: 5, margin: const pw.EdgeInsets.only(top: 4, right: 6), decoration: const pw.BoxDecoration(color: _teal, shape: pw.BoxShape.circle)),
                  pw.Expanded(child: pw.Text(s, style: const pw.TextStyle(fontSize: 9.5, color: _navy))),
                ])),
              ])]),
              pw.SizedBox(height: 6),
              pw.UrlLink(destination: 'https://wa.me/${Taller.whatsapp}', child: pw.Text('WhatsApp ${Taller.telefono}', style: _t(17))),
              pw.Text('${Taller.direccion}\n${Taller.horario}', style: const pw.TextStyle(fontSize: 9, color: _navy, lineSpacing: 2)),
            ])),
            pw.SizedBox(width: 18),
            pw.UrlLink(destination: Taller.web, child: pw.Column(children: [
              pw.Container(
                padding: const pw.EdgeInsets.all(8), decoration: const pw.BoxDecoration(color: PdfColors.white, borderRadius: pw.BorderRadius.all(pw.Radius.circular(10))),
                child: pw.BarcodeWidget(barcode: pw.Barcode.qrCode(), data: Taller.web, width: 104, height: 104, color: _navy)),
              pw.SizedBox(height: 5),
              pw.Text('Escanea y mira\ntodos los servicios', textAlign: pw.TextAlign.center, style: const pw.TextStyle(fontSize: 9, color: _navy)),
            ])),
          ]),
        ),
      ],
    ));
  }

  /// Título en barra, texto y logo en un marco de ocho lados que va cambiando de lado
  void _paginasProgramas(pw.Document doc, DatosTienda t, List<Programa> programas, String bajada) {
    const lado = 74.0;
    pw.Widget marco(Programa p) {
      final logo = _dibujos[infoPrograma(p.nombre)?.$1];
      return pw.SizedBox(width: lado, height: lado, child: pw.Stack(alignment: pw.Alignment.center, children: [
        // El cuadro con las cuatro esquinas tapadas de blanco
        pw.CustomPaint(
          foregroundPainter: (g, s) {
            const c = lado * .28;
            g.setFillColor(PdfColors.white);
            for (final (x, y, dx, dy) in [(0.0, 0.0, c, c), (s.x, 0.0, -c, c), (0.0, s.y, c, -c), (s.x, s.y, -c, -c)]) {
              // Un punto más afuera, para que no asome el borde
              final ox = x - dx.sign, oy = y - dy.sign;
              g..moveTo(ox, oy)..lineTo(x + dx + dx.sign, oy)..lineTo(ox, y + dy + dy.sign)..closePath()..fillPath();
            }
          },
          child: pw.Container(width: lado, height: lado, decoration: const pw.BoxDecoration(gradient: pw.LinearGradient(colors: [_cielo, _teal]))),
        ),
        logo != null ? pw.Container(width: 50, height: 50, child: pw.Image(logo, fit: pw.BoxFit.contain))
          : pw.Text(_l(p.nombre).isEmpty ? '' : _l(p.nombre)[0].toUpperCase(), style: _t(36)),
      ]));
    }
    pw.Widget tarjeta(Programa p, bool logoDerecha) {
      final usos = infoPrograma(p.nombre)?.$2;
      final texto = pw.Expanded(child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
        pw.Container(
          width: double.infinity, padding: const pw.EdgeInsets.symmetric(horizontal: 8, vertical: 3), color: _navy,
          child: pw.Text(_l(p.nombre).toUpperCase(), textAlign: pw.TextAlign.center, maxLines: 1, style: _t(13, color: PdfColors.white)),
        ),
        pw.SizedBox(height: 5),
        pw.Text(_l(p.descripcion), style: const pw.TextStyle(fontSize: 9, color: _navy, lineSpacing: 1.5)),
        if (usos != null) pw.Padding(padding: const pw.EdgeInsets.only(top: 3), child: pw.Text('Ideal para: ${usos.toLowerCase().replaceAll('pdf', 'PDF').replaceAll(' pc', ' PC')}.', style: const pw.TextStyle(fontSize: 8.5, color: _suave, lineSpacing: 1.5))),
      ]));
      return pw.Container(
        height: 90, padding: const pw.EdgeInsets.symmetric(vertical: 7),
        decoration: const pw.BoxDecoration(border: pw.Border(bottom: pw.BorderSide(color: _teal, width: 1.4))),
        child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: logoDerecha
          ? [texto, pw.SizedBox(width: 9), marco(p)] : [marco(p), pw.SizedBox(width: 9), texto]),
      );
    }
    doc.addPage(pw.MultiPage(
      pageTheme: pw.PageTheme(
        pageFormat: _hoja.copyWith(marginTop: 0, marginBottom: 0),
        buildBackground: (_) => pw.FullPage(ignoreMargins: true, child: pw.CustomPaint(painter: (g, s) {
          g
            ..setFillColor(_navy)..drawRect(0, s.y - 104, s.x, 104)..fillPath()
            ..setFillColor(_teal)..moveTo(0, 0)..lineTo(0, 66)..curveTo(s.x * .3, 118, s.x * .55, 62, s.x, 104)..lineTo(s.x, 0)..closePath()..fillPath()
            ..setFillColor(_navy)..moveTo(0, 0)..lineTo(0, 54)..curveTo(s.x * .3, 108, s.x * .6, 48, s.x, 78)..lineTo(s.x, 0)..closePath()..fillPath();
        })),
      ),
      header: (_) => pw.Container(height: 104, margin: const pw.EdgeInsets.only(bottom: 8), child: pw.Row(children: [
        pw.Container(
          width: 84, height: 84, padding: const pw.EdgeInsets.all(9), alignment: pw.Alignment.center,
          decoration: const pw.BoxDecoration(color: PdfColors.white, shape: pw.BoxShape.circle), child: pw.Image(_logo)),
        pw.Expanded(child: pw.Column(mainAxisAlignment: pw.MainAxisAlignment.center, children: [
          pw.Text('CATÁLOGO DE PROGRAMAS', style: _t(33, color: PdfColors.white)),
          pw.Text(bajada, style: const pw.TextStyle(fontSize: 11, color: _cielo)),
        ])),
      ])),
      footer: (c) => pw.Container(height: 104, padding: const pw.EdgeInsets.only(bottom: 14), alignment: pw.Alignment.bottomCenter, child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.end, children: [
        pw.Expanded(child: pw.Text(_l('${t.direccion}, ${t.ciudad}\n${t.horario}'), style: const pw.TextStyle(fontSize: 8, color: PdfColors.white, lineSpacing: 2))),
        pw.SizedBox(width: 14),
        pw.UrlLink(destination: 'https://wa.me/${t.whatsapp}', child: pw.Text('WhatsApp ${t.telefonoLocal}', style: _t(14, color: _cian))),
        if (c.pagesCount > 1) pw.Text('   Hoja ${c.pageNumber} de ${c.pagesCount}', style: const pw.TextStyle(fontSize: 8, color: _cielo)),
      ])),
      build: (_) => [
        for (var n = 0; n < programas.length; n += 2) pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          pw.Expanded(child: tarjeta(programas[n], n % 4 == 2)),
          pw.SizedBox(width: 18),
          pw.Expanded(child: n + 1 < programas.length ? tarjeta(programas[n + 1], n % 4 == 2) : pw.SizedBox()),
        ]),
      ],
    ));
  }
}
