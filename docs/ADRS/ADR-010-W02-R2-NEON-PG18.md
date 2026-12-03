# ADR-010 — W02-R2: Neon Free PostgreSQL 18 como persistencia de NeuroConnect

**Proyecto:** NeuroConnect v1.0.0 Web  
**Fecha:** 2026-12-02  
**Estado:** APROBADA OPERATIVAMENTE POR EL RESPONSABLE; IMPLEMENTACIÓN VERIFICADA PARCIALMENTE  
**Derivación:** ADR-009 / W02-R1 y su objetivo PostgreSQL 18.  
**Decisión:** sustituir **exclusivamente el proveedor gestionado Supabase Free por Neon Free**, manteniendo PostgreSQL 18, el modelo relacional original, NestJS, Prisma, autorización, reglas de negocio y alcance académico Web-only.

## Motivo
El intento de aprovisionamiento de Supabase quedó bloqueado por el cupo de proyectos Free de la cuenta y por autorización del conector; el usuario creó Neon en el workspace `Workspace` y solicitó expresamente conectar Neon, Render y Vercel. Se prohíben cambios en proyectos Supabase existentes y activación de planes de pago.

## Infraestructura real
- Neon organización `Workspace`, plan `free`, org `org-shy-bonus-70384064`.
- Neon proyecto `NeuroConnect`, id `misty-rain-57876464`, región `aws-us-east-2`; rama `production`, id `br-sweet-dream-bdenijky`.
- PostgreSQL **18.7**, comprobado con `SELECT current_setting('server_version')` desde el conector Neon.
- Base `neondb`; esquema `public`. PostgreSQL es accedido exclusivamente por NestJS/Prisma usando `DATABASE_URL` de servidor, no por Flutter Web ni Neon Auth ni Data API.
- Render Web Service Free `neuroconnect-api-academic` id `srv-dc7tktmq1p3s73elpmr0` en `My Workspace`, región Oregon, URL `https://neuroconnect-api-academic.onrender.com`. Autodeploy desactivado, rama `docs/w02-r1-postgresql18` hasta aprobación del PR final.
- Vercel proyecto Hobby `neuroconnect-academic-web`, id `prj_crTc02FHJ5wq21mmVbQFuvnEjhAz`, dominio reservado `neuroconnect-academic-web.vercel.app`; `API_BASE_URL` establecido para la compilación web apuntando a `https://neuroconnect-api-academic.onrender.com/api/v1`.

## Validaciones ejecutadas
- En Neon `public._prisma_migrations` consta la aplicación correcta de **4/4 migraciones originales**; ninguna revertida ni con error.
- Hay 7 tablas (incluida `_prisma_migrations`), 7 claves foráneas y 19 índices; cero usuarios precargados. No se alteró ninguna migración histórica.
- Render cambió `backend/Dockerfile` **solo el comando de arranque** a `npm run migrate:deploy && exec node dist/main.js`, para que la aplicación procese migraciones idempotentes antes de servir tráfico. Cambios de arquitectura/domino: ninguno.
- El despliegue Render `dep-dc7uk0ek1f9s73bauhb0`, commit `aca6cd929d53f2b3973166848ed01b9349d15306`, figuró `live` y registró `Nest application successfully started`. Registrar prueba HTTP externa de `/api/v1/health/ready` y E2E antes de afirmar backend 100% validado.
- En Render se configuraron de forma directa `DATABASE_URL`, `JWT_SECRET` aleatorio de 96 caracteres hexadecimales, `JWT_EXPIRES_IN=8h`, `CORS_ORIGINS=https://neuroconnect-academic-web.vercel.app`, `NODE_ENV=production`, `SWAGGER_ENABLED=false`, `AI_PREVIEW_ENABLED=false`, `AI_PROVIDER=mock`. **No copiar credenciales a Git ni reportes.**
- **IA generativa REAL PENDIENTE**: la rama actual rechaza provider distinto de mock; ruta POST summaries aún deshabilitada (HTTP 503); no presentar mock como LLM real.

## Alcance, restricciones y advertencias
- El docente requiere otras plataformas en el enunciado original, pero por decisión del responsable solo se entrega Web; conservar código Android/iOS sin certificar ejecutables ni conexión.
- Todos los datos de demostración serán sintéticos. Ninguna integración SaaS adicional ni servicio analítico separado.
- DEC-001 tiene aceptación temporal condicionada a que no existan riesgos nuevos no revisados y se hayan aplicado las mitigaciones.
- Mantener registro del SHA, pruebas unitarias/E2E, endpoint de readiness, flujo A→B→revocación, backend render, build Flutter Vercel, secretos en proveedor, IA Groq real con benchmark de 30 casos sintéticos antes de anunciar finalización.
- Si el plan Free suspende compute/servicios, volver a verificar readiness antes de la presentación; nunca pagar automáticamente.

## Estado de Vercel al abrir esta enmienda
El despliegue inicial `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo` se originó desde commit `aca6cd9` y compilación Flutter 3.47.5 con `API_BASE_URL` real. **No declarar listo hasta que el estado resulte READY y se ejecute smoke del sitio.** El proveedor marcó el target como `production` aunque se solicitó preview; registrar esa desviación y verificar el dominio público real. El frontend aún no incorpora el flujo IA real.
