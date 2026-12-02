# Pruebas reproducibles del cierre Web

Ejecutadas el 2 de diciembre de 2026. La regresión usa exclusivamente fixtures sintéticos y PostgreSQL 18.7 en Docker con bases de nombre `*_test`. Render y Vercel solo se consultaron por lectura.

## Backend y PostgreSQL

| Comando o prueba | Resultado |
|---|---|
| `npm ci --no-fund --no-audit`, `npm run prisma:generate` | PASS. 578 paquetes y Prisma Client 6.19.3 |
| `npm run lint`, `npx tsc --noEmit`, `npm run build` | PASS |
| `npx prisma validate` con URL local de pruebas | PASS |
| `npm test -- --silent` | 83/83, 7 suites. Incluye servidor HTTP local simulado, timeout, reintentos, cuota y datos mínimos |
| `npm run test:e2e` con `TEST_DATABASE_URL` aislada | 80/80, 5 suites. El runner aplica las 4 migraciones |
| `docker build -t neuroconnect-backend:final-web-test backend` y arranque con `NODE_ENV=production` | PASS. Las cuatro migraciones aplicadas en `neuroconnect_docker_smoke_test` y readiness HTTP 200 con BD accesible |
| `docker exec neuroconnect-final-web-api-dev node scripts/smoke.cjs` | PASS. HTTP local con vista previa técnica habilitada y fixtures A/B, con limpieza acotada de los registros de smoke |
| `node infra/backup-restore-smoke.cjs` con Compose PG18 y bases auxiliares | PASS. Seis tablas de dominio y checksums de migración idénticos después de restaurar |

E2E cubre aislamiento A/B/C, denegación antes de conceder, lectura de `COMPLETED`, revocación en la siguiente petición, expiración, reactivación, auditoría, DTO estricto, límite de frecuencia, concurrencia y recuperación de trabajos pendientes. Los errores esperados de Prisma durante `support-audit` provienen de los casos que inducen fallos para acreditar el rollback.

El primer E2E completo dejó un fixture `PENDING` reciente de las pruebas históricas y bloqueó la nueva admisión. El fixture se envejeció antes de la prueba de concurrencia y el caso de recuperación se hizo explícito. El reintento dirigido y la suite completa final pasaron. El cliente de smoke histórico exige vista previa técnica, por lo que se ejecutó en un contenedor de desarrollo aparte del chequeo de arranque en producción.

## Auditoría de dependencias

`npm audit --omit=dev` inicial reportó 1 crítico y 3 altos. Se actualizó exclusivamente `cross-spawn` 7.0.6 → 7.1.0 por [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). `npm run audit:gate` final salió 0 con tres entradas altas ligadas al mismo [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) de DEC-001 en Prisma, `@prisma/config` y `deepmerge-ts`. El fix sugerido para ese residual cambiaría la versión mayor de Prisma. La demo requiere revisión de las mitigaciones de DEC-001.

## Flutter Web

Flutter 3.47.5, Dart 3.13.4. `flutter pub get --enforce-lockfile`, `flutter analyze`, `flutter test` y `flutter build web --release --dart-define=API_BASE_URL=https://neuroconnect-api-academic.onrender.com/api/v1` pasaron. **34/34** pruebas. Se observó el aviso informativo de 21 paquetes con versiones más nuevas incompatibles con las restricciones.

El SHA-256 de `app/build/web/main.dart.js` fue `f217be4f94cd1797385b42eabd0a84bed12375321977ac220138c0fe8d26c332`. La búsqueda confirmó el endpoint Render y la ausencia de marcadores `AI_API_KEY`, `AI_SYNTHETIC_OWNER_IDS`, `api.groq.com`, `DATABASE_URL` y `JWT_SECRET`.

## CI

Base `0176812`: [Backend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/46857326609) y [Frontend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/46857326753), ambos exitosos en el push de la base. Los [runs de la rama final](https://github.com/CarlosAM03/neuro-connect/actions?query=branch%3Asprint%2Ffinal-web-v1-2026-12-02) corresponden al candidato. El job nuevo de backend usa PG18, audit gate y arranque Docker. El workflow manual de preparación se limita a Web y mantiene recuperación en un proyecto Compose de pruebas.

## Lectura de la beta pública anterior

| Servicio | Identidad comprobada | Prueba |
|---|---|---|
| Render Free | `dep-dc7up3e8bjmc73culeq0` Live, SHA `5c7d5565f0f05ab92beed5bd3003d62986bbd367`, autoDeploy desactivado | `GET /api/v1/health` y `GET /api/v1/health/ready` HTTP 200 |
| Vercel Hobby | `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo` Ready, SHA `aca6cd929d53f2b3973166848ed01b9349d15306` | Dominio canónico HTTP 200 |
| Neon Free | PG18.7, `misty-rain-57876464`, 4 migraciones según el handoff de base | Readiness del backend respondió 200. Sin acceso directo a la base productiva durante el cierre |

Preflight `OPTIONS /api/v1/ai/summaries` HTTP 204 en ambos intentos. Solo se devolvió `Access-Control-Allow-Origin` para `https://neuroconnect-academic-web.vercel.app`; `https://fixture.invalid` careció de esa cabecera.

## Pendientes

- **Groq con 30 casos reales** `EXTERNAL_BLOCKED`. El runner sin credencial/configuración Free marcó el bloqueo antes de enviar peticiones.
- **Despliegue candidato, recorrido público, recarga, cold start y capturas finales** `NOT_RUN`. Se requieren revisión, benchmark y despliegue autorizado.
- **Android/iOS** fuera del alcance. No se generaron, no se probaron y no se conectaron al backend.
