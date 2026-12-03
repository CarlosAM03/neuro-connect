# Manifiesto de evidencias finales de NeuroConnect Web

La evidencia del candidato distingue prueba local, ensayo Groq y validación pública. Las 34 capturas de la beta anterior conservan su procedencia histórica. Los originales con información personal quedan fuera de este directorio y de GitHub. Las nuevas evidencias usan exclusivamente cuentas ficticias. No incluir correos visibles, credenciales, JWT, cookies ni UUID completos.

## Disponible antes del release

| Archivo o fuente | Fecha de registro | Entorno | SHA | Funcionalidad | Esperado | Observado |
|---|---|---|---|---|---|---|
| [groq/benchmark-v3.jsonl](groq/benchmark-v3.jsonl) | 2026-12-02 | Groq Free, fixtures | `436f0dd` | Contrato v3 | Resultados por caso y agregado | 29/30, todos HTTP 200, 20 474 tokens. El runner conserva el fallo |
| [EVALUACION_CASOS_V3.md](EVALUACION_CASOS_V3.md) | 2026-12-02 | Cotejo documental | `436f0dd` | Factualidad, seguridad y utilidad | Comparar con fixtures | 29 textos revisados. Deficiencias de énfasis y pertinencia anotadas. S13 sin contenido |
| [groq/s13-mock.json](groq/s13-mock.json) | 2026-12-02 | HTTP simulado local | `436f0dd` | Proyección, validación y recuperación | Sin títulos ni correos. Rechazo controlado | Tres mocks, dos rechazos y una recuperación |
| [Backend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/47026859524) y [Frontend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/47026859588) | 2026-12-02 | GitHub Actions | `436f0dd` | Backend, base aislada, Docker y Flutter Web | Checks exitosos | Ambos success |
| [Referencias de plataforma](../../../harness/codex/FINAL_WEB_V1/RELEASE_WEB.md) | 2026-12-02 | Render, Vercel y Neon en solo lectura | Beta `5c7d556` / `aca6cd9` | Inventario y rollback | Identificar deploys previos y esquema | Live y READY previos. Neon PG18.7 con 4/4 migraciones |

El JSONL conserva el plan, las 30 filas y el agregado que entregó el responsable. Se excluyeron los comandos de consola, la ruta personal y las entradas enmascaradas. Los resultados se mantuvieron íntegros. La ejecución focalizada S04 se documenta con el resumen provisto por el responsable. [S04 y contrato](../../../harness/codex/FINAL_WEB_V1/S04_CONTRATO.md)

## Capturas y anexos tras la publicación

Todos los registros de esta tabla tienen fecha pendiente, entorno público posterior a aprobación, SHA previsto `436f0dd` y resultado **NOT_RUN**. Completar fecha local con zona horaria, URL o servicio, SHA completo y resultado observado cuando exista evidencia.

| Archivo previsto | Entorno | Funcionalidad | Resultado esperado |
|---|---|---|---|
| `01-dominio-sesion.png` | Vercel público | Dominio estable, registro y acceso | Alta sintética A y sesión activa |
| `02-perfil-objetivo.png` | Vercel público | Perfil y objetivo | Perfil ficticio y objetivo A visible |
| `03-check-ins.png` | Vercel público | Historial | Dos o más seguimientos reales de prueba con marcas naturales |
| `04-dashboard-analytics.png` | Vercel público | Dashboard, progreso y suficiencia | Indicadores deterministas y tendencia respaldada |
| `05-historial-insuficiente.png` | Vercel público | Reporte determinista | Rotulado sin IA y sin solicitud externa |
| `06-resumen-groq.png` | Vercel público | Generación y detalle | Resumen completado con métricas, interpretación, recomendación y disclaimer |
| `07-historial-recarga.png` | Vercel público | Persistencia, recarga y reutilización | Mismo resumen y período con los mismos datos |
| `08-apoyo-objetivo-propio.png` | Vercel público | Sesión independiente B | B conserva su objetivo y ve el progreso autorizado de A |
| `09-resumen-sin-permiso.png` | Vercel público | Acceso delegado inicial | B no puede consultar el resumen todavía |
| `10-resumen-autorizado.png` | Vercel público | Concesión y lectura | B lee el resumen previo con `canViewSummaries` |
| `11-revocacion-auditoria.png` | Vercel público | Revocación y denegación | La siguiente consulta B queda denegada y la auditoría lo respalda |
| `12-movil.png` | Vercel público móvil | Compatibilidad Web | Misma sesión, navegación y detalle legible |
| `13-groq-usage.png` | Groq | Uso y límites | Contadores agregados antes/después y tope de intentos respetado |
| `14-render-live.png` | Render | Despliegue y salud | ID y SHA aprobado, Live, readiness 200 |
| `15-vercel-ready.png` | Vercel | Build y alias | ID, SHA de origen, READY y dominio estable |
| `16-neon-persistencia.png` | Neon | Registro de resumen y auditoría | Estado, proveedor, modelo y verificación del snapshot |
| `17-github-release.png` | GitHub | Checks, PR y referencia | Checks, merge aprobado y etiqueta de release verificada |

## Orden de prueba

1. Abrir el dominio canónico en una ventana limpia. Preparar sesiones independientes A y B. Registrar solo cuentas nuevas ficticias desde la Web. A crea un objetivo. Solicitar un reporte con historial insuficiente y comprobar que dice «sin IA». Una reserva reciente por usuario puede limitar una segunda generación durante 30 s.
2. Registrar dos seguimientos en el mismo objetivo, por ejemplo 25 % y 75 %, con hora natural. Ir a Analytics y comprobar que desapareció el indicador de historial insuficiente. Generar una sola vez con datos sintéticos confirmados. Verificar detalle, disclaimer, historial y recarga. Repetir con contexto equivalente para verificar el mismo ID en el mismo día UTC y ausencia de consumo nuevo. El saldo se contrasta por contadores, sin provocar 429.
3. B crea un objetivo propio. A agrega B con permiso de objetivos y progreso, sin `canViewSummaries`. B accede al progreso y comprueba que el resumen no se ofrece ni responde en lectura directa. A concede `canViewSummaries`. B abre el mismo resumen. A revoca la relación. B vuelve a consultar o recarga y se confirma la denegación. Guardar auditoría del permiso y revocación. Aún con el permiso concedido, la URL del propietario conserva el aislamiento.
4. Repetir navegación y detalle en un viewport móvil con las sesiones de prueba, usando el mismo resumen. Revisar los estados de errores y límites con la evidencia de pruebas automatizadas cuando no se reproduzcan naturalmente en producción. Capturar únicamente estados auténticos. Mantener el resumen y las cuentas ficticias como evidencia, sin borrar datos.

## Lectura mínima en Neon posterior al smoke

Usar exclusivamente los IDs de A, del resumen mostrado y de la relación de prueba, obtenidos en la sesión privada. Parametrizar en el cliente SQL. En evidencia registrar únicamente las columnas proyectadas y contrastar el contenido visible con su huella. El parámetro `$1` del segundo SELECT es el mismo A y `$2` es el ID de la relación de prueba.

```sql
SELECT status, provider, model, "periodStart", "periodEnd", "createdAt",
       "inputSnapshot"->>'promptVersion' AS prompt_version,
       "inputSnapshot"->'metrics'->>'totalGoals' AS total_goals,
       "inputSnapshot"->'metrics'->>'checkInsLast28Days' AS check_ins,
       "inputSnapshot"->'metrics'->>'averageProgress' AS average_progress,
       char_length(content) AS content_length, md5(content) AS content_fingerprint
FROM public."AISummary"
WHERE "userId" = $1::uuid AND id = $2::uuid;

SELECT action, "occurredAt"
FROM public."AuditEvent"
WHERE "ownerId" = $1::uuid AND "entityId" = $2::uuid
  AND "entityType" = 'SUPPORT_RELATIONSHIP'
ORDER BY "occurredAt";
```

Esperar `COMPLETED`, `groq`, `openai/gpt-oss-20b`, versión `web-v1-metrics-3`, contenido presente y los eventos `SUPPORT_RELATIONSHIP_CREATED`, `SUPPORT_PERMISSIONS_UPDATED` y `SUPPORT_RELATIONSHIP_REVOKED`. El reporte determinista se verifica por separado con proveedor `deterministic` y modelo nulo.

### Evidencia de publicación del candidato

| Captura | Fecha y entorno | SHA | Resultado observado |
|---|---|---|---|
| [E01-render-live.png](capturas/E01-render-live.png) | 2026-12-02, Tijuana, Render producción | `436f0dd55e88c0c8de67b6a34dc8093f02f10e49` | Deploy `dep-dc8fdtmc6qcc73es64i0` Live. Logs con cuatro migraciones, cero pendientes y arranque de NestJS. [Verificación HTTP](http-sanitizado.json) |
