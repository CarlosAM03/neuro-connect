# Handoff de revisión y publicación Web

## Reanudación

La rama de trabajo es `sprint/final-web-v1-2026-12-02` y la rama base del PR es `docs/w02-r1-postgresql18`. Usar [progreso](PROGRESO.md), [matriz](MATRIZ_ALCANCE.md) y [pruebas](TESTS.md) para identificar el siguiente gate. El arnés recibido se conserva localmente.

## Acciones del responsable

1. Revisar la corrección del PR #8 y autorizar explícitamente la muestra de hasta tres llamadas. Confirmar plan Groq Free sin facturación y Zero Data Retention, comprobar los saldos efectivos e inyectar `AI_API_KEY` en la sesión protegida. Ejecutar `--plan` primero y conservar el margen reservado. [Protocolo de la muestra](../../../docs/ai/MODEL-EVALUATION-WEB.md)
2. Tras una muestra satisfactoria, revisar consumo, causas y saldo. Autorizar por separado los 30 escenarios y aprobar fidelidad, carácter no clínico, estabilidad, tiempos y cuotas. Revisar los checks del PR y DEC-001 para la demo sintética. Mantener la beta anterior hasta que el responsable apruebe los gates y el despliegue.
3. Tras revisión, registrar el SHA aprobado y los IDs previos de Render y Vercel. Conservar los servicios Free/Hobby, la base Neon PG18 y el auto-deploy de Render desactivado. Para un primer despliegue con generación apagada utilizar `AI_PROVIDER=disabled`. La configuración histórica `AI_PROVIDER=mock` también queda inactiva en producción.
4. En la ventana autorizada introducir en Render el secreto `AI_API_KEY` y configurar `AI_PROVIDER=groq`, `AI_MODEL=openai/gpt-oss-20b` y los límites `AI_GROQ_RPM`/`AI_GROQ_RPD` contrastados con el saldo efectivo. Mantener `DATABASE_URL`, `JWT_SECRET` y CORS. Todas las cuentas autenticadas tienen la misma disponibilidad, y cada generación exige confirmación sintética en esta beta. Verificar health y readiness del backend antes de publicar Vercel desde el mismo SHA con su `API_BASE_URL` existente. Una edición de variables Render puede iniciar un deploy.
5. Confirmar Render Live y Vercel Ready con el SHA autorizado. Probar HTTPS, CORS permitido y denegado, sesión, carga tras arranque en frío y recarga del detalle. Registrar desde Web dos cuentas ficticias. Con A, crear un objetivo y registrar suficientes check-ins para que Analytics marque su historial como suficiente. Generar el resumen real, confirmar proveedor y modelo en persistencia y recuperar el texto tras recargar. Con B, abrir objetivos propios y validar lectura de objetivos/progreso de A. Confirmar denegación de resumen, conceder, leer, revocar y volver a comprobar la denegación. Registrar evidencia de auditoría, conteos de los fixtures, modelo y estado. Ocultar identificadores, credenciales y datos personales.
6. Si falla un gate público, desactivar IA con `AI_PROVIDER=disabled` y revisar el despliegue. Si el problema afecta al resto de la beta, aplicar el rollback aprobado de Render/Vercel a los IDs anteriores. Para un rollback a la base pre-IA, recuperar también su configuración compatible (`AI_PROVIDER=mock`). La cadena de migraciones permanece en cuatro y el rollback de aplicación no debe restaurar datos.

## Evidencia apta para entregar

Guardar capturas nuevas con cuentas y títulos ficticios. Mantener fuera del PR las capturas históricas con correos o datos reales. Usar los logs de CI y resultados agregados de SQL. Completar G7/G8 antes de cerrar el reporte académico. Android e iOS no se generaron, no se probaron y no se conectaron al backend en esta entrega.
