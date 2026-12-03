# Resultados de validación pública — 2 diciembre 2026, Tijuana

Candidato de aplicación `436f0dd55e88c0c8de67b6a34dc8093f02f10e49`; PR #8 integrado en `1be6d97defc40d19e3380649957a28165228bee7`. Prueba manual del responsable desde navegador Android, complementada con consultas de solo lectura de ChatGPT a Neon y metadatos de plataformas. No equivale a prueba nativa Android.

| Flujo | Estado | Evidencia |
|---|---|---|
| Render | PASS | dep-dc8fdtmc6qcc73es64i0, Live, SHA exacto; health/readiness 200 según evidencia HTTP de Codex |
| Vercel | PASS | dpl_GHMqBtm35r7VLVUJ4WPWx5rdF7tZ, READY, producción, SHA de origen exacto y alias canónico verificado |
| Alta y objetivo | PASS | Codex creó una cuenta de prueba, objetivo y check-in; incremento confirmado en Neon |
| Seguimiento y analítica | PASS | Responsable: objetivo académico 25→75→90%, tendencia creciente, dificultad promedio 2.33, tres check-ins |
| Confirmación sintética | PASS visual | Diálogo de confirmación previo a generación; W06 permanece vigente |
| Generación real | PASS con fallo recuperado | 21:32:20 FAILED, contenido nulo; 21:33:32 COMPLETED, groq/openai/gpt-oss-20b; snapshot web-v1-metrics-3 |
| Persistencia histórica | PASS | Resumen conserva 75% y cuatro seguimientos aunque objetivo posteriormente alcanza 90%; lectura en Neon y lectura delegada posterior |
| Permisos | PASS | Acompañante consulta objetivos y progreso; permiso de resumen concedido 21:41:29 y lectura de resumen completado 21:43 |
| Revocación específica | PASS visual | Permiso retirado 21:43:32; siguiente consulta muestra recurso no encontrado; objetivos/progreso siguen visibles |
| Revocación completa | PASS | 21:44:08; lista de accesos activos vacía, relación histórica conservada |
| Auditoría | PASS | Neon confirma dos SUPPORT_PERMISSIONS_UPDATED y SUPPORT_RELATIONSHIP_REVOKED; total 21 eventos |
| Frecuencia | PASS visual | Mensaje de intentos recientes, sin código HTTP capturado |
| Fallback sin historial y reutilización exacta | NOT_RUN público | Acreditados únicamente por regresión aislada; no realizar llamadas adicionales |
| Android/iOS nativos | NOT_RUN | Fuera del alcance Web aprobado |

## Verificación de persistencia (solo lectura)

3 usuarios, 4 objetivos, 7 check-ins, 1 relación histórica revocada, 21 eventos, 2 AISummary (1 FAILED sin contenido, 1 COMPLETED). Snapshot exitoso: 2 objetivos, 1 activo, 1 completado, 4 check-ins en 28 días, promedio 87.5%, cumplimiento 50%, objetivo de referencia 75%, tendencia progresiva. El reporte visible coincide con el contenido persistido. No se publican identificadores personales ni secretos.

## Limitaciones y discrepancias

El responsable autorizó utilizar su cuenta existente y la relación de apoyo existente en lugar de dos cuentas nuevas; el diálogo confirma datos ficticios, pero la naturaleza sintética de todos los registros no se verifica independientemente. Dos intentos registrados, sin telemetría exacta de tokens productivos. No se conoce la causa específica del fallo inicial. No se capturó código HTTP de denegación. El diálogo de permisos conserva un mensaje obsoleto sobre inexistencia de resúmenes productivos; la funcionalidad sí opera. Las 19 capturas manuales fueron aportadas en chat; no confundir el ZIP parcial de Codex con un paquete final completo. G7 acreditado; G8 acredita recorrido principal con las salvedades anteriores, no todas las pruebas del manifiesto original. No repetir benchmark.

[Aplicación](https://neuroconnect-academic-web.vercel.app) · [Readiness](https://neuroconnect-api-academic.onrender.com/api/v1/health/ready)
