> **ACTUALIZACIÓN OPERATIVA 2026-12-02, posterior a las secciones históricas:** Neon Free está conectado, PG18.7 verificado; Supabase no se usa. El usuario autorizó operar Neon→Render→Vercel. **W02-R2: Neon Free PostgreSQL 18** documentado en [ADR-010](../ADRS/ADR-010-W02-R2-NEON-PG18.md). Render ya tiene una `DATABASE_URL` de Neon y un `JWT_SECRET` generado sin exponerse en repositorio; despliegue `dep-dc7uk0ek1f9s73bauhb0` estado `live`; migraciones Prisma 4/4 aplicadas a `neondb`, 7 tablas, 7 FK, 19 índices, 0 usuarios. Vercel proyecto creado con `API_BASE_URL` correcto y primer build Flutter 3.47.5 lanzado: consultar estado antes de afirmar que está publicado. IA Groq real y validaciones E2E de servicio siguen pendientes. **Los datos de las secciones inferiores registran el estado ANTERIOR y no deben prevalecer.**

# Handoff de infraestructura — NeuroConnect Web v1.0.0 (2026-12-02)

## Contexto y autoridad

**Decisiones vigentes:** W01 Vercel Hobby; W02-R1 PostgreSQL **18 objetivo** + Supabase Free **solo si lo ofrece realmente sin costo**; W03 Render `My Workspace`; W04 Groq Free `openai/gpt-oss-20b` tras benchmark; W05 DEC-001 aceptada **solo** para beta con datos sintéticos, riesgo igual al documentado y mitigaciones verificadas; W06 datos sintéticos; W07 Web-only sin certificar nativos Android/iOS; W08 solo recursos dedicados gratuitos. No introducir servicios de analytics/IA adicionales: `AnalyticsService` y `AiProvider` están en NestJS. No cambiar migraciones históricas, ORM, contratos, permisos o reglas de negocio.

Este documento es un **registro factual operativo**; no implica despliegue listo ni aprobación final. Mantenerlo vigente durante los patches de Codex y no confundir con los ADR históricos de PostgreSQL 16. La enmienda es `docs/ADRS/ADR-009-W02-R1-POSTGRESQL-18-SUPABASE.md`.

## Recursos ya creados y verificados

| Recurso | Estado | IDs y acceso |
|---|---|---|
| Vercel Flutter Web | Proyecto Hobby creado, **sin deployment** ni frontend validado. Protección SSO inicial activa: validar acceso público al final. | `neuroconnect-academic-web`, `prj_crTc02FHJ5wq21mmVbQFuvnEjhAz`, equipo `team_lrXXFx1iDR1pbHZpPJhX84y1` |
| Render NestJS | Servicio Docker **Free** creado en `My Workspace`; **autoDeploy=no**; primer build automático de creación se inició. **Sin** `DATABASE_URL`, `JWT_SECRET`, llave Groq ni CORS definitivo: no interpretar boot/health previo como backend completo. | `neuroconnect-api-academic`, `srv-dc7tktmq1p3s73elpmr0`, workspace `tea-datamjk9v7es73b6ndg0`, https://dashboard.render.com/web/srv-dc7tktmq1p3s73elpmr0 ; URL reservada https://neuroconnect-api-academic.onrender.com |
| Render source | `repo=https://github.com/CarlosAM03/neuro-connect`, `branch=docs/w02-r1-postgresql18`, `dockerContext=backend`, `dockerfilePath=backend/Dockerfile`, `region=oregon`, `autoDeploy=no`. La rama inicial contiene baseline de Avance 2 más ADR-009, **NO IA funcional aún**. Cuando Codex entregue final, verificar rama y SHA y actualizar la fuente del servicio antes de desplegar. | Depl. inicial `dep-dc7tktuq1p3s73elpnf0`; no es aceptación. |
| Supabase | **SIN recurso NeuroConnect.** La conexión consultada solo permite ver la organización Free `ProspectorSaasDB` (`mmkpxgcqudvawayxtdaz`) con dos proyectos ajenos PG17; no muestra organización `NeuroConnect`. **No crear aquí** sin que el usuario confirme explícitamente el destino. | Requiere que el usuario cree o conecte en Supabase una organización dedicada o confirme explícitamente destino. |
| PostgreSQL 18 en Supabase | **No confirmado como disponible**. La documentación del repositorio `supabase/postgres` en diciembre 2026 lista versiones 15, 17 y OrioleDB17, sin garantía 18 en SaaS. `create_project` del conector no acepta parámetro `postgres_version`. | No crear a ciegas una base PG17 violando W02-R1. Si el proveedor ofrece solo PG17, elevar **decisión nueva** o cambiar de proveedor con consentimiento. |
| Groq | Modelo candidato y benchmark aprobados, pero **sin API key validada**. | El usuario genera la llave en https://console.groq.com/keys y la introduce directamente como secreto en Render o entorno de Codex protegido. |

## Reglas de despliegue

1. Trabajar desde **`sprint/pre-ia-beta`** (HEAD de referencia `d2d74535557644f5e43a526a5ddf375dcd892d53`) y **incorporar ADR-009 y este handoff** desde `docs/w02-r1-postgresql18` en la rama final sin perder commits. No partir de `main`, que está atrasada. El codex debe crear su rama final y un PR revisable; no merge automático.
2. Para Render, no tocar `saas-platform-backend` ni `globowslm-api`. El servicio nuevo no tiene autoDeploy; al terminar y validar la rama final, configurar fuente mediante consola/medio compatible y hacer deploy manual. `DATABASE_URL` (TLS), `JWT_SECRET` (alta entropía), `CORS_ORIGINS` (dominio Vercel exacto), `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY` son secretos/configuración backend. Usar health checks existentes `/api/v1/health` y `/api/v1/health/ready`, verificando estado real. No enviar secretos a Git ni al navegador.
3. Base de datos: NestJS/Prisma es autoridad única, no migrar a Supabase Auth ni Data API ni `supabase_flutter`. Cuando exista una instancia dedicada **PG18 verificada**, ejecutar `SHOW server_version` y `prisma migrate deploy` con conexión compatible, después pruebas, backup/restore y E2E de permisos/red de apoyo. Si no existe, registrar `EXTERNAL_BLOCKED: SUPABASE_PG18_UNAVAILABLE`, continuar código/pruebas locales y no declarar G6/G7 completos.
4. Vercel: servir exclusivamente archivos estáticos de `app/build/web`. Build Flutter web debe incorporar `API_BASE_URL=https://neuroconnect-api-academic.onrender.com/api/v1` **solo después** de verificar API y ruta. Configurar despliegue compatible con Flutter (compilación controlada fuera de Vercel si la plataforma no tiene toolchain). Evitar exponer la app como funcional antes de completar IA, DB y autorización; probar SSO/acceso externo sin iniciar sesión.
5. IA: evaluación con ≥30 casos sintéticos, restricciones de contexto, sin datos reales, persistencia de AISummary, cuotas/free tier, timeouts, autorización A→B→revocación. No inventar respuesta LLM ni usar mock en producción.
6. Seguridad: reevaluar DEC-001 exacto, ningún advisory nuevo automáticamente aceptado. No activar pago, cron de pago, trial, nuevos microservicios, dependencia Android/iOS ni cambios de arquitectura.

## Estado y pendientes claramente separados

- **Creado:** Vercel proyecto y Render servicio Free (sin aplicación operativa).
- **Bloqueado por selección/visibilidad:** Supabase no muestra organización NeuroConnect y no certifica PG18.
- **Bloqueado por secreto:** Groq key, DATABASE_URL de una DB dedicada, JWT_SECRET; se guardan en el proveedor seguro.
- **Responsabilidad de Codex:** integración IA real y seguridad, Flutter Web, pruebas/evidencias, preparación de deploy, informe técnico y PR.
- **Responsabilidad humana de aceptación:** confirmar destino Supabase, cualquier cambio respecto a PG18, introducir llaves, aprobar PR y smoke de demo Web.

Fuente técnica externa para disponibilidad: https://github.com/supabase/postgres (README lista 15/17/OrioleDB17); https://supabase.com/docs/guides/platform/billing-on-supabase (dos proyectos Free por org).

## Adenda de bloqueo Supabase — 2026-12-02

El responsable informó explícitamente que **alcanzó el límite de dos proyectos Free de Supabase**. El proyecto `neuroconnect-academic` **NO se creó**. La integración visible solo devolvió `ProspectorSaasDB`, con los proyectos ajenos `prospector-saas-test` (`INACTIVE`) y `CarlosAM03's Project` (`ACTIVE_HEALTHY`). La cotización fue $0, pero el intento de creación requirió aprobación/inicio de sesión y fue **rechazado** por el flujo de permisos; **no repetir la misma operación ni sortear esa autorización**.

La documentación oficial confirma que el cupo Free de proyectos activos se cuenta entre organizaciones en que una persona es Owner o Admin, no se reinicia simplemente creando otra organización. Los proyectos pausados no cuentan. Verificar si el usuario realmente tiene dos proyectos activos en todas sus organizaciones antes de explicar el bloqueo exacto; la respuesta del conector y la UI pueden no coincidir.

**Alternativa técnica propuesta — no aprobada todavía:** Neon Free con PostgreSQL 18, conservando Prisma/NestJS y la base de datos aislada. Neon anunció PG18 en Free (25-09-2025), y el plan Free 2026 ofrece numerosos proyectos gratuitos; validar los términos reales en la cuenta. No cambiar proveedor sin ratificar una enmienda `W02-R2` con el usuario. La integración Neon se había sugerido al usuario, pero no está confirmada conectada.

URLs fuente:
- https://supabase.com/docs/guides/platform/billing-on-supabase
- https://supabase.com/docs/guides/platform/billing-faq
- https://neon.com/blog/category/postgres
- https://neon.com/blog/neon-free-plan-1-gb-per-project

Render: servicio Free `neuroconnect-api-academic`, `srv-dc7tktmq1p3s73elpmr0`, creado. Primer deploy `dep-dc7tktuq1p3s73elpnf0` con Docker build completado y estado `update_failed`, debido a la comprobación de entorno `Error: Missing DATABASE_URL`; no está operativo, no inventar URL funcional, no configurar una BD ajena. Vercel `neuroconnect-academic-web` creado, aún sin deploy.

**Siguiente acción:** conectar Neon por el usuario y aprobar W02-R2 (proveedor Neon Free, PostgreSQL 18). Codex puede trabajar en IA, Flutter Web y pruebas locales mientras no exista `DATABASE_URL` productiva.
