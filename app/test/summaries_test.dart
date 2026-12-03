import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neuroconnect/app/app.dart';
import 'package:neuroconnect/features/ai/summaries_page.dart';

import 'widget_test.dart' show FixtureAdapter, MemoryStore, setup;

class SummaryFixture extends FixtureAdapter {
  bool populated = false, denied = false;
  bool generationAvailable = false, generationFails = false;
  bool rejectedContent = false;
  @override
  Future<ResponseBody> fetch(
    RequestOptions o,
    Stream<Uint8List>? stream,
    Future<void>? cancel,
  ) async {
    if (!o.path.contains('/summaries')) return super.fetch(o, stream, cancel);
    requests.add(o);
    final row = {
      'id': 'fixture',
      'status': rejectedContent ? 'FAILED' : 'COMPLETED',
      'periodStart': '2026-10-01T00:00:00Z',
      'periodEnd': '2026-10-29T00:00:00Z',
      'content': rejectedContent ? null : 'SYNTHETIC TEST FIXTURE',
    };
    if (o.path.endsWith('/availability')) {
      return ResponseBody.fromString(
        jsonEncode({'available': generationAvailable}),
        200,
        headers: {
          Headers.contentTypeHeader: ['application/json'],
        },
      );
    }
    if (o.method == 'POST' && !generationFails) populated = true;
    return ResponseBody.fromString(
      jsonEncode(
        denied
            ? {'message': 'Información compartida no disponible'}
            : o.method == 'POST' && generationFails
            ? {'message': 'No se pudo generar'}
            : o.method == 'POST' || o.path.endsWith('/fixture')
            ? row
            : populated
            ? [row]
            : [],
      ),
      denied
          ? 404
          : o.method == 'POST'
          ? (generationFails ? 503 : 201)
          : 200,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }
}

void main() {
  testWidgets(
    'unavailable AI is honest, empty and never sends generation requests',
    (tester) async {
      final adapter = SummaryFixture();
      final c = setup(MemoryStore()..token = 'test-token', adapter);
      await tester.pumpWidget(
        UncontrolledProviderScope(container: c, child: const NeuroConnectApp()),
      );
      await tester.pumpAndSettle();
      c.read(routerProvider).go('/summaries');
      await tester.pumpAndSettle();
      expect(find.text(summaryUnavailable), findsOneWidget);
      expect(
        find.text('Todavía no hay resúmenes para consultar.'),
        findsOneWidget,
      );
      expect(
        adapter.requests
            .where((o) => o.path.contains('/summaries'))
            .every((o) => o.method == 'GET'),
        isTrue,
      );
    },
  );
  testWidgets('owner confirms synthetic data, retries and sees saved summary', (
    tester,
  ) async {
    final adapter = SummaryFixture()
      ..generationAvailable = true
      ..generationFails = true;
    final c = setup(MemoryStore()..token = 'test-token', adapter);
    await tester.pumpWidget(
      UncontrolledProviderScope(container: c, child: const NeuroConnectApp()),
    );
    await tester.pumpAndSettle();
    c.read(routerProvider).go('/summaries');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Generar resumen'));
    await tester.tap(find.text('Generar resumen'));
    await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsOneWidget);
    await tester.tap(find.text('Cancelar'));
    await tester.pumpAndSettle();
    expect(
      adapter.requests.where((request) => request.method == 'POST'),
      isEmpty,
    );
    await tester.tap(find.text('Generar resumen'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirmar y generar'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Puedes volver a intentarlo'), findsOneWidget);
    adapter.generationFails = false;
    await tester.tap(find.text('Generar resumen'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirmar y generar'));
    await tester.pumpAndSettle();
    expect(find.text('SYNTHETIC TEST FIXTURE'), findsOneWidget);
    final generation = adapter.requests.where(
      (request) => request.method == 'POST',
    );
    expect(generation, hasLength(2));
    expect(generation.last.data, contains('syntheticDataConfirmed'));
  });
  testWidgets('shows a rejected attempt without disabling generation', (
    tester,
  ) async {
    final adapter = SummaryFixture()
      ..generationAvailable = true
      ..rejectedContent = true;
    final c = setup(MemoryStore()..token = 'test-token', adapter);
    await tester.pumpWidget(
      UncontrolledProviderScope(container: c, child: const NeuroConnectApp()),
    );
    await tester.pumpAndSettle();
    c.read(routerProvider).go('/summaries');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Generar resumen'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirmar y generar'));
    await tester.pumpAndSettle();
    expect(
      find.text('Este intento no produjo un resumen utilizable.'),
      findsOneWidget,
    );
    await tester.tap(find.text('Volver a resúmenes'));
    await tester.pumpAndSettle();
    expect(find.text('Generar resumen'), findsOneWidget);
  });
  testWidgets(
    'delegated detail is reauthorized after refresh and removes stale content',
    (tester) async {
      final adapter = SummaryFixture()..populated = true;
      final c = setup(MemoryStore()..token = 'test-token', adapter);
      await tester.pumpWidget(
        UncontrolledProviderScope(container: c, child: const NeuroConnectApp()),
      );
      await tester.pumpAndSettle();
      expect(find.text('Generar resumen'), findsNothing);
      c.read(routerProvider).go('/support/owners/owner-a/summaries');
      await tester.pumpAndSettle();
      await tester.tap(find.byType(ListTile));
      await tester.pumpAndSettle();
      expect(find.text('SYNTHETIC TEST FIXTURE'), findsOneWidget);
      expect(find.text(summaryDisclaimer), findsOneWidget);
      adapter.denied = true;
      await tester.tap(find.byTooltip('Actualizar resumen'));
      await tester.pumpAndSettle();
      expect(find.text('SYNTHETIC TEST FIXTURE'), findsNothing);
      expect(find.text('Reintentar'), findsOneWidget);
      adapter.denied = false;
      await tester.tap(find.text('Reintentar'));
      await tester.pumpAndSettle();
      expect(find.text('SYNTHETIC TEST FIXTURE'), findsOneWidget);
      c.read(routerProvider).go('/support/owners/owner-a/summaries');
      await tester.pumpAndSettle();
      expect(find.byType(ListTile), findsOneWidget);
    },
  );
}
