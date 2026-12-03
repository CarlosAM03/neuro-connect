# Matriz de aceptación y trazabilidad

Estados de evidencia para la rama candidata. La evidencia C2 y la beta pública anteceden a esta integración.

| Gate | Estado | Evidencia y pendiente |
|---|---|---|
| G0 | PASS | Base `0176812` y candidato de partida `de828ee9` verificados. Se conserva el PR #8, C2, ADR-009/010 y las migraciones |
| G1 | PASS técnico condicionado | Suites locales verdes. Aviso nuevo de `cross-spawn` corregido con 7.1.0. El gate reconoce exclusivamente DEC-001. Revisión humana pendiente para publicación |
| G2 | FAIL histórico / EXTERNAL_BLOCKED candidato | Primera corrida 3/30 aceptadas. S04 en v2 falló con HTTP 200 y 606 tokens, con dos casos omitidos. Contrato v3 probado con mocks. Se requiere autorización para una sola llamada S04 |
| G3 | PASS aislado / EXTERNAL_BLOCKED real | POST autenticado para cuentas anteriores y posteriores a la habilitación. Persistencia, rechazo seguro, reporte determinista, reutilización y límites compartidos probados localmente |
| G4 | PASS local | Flutter ofrece generación por cuenta habilitada y lectura de propietario/acompañante. Validación pública pendiente |
| G5 | PASS aislado | Fixtures A, B y C con permisos, expiración, revocación y auditoría. Ver pruebas |
| G6 | PASS local | PG18.7, Docker, recuperación y Flutter Web. Comandos y CI por revisión en [TESTS.md](TESTS.md) |
| G7 | BLOCKED | Revisión del candidato, benchmark y autorización explícita de despliegue. La infraestructura sigue en la revisión anterior |
| G8 | BLOCKED | Recorrido público con dos cuentas sintéticas, evidencia y aceptación posterior al deploy. Sin capturas ni registros productivos del candidato |

| Requisito del enunciado | Rutas y vistas | Prueba o evidencia |
|---|---|---|
| Perfil, cuentas y sesión | `/auth/*`, `/users/me`, Perfil | `core.e2e-spec.ts`, tests de sesión y C2 captura 01 |
| Objetivos, seguimiento, check-ins e historial | `/goals/*`, Objetivos, Seguimiento y Actividad | `core.e2e-spec.ts`, `support-audit.e2e-spec.ts`, C2 capturas 02 y 03 |
| Dashboard, evolución, tendencias, cumplimiento y frecuencia | `/analytics/overview`, `/analytics/goals/:id`, Dashboard | `analytics.e2e-spec.ts`, capturas C2 03 y 03b |
| Red, roles contextuales, permisos y compartición | `/support-network/*`, Red de apoyo | `support-audit.e2e-spec.ts`, `summary-reads.e2e-spec.ts`, capturas C2 04–06 |
| Resumen automático y recomendación informativa | POST `/ai/summaries`, Mis resúmenes | `groq-ai.provider.spec.ts`, `summary-reads.e2e-spec.ts`, `summaries_test.dart`. Comportamiento del modelo real sujeto a G2 |
| Reporte Web, historial y lectura delegada | GET `/ai/summaries/:summaryId`, GET `/support-network/owners/:ownerId/summaries/:summaryId` | Detalle con periodo, estado y texto seleccionable. Evidencia pública pendiente |
| Identificación de información relevante | `AnalyticsService.summarySource`, reporte Web | Indicadores y tendencias deterministas. Calidad del énfasis en el texto pendiente de G2 |
| Entrega Android/iOS del enunciado original | Fuentes Flutter conservadas | Fuera del cierre aprobado. Android e iOS no se generaron, no se probaron y no se conectaron al backend |

Fuentes: enunciado del profesor «Proyecto 6» consultado en Drive, anteproyecto del repositorio, ADR-001 a ADR-010 y [evidencia C2](../../../docs/evidence/avance2/HANDOFF_C2.md). Las capturas públicas finales del circuito de IA todavía están pendientes.
