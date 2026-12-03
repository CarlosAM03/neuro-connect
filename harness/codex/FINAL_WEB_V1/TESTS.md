# Pruebas reproducibles del cierre Web

## Reconciliación de release el 2 de diciembre de 2026

| Evidencia | Resultado |
|---|---|
| Candidato `436f0dd55e88c0c8de67b6a34dc8093f02f10e49` | 113 unitarias, 81 E2E sobre PG18.7 aislado y 35 Flutter. Total 229. Build Web local aprobado |
| [Backend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/47026859524) y [Frontend CI](https://github.com/CarlosAM03/neuro-connect/actions/runs/47026859588) | Ambos success para `436f0dd`. Verificar el HEAD documental antes de integrar |
| `npm run audit:gate` | Salida 0. Tres paquetes de tooling asociados al solo aviso GHSA-ggr8-5vv4-36mx. El gate no elimina el riesgo residual ni sustituye su ratificación |
| S13 con fixture original y transporte interceptado | Dos rechazos controlados por referencia inexistente e interpretación contradictoria. La petición excluyó título y correo ficticio. Un intento simulado posterior se aceptó. Cero llamadas reales |
| Persistencia y recuperación ante fallo | E2E acredita `FAILED` con contenido nulo y ausencia de acceso delegado. Flutter acredita el aviso de intento fallido y disponibilidad de la interfaz. Son pruebas del candidato, no reconstrucción del cuerpo S13 |
| Beta anterior pública | Web, health y readiness respondieron 200. Preflight 204 para ambos orígenes, cabecera CORS solo para el dominio canónico |
| Neon en solo lectura | PostgreSQL 18.7 y cuatro migraciones finalizadas sin rollback. El candidato usa las mismas migraciones |

Los resultados reales de modelo se mantienen aparte de la regresión de producto. [Salida primaria y evaluación](../../../docs/evidence/final-web/MANIFIESTO.md)

## Contrato S04 desde de828ee9

| Comprobación | Resultado |
|---|---|
| Seis HTTP 200 simulados sobre el contrato anterior | PASS de reproducción. Dos frases naturales verdaderas del 75 % y una cifra inventada recibieron la misma causa |
| `npm test -- --runTestsByPath src/ai/groq-ai.provider.spec.ts --silent` | 33/33. S04, referencias oficiales, fechas, duración, incoherencia de tendencias, JSON inválido, cuerpo excluido de telemetría, cuotas y límite con 20 objetivos |
| `npm test -- --runTestsByPath test/benchmark-groq.spec.ts --silent` | 6/6. Transporte simulado en proceso hijo. Un intento S04, regla y contenido redactado en modo diagnóstico, bloqueo sin autorización, sin reserva, en producción y al combinar el diagnóstico con `--full` |
| `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npx prisma validate`, `npm run audit:gate` | PASS. El gate de seguridad conserva DEC-001 |
| `npm test -- --silent` | 113/113 en 8 suites |
| `npm run test:e2e` contra `neuroconnect_s04_contract_test` | 81/81 en 5 suites y cuatro migraciones. Disponibilidad, persistencia, permisos, revocación, reutilización, historial insuficiente y cuotas |
| Flutter Web `flutter analyze --no-pub` y `flutter test --no-pub` | Análisis limpio y 35/35 pruebas |
| `npx tsx test/benchmark-groq.ts --plan-s04` | Solo S04, 2 977 tokens estimados y reserva de 10 solicitudes y 60 000 tokens diarios. Sin red |

Los checks remotos se consultan por SHA en el [PR #8](https://github.com/CarlosAM03/neuro-connect/pull/8/checks). La muestra de una llamada sigue pendiente de autorización. La corrección no consumió cuota real. [Diagnóstico P0 y criterio S04](S04_CONTRATO.md)

## Evidencia histórica del candidato de828ee9

| Comprobación | Resultado |
|---|---|
| Reproducción sobre el adaptador anterior con fetch simulado | FAIL esperado. Rechazó HTTP 200 y `Progreso promedio: 10 %.` con el dato correcto en Analytics |
| `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npx prisma validate` | PASS |
| `npm test -- --silent` | PASS, 106/106 en 7 suites. Cifras oficiales, fechas, duraciones, cláusulas explícitas de métricas, controles de contenido, clasificación de salida, HTTP simulado y de loopback, timeout, cuota y telemetría |
| `npm run test:e2e` con `TEST_DATABASE_URL` apuntando a `neuroconnect_groq_continuation_test` | PASS, 81/81 en 5 suites. PostgreSQL Docker 18.7 y cuatro migraciones. Se comprueban cuentas anteriores y posteriores a la habilitación, aislamiento, expiración, delegación, revocación, persistencia, reuso, frecuencia y cuota compartida |
| Imagen backend candidata y arranque local contra `neuroconnect_groq_docker_test` | PASS. Groq deshabilitado, cuatro migraciones desde cero y `/api/v1/health/ready` con estado `ok` y BD accesible |
| `flutter analyze`, `flutter test` y `flutter build web --release` con el endpoint Render habitual | PASS, 35/35 y análisis limpio. Flutter 3.47.5. El gesto duplicado no repite la petición y un intento FAILED tiene un detalle propio |
| `npm run audit:gate` | PASS de política. Solo quedan las tres entradas del residual de Prisma asociado a DEC-001 |
| `npx tsx test/benchmark-groq.ts --plan`, `--sample` y `--full` sin autorización | El plan calculó 7 364 y 73 671 tokens estimados. Los modos con red salieron por bloqueo antes de invocar el proveedor |

La primera regresión del diagnóstico de timeout identificó una diferencia entre `DOMException` y `Error` en Jest. Se ajustó la detección para cubrir ambas representaciones y conservar `transport_error` para fallos de otro tipo. El build Web de la continuación tiene SHA-256 `6f4284b42bf6b7326ad167f18d3492d5dd360e86478b44301bbc05807e65b7ee` en `main.dart.js`. El artefacto contiene la URL de Render y no contiene los marcadores `AI_API_KEY`, `AI_GROQ_RPM`, `api.groq.com`, `DATABASE_URL` o `JWT_SECRET`.

Los resultados remotos del candidato se verifican por SHA en los [checks del PR #8](https://github.com/CarlosAM03/neuro-connect/pull/8/checks). Esta continuación consumió cero llamadas y cero tokens de Groq. El SHA anterior, los despliegues públicos ya verificados y sus respectivas pruebas se conservan como evidencia histórica.

Una lectura de plataforma en esta continuación confirmó Render Live en `5c7d556` y Vercel Ready en `aca6cd9`. El candidato permanece sin publicar en ambos servicios.

## Evidencia histórica del candidato 91eb512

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
