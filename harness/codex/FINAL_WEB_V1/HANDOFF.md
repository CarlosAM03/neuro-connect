# Handoff de revisión y publicación Web

## Reanudación

La rama de trabajo es `sprint/final-web-v1-2026-12-02` y la rama base del PR es `docs/w02-r1-postgresql18`. Usar [progreso](PROGRESO.md), [matriz](MATRIZ_ALCANCE.md) y [pruebas](TESTS.md) para identificar el siguiente gate. El arnés recibido se conserva localmente.

## Acciones del responsable

1. Confirmar que el proyecto Groq permanece en Free y configurar una credencial mediante el gestor de secretos de una sesión protegida de pruebas. Usar `AI_API_KEY` y confirmar `GROQ_FREE_CONFIRMED=true` para ejecutar los 30 casos sintéticos de [la evaluación](../../../docs/ai/MODEL-EVALUATION-WEB.md). Aprobar fidelidad, carácter no clínico, estabilidad, tiempos y cuotas. Si falla el candidato, decidir el reemplazo mediante ADR-005.
2. Revisar el PR, sus checks y DEC-001. Su aceptación sigue condicionada a la demo académica sintética. Mantener el despliegue actual hasta aprobar los gates locales y el benchmark.
3. Tras revisión, registrar el SHA aprobado y los IDs previos de Render y Vercel. Conservar los servicios Free/Hobby, la base Neon PG18 y el auto-deploy de Render desactivado. Para un primer despliegue con generación apagada utilizar `AI_PROVIDER=disabled`. La configuración histórica `AI_PROVIDER=mock` también queda inactiva en producción.
4. Tras aprobar el benchmark, registrar por Web las dos cuentas ficticias del recorrido que se haya autorizado. Introducir en Render únicamente los UUID de esos fixtures mediante `AI_SYNTHETIC_OWNER_IDS`, el secreto `AI_API_KEY`, `AI_PROVIDER=groq` y `AI_MODEL=openai/gpt-oss-20b`. Reutilizar `DATABASE_URL`, `JWT_SECRET` y el CORS vigentes. Compilar Vercel desde el SHA aprobado con su `API_BASE_URL` existente. Una edición de variables Render puede iniciar un deploy, por lo que la activación debe formar parte de la ventana aprobada.
5. Confirmar Render Live y Vercel Ready con el SHA autorizado. Probar HTTPS, health, readiness, CORS permitido y denegado, inicio de sesión, carga tras arranque en frío y recarga del detalle desde enlace. Generar un resumen sintético, confirmar que persiste y comprobar que se conserva el historial al recargar. Con B, abrir objetivos propios y validar lectura de objetivos/progreso de A; confirmar denegación de resumen, conceder, leer, revocar y volver a comprobar la denegación. Registrar evidencia de auditoría y solo conteos de prueba, modelo y estado sin identificadores ni secretos.
6. Si falla un gate público, desactivar IA con `AI_PROVIDER=disabled` y revisar el despliegue. Si el problema afecta al resto de la beta, aplicar el rollback aprobado de Render/Vercel a los IDs anteriores. Para un rollback a la base pre-IA, recuperar también su configuración compatible (`AI_PROVIDER=mock`). La cadena de migraciones permanece en cuatro y el rollback de aplicación no debe restaurar datos.

## Evidencia apta para entregar

Guardar capturas nuevas con cuentas y títulos ficticios. Mantener fuera del PR las capturas históricas con correos o datos reales. Usar los logs de CI y resultados agregados de SQL. Completar G7/G8 antes de cerrar el reporte académico. Android e iOS no se generaron, no se probaron y no se conectaron al backend en esta entrega.
