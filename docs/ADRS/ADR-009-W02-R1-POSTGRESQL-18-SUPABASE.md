# ADR-009 — Enmienda W02-R1: PostgreSQL 18 como objetivo de persistencia

**Proyecto:** NeuroConnect v1.0.0 Web  
**Fecha de aprobación:** 2 de diciembre de 2026  
**Estado:** APROBADA por el responsable del proyecto en conversación  
**Referencia:** W02-R1; sustituye únicamente la **versión del motor PostgreSQL 16** de ADR-001, ADR-003, ADR-006 y ADR-007, sin revocar las demás decisiones.  
**Contexto académico:** beta Web con datos exclusivamente sintéticos, infraestructura de costo $0.

## Decisión vinculante

1. **PostgreSQL 18 es la versión objetivo** del proyecto NeuroConnect v1.0.0 Web.
2. **Supabase Free es el proveedor preferido** como PostgreSQL administrado; el proyecto será nuevo, dedicado e independiente de otras aplicaciones.
3. Se autoriza su uso solo si **Supabase proporciona PostgreSQL 18 en el plan gratuito** y la instancia puede verificarse directamente mediante `SHOW server_version;` / `SELECT version();`.
4. Se conservará **NestJS + Prisma** como único acceso aplicativo a PostgreSQL; Flutter no usará Supabase Auth, Data API ni SDK, ni se expondrán credenciales de PostgreSQL al cliente. Se mantienen las decisiones de dominio, ownership, historiales, auditoría y permisos existentes.
5. **No se autoriza sustituir silenciosamente PostgreSQL 18 por 16, 17 u otra versión**. Si Supabase Free no ofrece 18, se registra `EXTERNAL_BLOCKED` y se solicita al responsable elegir proveedor o versión alternativa. Se permite investigar sin mutar recursos.
6. No se actualiza de forma automática la versión mayor de Prisma. El equipo ejecutará migraciones históricas, consultas, regresión E2E, controles de seguridad y respaldo/restauración en una **base nueva**, antes de declarar compatibilidad.
7. No se alterarán los archivos de migración ya ejecutados ni se recrearán las migraciones de cero únicamente por pasar a PostgreSQL 18. Cualquier incompatibilidad debe justificarse y corregirse con una nueva migración controlada, sujeta a revisión.
8. No se permiten compras, upgrades de plan, trials de pago ni modificaciones de bases existentes.

## Alcance exacto de la enmienda

Esta enmienda sustituye las ocurrencias normativas de `PostgreSQL 16` en los ADR anteriores **solo en lo relativo a la versión objetivo futura**. Los documentos anteriores permanecen intactos como registro histórico. Las referencias históricas a evidencias locales de PG16 siguen siendo veraces y no se reetiquetarán como pruebas PG18.

La versión de PostgreSQL **no es una regla de negocio**. El esquema físico y conceptual, Prisma, los módulos de NestJS, AnalyticsService, AISummary, permisos y el alcance Flutter Web no cambian por esta decisión.

## Comprobaciones obligatorias para Codex

- Verificar con fuentes actuales qué versiones ofrece efectivamente Supabase Free para proyectos nuevos; la operación `create_project` del conector disponible no permite especificar la versión de PostgreSQL.
- Verificar la organización destinataria y costo $0 antes de crear recursos; no reutilizar proyectos activos o pausados de otros trabajos.
- En la instancia nueva: ejecutar `SHOW server_version;`, registrar resultado, región, proveedor y fecha de verificación; no exponer credenciales.
- Revisar `backend/prisma/schema.prisma`, `backend/prisma/migrations` y configuración de Prisma 6.x; ejecutar `prisma migrate deploy` en la BD dedicada y confirmar integridad.
- Ejecutar pruebas unitarias, E2E reales con PG18, prueba de revocación de permisos, generación y persistencia de resúmenes IA, backup/restore sobre entorno auxiliar, y documentar resultados.
- Si no es posible verificar PG18 o falla alguna prueba crítica, **no declarar G6/G7 aprobado**; continuar el desarrollo independiente y registrar bloqueo.

## Estado al formalizar

- Aprobación W02-R1: **confirmada**.
- Disponibilidad de PostgreSQL 18 en Supabase Free: **no verificada**.
- Proyecto NeuroConnect Supabase: **no creado**.
- Compatibilidad efectiva de las cuatro migraciones y pruebas E2E sobre PG18: **pendiente de ejecución**.
- Aprobaciones W01, W03–W08: sin cambios.
- La restricción Web-only sigue vigente: Android/iOS no forman parte de la aceptación y no se certifican builds ni conexión nativa.

## Fuentes técnicas para verificación

- Prisma ORM v6, versiones de bases soportadas: https://www.prisma.io/docs/orm/v6/reference/supported-databases
- Supabase, revisión de versión: https://supabase.com/docs/guides/database/postgres/which-version-of-postgres
- Supabase, conexiones seguras: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase, actualización de versión: https://supabase.com/docs/guides/platform/upgrading

**No confundir** “Prisma soporta PostgreSQL 18” con “Supabase Free ya permite crear una instancia PostgreSQL 18”. Esta última afirmación requiere comprobación directa del proveedor.
