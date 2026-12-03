import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/api_client.dart';
import '../../core/auth/session.dart';
import '../../core/widgets/page_frame.dart';
import 'summary_repository.dart';

const summaryUnavailable = 'Resúmenes generados por IA aún no disponibles';
const summaryDisclaimer =
    'Contenido informativo de seguimiento. No constituye diagnóstico ni sustituye atención profesional. Las métricas oficiales están en Seguimiento.';
String summaryStatus(String status) => switch (status) {
  'COMPLETED' => 'Completado',
  'FAILED' => 'No se pudo generar',
  _ => 'Pendiente',
};

class SummariesPage extends ConsumerStatefulWidget {
  const SummariesPage({super.key, this.ownerId});
  final String? ownerId;
  @override
  ConsumerState<SummariesPage> createState() => _SummariesPageState();
}

class _SummariesPageState extends ConsumerState<SummariesPage> {
  bool _working = false;
  String? _generationError;
  String? get ownerId => widget.ownerId;
  String get path =>
      ownerId == null ? '/summaries' : '/support/owners/$ownerId/summaries';

  Future<void> _generate() async {
    if (_working || ownerId != null) return;
    final session = ref.read(sessionProvider).asData?.value;
    if (session == null) return;
    setState(() {
      _working = true;
      _generationError = null;
    });
    try {
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Generar resumen con IA'),
          content: const Text(
            'Confirma que tus objetivos y seguimientos son ficticios. '
            'Si hay historial suficiente, Groq puede recibir métricas de seguimiento '
            'para redactar el resumen.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('Confirmar y generar'),
            ),
          ],
        ),
      );
      if (!mounted ||
          confirmed != true ||
          ref.read(sessionProvider).asData?.value?.id != session.id) {
        return;
      }
      final record = await ref.read(summaryRepositoryProvider).generate();
      if (mounted &&
          ref.read(sessionProvider).asData?.value?.id == session.id) {
        ref.invalidate(summariesProvider(null));
        context.go('/summaries/${record.id}');
      }
    } catch (error) {
      if (mounted &&
          ref.read(sessionProvider).asData?.value?.id == session.id) {
        ref.invalidate(summariesProvider(null));
        final message =
            error is DioException && error.response?.statusCode == 503
            ? 'No se pudo generar el resumen. Puedes volver a intentarlo en unos momentos.'
            : errorMessage(error);
        setState(() => _generationError = message);
      }
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) => PageFrame(
    title: ownerId == null
        ? 'Mis resúmenes'
        : 'Resúmenes compartidos · Solo lectura',
    actions: [
      IconButton(
        tooltip: 'Actualizar resúmenes',
        onPressed: () {
          ref.invalidate(summariesProvider(ownerId));
          if (ownerId == null) {
            ref.invalidate(summaryGenerationAvailableProvider);
          }
        },
        icon: const Icon(Icons.refresh),
      ),
    ],
    child: ref
        .watch(summariesProvider(ownerId))
        .when(
          skipLoadingOnRefresh: false,
          loading: () => const Center(
            child: CircularProgressIndicator(
              semanticsLabel: 'Cargando resúmenes',
            ),
          ),
          error: (e, _) =>
              ErrorView(e, () => ref.invalidate(summariesProvider(ownerId))),
          data: (items) => ListView(
            padding: const EdgeInsets.all(24),
            children: [
              if (ownerId == null)
                ref
                    .watch(summaryGenerationAvailableProvider)
                    .when(
                      data: (available) => available
                          ? Align(
                              alignment: Alignment.centerLeft,
                              child: FilledButton(
                                onPressed: _working ? null : _generate,
                                child: Text(
                                  _working
                                      ? 'Generando resumen…'
                                      : 'Generar resumen',
                                ),
                              ),
                            )
                          : const Text(summaryUnavailable),
                      loading: () => const LinearProgressIndicator(
                        semanticsLabel:
                            'Comprobando disponibilidad de generación',
                      ),
                      error: (error, _) => ErrorView(
                        error,
                        () =>
                            ref.invalidate(summaryGenerationAvailableProvider),
                      ),
                    ),
              if (_generationError case final message?)
                Semantics(liveRegion: true, child: Text(message)),
              const SizedBox(height: 16),
              if (items.isEmpty)
                const Text('Todavía no hay resúmenes para consultar.'),
              for (final item in items)
                Card(
                  child: ListTile(
                    title: Text(
                      '${dateLabel(item.start)} – ${dateLabel(item.end)}',
                    ),
                    subtitle: Text(summaryStatus(item.status)),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.go('$path/${item.id}'),
                  ),
                ),
              const SizedBox(height: 16),
              const Text(summaryDisclaimer),
            ],
          ),
        ),
  );
}

class SummaryDetailPage extends ConsumerWidget {
  const SummaryDetailPage({super.key, required this.id, this.ownerId});
  final String id;
  final String? ownerId;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final key = (owner: ownerId, id: id);
    return PageFrame(
      title: ownerId == null
          ? 'Detalle del resumen'
          : 'Resumen compartido · Solo lectura',
      actions: [
        IconButton(
          tooltip: 'Actualizar resumen',
          onPressed: () => ref.invalidate(summaryProvider(key)),
          icon: const Icon(Icons.refresh),
        ),
      ],
      child: ref
          .watch(summaryProvider(key))
          .when(
            skipLoadingOnRefresh: false,
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) =>
                ErrorView(e, () => ref.invalidate(summaryProvider(key))),
            data: (item) => ListView(
              padding: const EdgeInsets.all(24),
              children: [
                Text('${dateLabel(item.start)} – ${dateLabel(item.end)}'),
                Text(summaryStatus(item.status)),
                const SizedBox(height: 16),
                if (item.status == 'COMPLETED' && item.content != null) ...[
                  const Text('Reporte de seguimiento'),
                  SelectableText(item.content!),
                ] else if (item.status == 'FAILED')
                  const Text('Este intento no produjo un resumen utilizable.')
                else
                  const Text(
                    'Este resumen todavía no tiene contenido disponible.',
                  ),
                const SizedBox(height: 24),
                const Text(summaryDisclaimer),
                TextButton(
                  onPressed: () => context.go(
                    ownerId == null
                        ? '/summaries'
                        : '/support/owners/$ownerId/summaries',
                  ),
                  child: const Text('Volver a resúmenes'),
                ),
              ],
            ),
          ),
    );
  }
}
