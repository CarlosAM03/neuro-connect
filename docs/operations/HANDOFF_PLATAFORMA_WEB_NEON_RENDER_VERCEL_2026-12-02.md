# Handoff de integración desplegada — NeuroConnect Web (2026-12-02)

## Resumen ejecutivo
Integración de infraestructura **realizada** en cuentas conectadas, sin tocar otros proyectos ni contratar recursos de pago. **NO es todavía cierre funcional v1.0.0**: falta integración real de IA y pruebas E2E de navegador contra entorno publicado.

## Trazabilidad de decisiones
- W01: Flutter Web hospedado en Vercel Hobby.
- W02-R1: PostgreSQL 18 (sustituye PG16); W02-R2: Neon Free sustituye Supabase como proveedor, ratificado por la ejecución solicitada con Neon existente. Ver ADR-009 y ADR-010.
- W03: Render My Workspace, plan Free.
- W04: Groq Free `openai/gpt-oss-20b` **candidato**, benchmark y adapter pendientes.
- W05: DEC-001 aceptación temporal condicionada solo para demo sintética y mitigaciones verificadas.
- W06: solo datos sintéticos.
- W07: entrega solo Web, conservar Android/iOS sin certificar ejecutables.
- W08: $0, sin recursos pagos ni modificaciones de terceros.

## Recursos y estados comprobados

### Persistencia Neon
- Org `Workspace`, id `org-shy-bonus-70384064` (plan Free).
- Proyecto `NeuroConnect`, id `misty-rain-57876464`.
- Rama `production`, id `br-sweet-dream-bdenijky`, base `neondb`, PostgreSQL **18.7** confirmado por SQL.
- Aplicadas con Prisma `migrate deploy` las cuatro migraciones históricas `20261014000100_mvp0_core`, `20261014000200_ai_summary_scaffold`, `20261015000100_support_audit_history` y `20261015000200_audit_append_only`.
- Verificación SQL: 4/4 `finished_at IS NOT NULL`, 0 fallos, 7 tablas (incl. `_prisma_migrations`), 7 FK, 19 índices, 0 usuarios. No cargar fixtures de prueba contra rama `production` sin un plan de limpieza acordado.

### Backend Render
- Servicio `neuroconnect-api-academic`, id `srv-dc7tktmq1p3s73elpmr0`, My Workspace `tea-datamjk9v7es73b6ndg0`, plan `free`, región Oregon, autoDeploy `no`, rama `docs/w02-r1-postgresql18`.
- URL https://neuroconnect-api-academic.onrender.com (health https://neuroconnect-api-academic.onrender.com/api/v1/health ; readiness https://neuroconnect-api-academic.onrender.com/api/v1/health/ready).
- Variables del **backend solamente** configuradas de forma segura: `DATABASE_URL` Neon, `JWT_SECRET` aleatorio, `JWT_EXPIRES_IN=8h`, `CORS_ORIGINS` con dominios exactos Vercel, `NODE_ENV=production`, `AI_PREVIEW_ENABLED=false`, `SWAGGER_ENABLED=false`, `AI_PROVIDER=mock`. No imprimir ni recuperar credenciales en los informes.
- `backend/Dockerfile` arranque con `npm run migrate:deploy && exec node dist/main.js`. Commit de cambio `aca6cd929d53f2b3973166848ed01b9349d15306`.
- Deploy `dep-dc7uk0ek1f9s73bauhb0` estado **live**, logs `Nest application successfully started`. **No se han ejecutado aún E2E remotos de autorización**. Actualización posterior de CORS desencadenó otro deploy `dep-dc7up3e8bjmc73culeq0`; comprobar resultado antes del smoke.

### Flutter Web Vercel
- Proyecto `neuroconnect-academic-web` id `prj_crTc02FHJ5wq21mmVbQFuvnEjhAz`, equipo `team_lrXXFx1iDR1pbHZpPJhX84y1`, Hobby.
- Dominio del proyecto `https://neuroconnect-academic-web.vercel.app`. Vercel reconoció también alias `https://neuroconnect-academic-web-carlos-armentas-projects.vercel.app`.
- Variable no secreta `API_BASE_URL=https://neuroconnect-api-academic.onrender.com/api/v1` configurada en Vercel (production/preview/development).
- Configuración de build proyecto: `rootDirectory=app`, `outputDirectory=build/web`, Flutter **3.47.5** descargado en `buildCommand` y `flutter pub get --enforce-lockfile`; comando compila `flutter build web --release --dart-define=API_BASE_URL=$API_BASE_URL`.
- Deployment Vercel `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo`, desde commit `aca6cd9`, logs `✓ Built build/web`, estado **READY**; URL https://neuroconnect-academic-lyphj17nx-carlos-armentas-projects.vercel.app. **Vercel lo clasificó como production aunque la solicitud indicaba preview.** No asumir accesibilidad desde navegador externo: protección SSO `all_except_custom_domains` permanece activa, efectuar smoke en navegador incógnito. Dominio canónico `neuroconnect-academic-web.vercel.app` debe verificarse de forma independiente.
- Se confirmó que la aplicación usa `String.fromEnvironment('API_BASE_URL')` en `app/lib/core/api/api_client.dart`, por lo que el build compilado apunta al backend.

## Lo que queda, sin falsear criterios de aceptación

1. **Backend/navegador**: probar HTTPS real de health y readiness, CORS preflight con dominio final, registro/login, perfil, objetivos, check-ins, analítica, red de apoyo A/B, revocación inmediata, resumen de auditoría. Sin estos checks no declarar beta completa.
2. **Groq**: el usuario debe generar una API key de plan gratuito e introducirla directamente en Render bajo secret; Codex integra provider real con LLM, contexto acotado, pruebas de fallo/timeout, cuota, persistencia AISummary, seguridad, benchmark de al menos 30 datos/casos sintéticos y UI de generar resúmenes. La versión actual de `validateEnvironment` **solo permite AI_PROVIDER=mock**, y el POST `/api/v1/ai/summaries` devuelve 503; no activar provider real antes de entregar cambio de código revisado.
3. **Flutter Web**: revisar carga del artefacto desplegado en navegador y su URL pública sin Vercel SSO; confirmar login y refresh/deep links. No afirmar prueba Web funcional a partir de build READY.
4. **Seguridad**: revisar warnings/advisories actuales, DEC-001 temporal, proteger DB, confirmar que no se muestran secretos; pasar auditorías antes de aceptación.
5. **Fuente de despliegue final**: Render continúa en rama `docs/w02-r1-postgresql18` (infra), no en futura rama de IA. Codex debería continuar desde esta rama para no perder las modificaciones y hacer PR revisable; no hacer merge automático ni despliegues sin verificación.
6. **Informe final**: documentar explícitamente que Android/iOS no se probaron ni se acreditó compilación o conexión al backend; el alcance aprobado es solo Web.

## Comandos y verificaciones reproducibles (sin credenciales en repositorio)
Backend: `npm ci`; `npx prisma validate`; `npm run migrate:deploy` (solo sobre destino revisado); `npm test`; `npm run test:e2e` (BD de test separada, no contra producción).
Flutter: `flutter pub get --enforce-lockfile`; `flutter analyze`; `flutter test`; `flutter build web --release --dart-define=API_BASE_URL=https://neuroconnect-api-academic.onrender.com/api/v1`.
Neon: `SELECT current_setting('server_version');` y `SELECT migration_name, finished_at, rolled_back_at FROM public._prisma_migrations;`.
