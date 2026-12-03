# Matriz de aceptación y trazabilidad

Estados de evidencia para la rama candidata. La evidencia C2 y la beta pública anteceden a esta integración.

| Gate | Estado al 2026-12-02 | SHA de la evidencia | Resultado | Residual o acción |
|---|---|---|---|---|
| G0 | PASS | `0176812` / `436f0dd` | Base y candidato de aplicación verificados. Se conserva el PR #8, C2 y ADR-009/010 | Revalidar HEAD documental exacto antes del merge |
| G1 | PASS técnico con residual ratificado | `436f0dd` | Suite y auditoría. DEC-001 ratificada por el responsable el 2 de diciembre de 2026, dentro de su alcance documentado | Conservar la excepción en sus términos originales |
| G2 | PASS por excepción aprobada | `436f0dd` | S04 v3 aprobado. Benchmark 29/30, 30 HTTP 200, 20 474 tokens. Runner con fallo por S13 y causa exacta desconocida. Decisión del responsable del 2 de diciembre de 2026 | Mantener W06 y el alcance documentado en ADR-005 |
| G3 | PASS aislado y proveedor probado | `436f0dd` | Propiedad, persistencia, permisos, fallo seguro, fallback determinista, reutilización y límites. Adaptador v3 acreditado en benchmark real | Persistencia real en Neon y flujo desde Web quedan para G8 |
| G4 | PASS local | `436f0dd` | Flutter analiza, compila y prueba estados de generación e historial | Verificar la versión pública después de publicar |
| G5 | PASS aislado | `436f0dd` | A/B/C, expiración, revocación, auditoría y disponibilidad de cuentas antiguas y nuevas | Repetir el mínimo público solo con A/B ficticios |
| G6 | PASS candidato de aplicación | `436f0dd` | 229 pruebas, build Web y ambos CI exitosos. PG18.7 y cuatro migraciones | Comprobar resultado del HEAD documental antes del merge |
| G7 | PASS | `436f0dd` | Render Live y Vercel READY con SHA aprobado, alias público y persistencia Neon verificados | IDs en resultados públicos |
| G8 | PASS recorrido principal / cobertura parcial | `436f0dd` | Generación real, snapshot, lectura delegada, revocación y auditoría acreditados en Web pública | Fallback y reutilización exacta solo probados en entorno aislado; capturas aportadas en chat; texto obsoleto de permisos |

| Requisito del enunciado | Rutas y vistas | Prueba o evidencia |
|---|---|---|
| Perfil, cuentas y sesión | `/auth/*`, `/users/me`, Perfil | `core.e2e-spec.ts`, tests de sesión y C2 captura 01 |
| Objetivos, seguimiento, check-ins e historial | `/goals/*`, Objetivos, Seguimiento y Actividad | `core.e2e-spec.ts`, `support-audit.e2e-spec.ts`, C2 capturas 02 y 03 |
| Dashboard, evolución, tendencias, cumplimiento y frecuencia | `/analytics/overview`, `/analytics/goals/:id`, Dashboard | `analytics.e2e-spec.ts`, capturas C2 03 y 03b |
| Red, roles contextuales, permisos y compartición | `/support-network/*`, Red de apoyo | `support-audit.e2e-spec.ts`, `summary-reads.e2e-spec.ts`, capturas C2 04–06 |
| Resumen automático y recomendación informativa | POST `/ai/summaries`, Mis resúmenes | `groq-ai.provider.spec.ts`, `summary-reads.e2e-spec.ts`, `summaries_test.dart`. Comportamiento del modelo real sujeto a G2 |
| Reporte Web, historial y lectura delegada | GET `/ai/summaries/:summaryId`, GET `/support-network/owners/:ownerId/summaries/:summaryId` | Detalle con periodo, estado y texto seleccionable. Evidencia pública acreditada en resultados de validación |
| Identificación de información relevante | `AnalyticsService.summarySource`, reporte Web | Indicadores y tendencias deterministas. Calidad del énfasis en el texto pendiente de G2 |
| Entrega Android/iOS del enunciado original | Fuentes Flutter conservadas | Fuera del cierre aprobado. Android e iOS no se generaron, no se probaron y no se conectaron al backend |

Fuentes: enunciado del profesor «Proyecto 6» consultado en Drive, anteproyecto del repositorio, ADR-001 a ADR-010 y [evidencia C2](../../../docs/evidence/avance2/HANDOFF_C2.md). El recorrido público principal se completó el 2 de diciembre. Véanse [resultados públicos](../../../docs/evidence/final-web/RESULTADOS_VALIDACION_PUBLICA.md). El paquete remoto de Codex es parcial; las capturas manuales complementarias fueron aportadas en chat.
