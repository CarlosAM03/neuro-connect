# Seguimiento del cierre Web

Base verificada en GitHub `01768122aed46fbd01b17ad7675a23028a15ce8c` (`docs/w02-r1-postgresql18`). Conserva C2 `d2d7453` (19 commits sobre main), ADR-009/010 y Dockerfile con migración al arranque. Trabajo en `sprint/final-web-v1-2026-12-02`.

| Patch | Estado |
|---|---|
| P00 | PASS. Base confirmada, hashes del paquete 9/9 y CI histórico verificado |
| P01 | Comparativa y 30 escenarios listos. Benchmark real `EXTERNAL_BLOCKED` |
| P02 | Adaptador Groq y verificación con transporte de prueba |
| P03 | Persistencia y ciclo de estados probados en PG18 aislado |
| P04 | Proyección de métricas, seguridad de salida y corrección del aviso nuevo verificados |
| P05 | Generación, manejo de errores e historial Flutter probados localmente |
| P06 | Permisos, expiración, revocación y auditoría probados en PG18 aislado |
| P07 | Regresión local PASS. Consultar CI del candidato por SHA |
| P08 | Handoff de publicación listo. Deploy del candidato `BLOCKED` por revisión y benchmark |
| P09 | Matriz, informe y borrador listos para revisar. Smoke público final `NOT_RUN` |

Reanudar desde el último `git log --oneline`, contrastar los gates en `MATRIZ_ALCANCE.md` y ejecutar la siguiente prueba en una BD `*_test`. Los resultados históricos de C2 corresponden a PG16 y se conservan en `docs/evidence/avance2/`.

## Continuación desde 91eb512

El PR #8 permanece como rama de integración. El primer benchmark real falló con 3 de 30 respuestas aceptadas y unas 12 800 unidades de consumo reportadas. La continuación corrige falsos positivos, añade controles de cuota y valida el acceso general sin UUID configurados. La muestra real, el benchmark completo y la publicación siguen condicionados a autorización. [Incidencia, corrección y riesgos](CONTINUACION_GROQ.md)

## Seguimiento desde de828ee9

La muestra autorizada se detuvo en S04, con un HTTP 200 rechazado y 606 tokens. P0 reprodujo falsos positivos con la métrica oficial. P1 sustituyó la validación de prosa por una selección con evidencia verificable. P2 comprueba el contrato y el diagnóstico con transporte simulado. P3 está preparado para una única llamada S04 y sigue pendiente de autorización. [Evidencias y comando](S04_CONTRATO.md)

## P10–P16. Cierre y release

| Etapa | Estado |
|---|---|
| P10 | S04 aprobado por el responsable. Bench 29/30, salida primaria archivada y 29 textos cotejados. Excepción G2 recomendada |
| P11 | Aplicación congelada en `436f0dd`, 229 pruebas y CI aprobado. Auditoría DEC-001 y referencias de recuperación verificadas. Falta aprobación consolidada |
| P12 | Procedimiento, SHA y recuperación preparados. Merge, configuración y despliegue pendientes |
| P13 | Recorrido público A/B y consultas de solo lectura preparados. Sin ejecución |
| P14 | Carpeta de evidencias disponible con JSONL, evaluación, mock y manifiesto. Capturas nuevas pendientes |
| P15 | Informe y borrador académico consolidados con resultados acreditados. Decisión formal ADR-005 y sección pública pendientes |
| P16 | Handoff y matriz actualizados. G2, G7 y G8 abiertos |
