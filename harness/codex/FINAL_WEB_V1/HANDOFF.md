# Handoff de cierre v1.0.0 Web

| Dato | Estado |
|---|---|
| Integración | [PR #8](https://github.com/CarlosAM03/neuro-connect/pull/8), rama `sprint/final-web-v1-2026-12-02` hacia `docs/w02-r1-postgresql18`. Merge pendiente de autorización |
| SHA de aplicación | `436f0dd55e88c0c8de67b6a34dc8093f02f10e49`, preservado como ancestro del HEAD documental. Etiqueta `v1.0.0` pendiente del smoke |
| Pruebas | 113 unitarias, 81 E2E PG18.7 y 35 Flutter. 229 total. Ambos CI aprobados para el SHA de aplicación |
| Modelo | Groq Free, GPT-OSS 20B propuesto. S04 v3 aprobado por el responsable. Benchmark 29/30, 20 474 tokens, p50 429 ms y p95 595 ms. Excepción G2 pendiente |
| Consumo histórico | 62 solicitudes y aproximadamente 34 544 tokens. Cero llamadas adicionales durante la preparación del release |
| Beta pública actual | Render Live `dep-dc7up3e8bjmc73culeq0` y Vercel READY `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo`. El candidato sigue pendiente de publicación |
| Persistencia | Neon PG18.7, proyecto `misty-rain-57876464`, base `neondb` y cuatro migraciones finalizadas |
| Pendientes | G2, G7 y G8. Autorización consolidada, clave introducida por el responsable y pruebas públicas auténticas |

Web estable [NeuroConnect](https://neuroconnect-academic-web.vercel.app). API pública [Health](https://neuroconnect-api-academic.onrender.com/api/v1/health) y [Readiness](https://neuroconnect-api-academic.onrender.com/api/v1/health/ready).

## Acciones humanas pendientes

1. Aprobar en una sola decisión G2 por excepción, modelo Free, alcance abreviado de ADR-005, ratificación de DEC-001, integración, publicación del SHA exacto y hasta tres intentos productivos de Groq. [Solicitud y procedimiento](RELEASE_WEB.md)
2. En la ventana autorizada, verificar saldo efectivo y Zero Data Retention, mantener Groq Free e introducir `AI_API_KEY` en Render de forma directa. Conservar 10 solicitudes y 60 000 tokens para la etapa productiva. Mantener credenciales fuera de archivos de evidencia, chat y GitHub.

El procedimiento contiene orden de ejecución, alternativa exacta para operaciones sin capacidad en el conector y recuperación sin revertir ni eliminar datos de Neon. Las capturas nuevas requieren la validación del candidato publicado. Las 34 capturas históricas preservan su procedencia. Sus originales con información personal quedan fuera del paquete público.

## Documentos de entrega

- [Matriz G0–G8](MATRIZ_ALCANCE.md) y [pruebas reproducibles](TESTS.md)
- [Evaluación y límites del modelo](../../../docs/ai/MODEL-EVALUATION-WEB.md) y [registro de evidencias](../../../docs/evidence/final-web/MANIFIESTO.md)
- [Informe técnico](INFORME_TECNICO.md) y [borrador académico](BORRADOR_REPORTE_FINAL.md)

La entrega es Flutter Web. Android e iOS no se generaron, instalaron, ejecutaron, probaron ni conectaron al backend de forma acreditada para esta entrega.
