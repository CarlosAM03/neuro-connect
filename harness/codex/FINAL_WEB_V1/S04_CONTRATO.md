# Diagnóstico S04 y contrato interno de salida

## Resultado posterior v3

El responsable ejecutó S04 focalizado sobre `436f0dd` y lo aprobó técnica y cualitativamente. HTTP 200 en 520 ms, 555 tokens de entrada y 109 de salida, 664 en total. Un objetivo activo, cinco seguimientos en 28 días, 75 % y tendencia progresiva. La sugerencia fue pertinente y no clínica. El siguiente benchmark completo registró 29/30, con rechazo controlado de S13. Esta sección sustituye la autorización de S04 prevista en el plan histórico inferior. No volver a ejecutar S04. [Resultados y decisión pendiente](../../../docs/ai/MODEL-EVALUATION-WEB.md)

## Segunda ejecución real, informada por el responsable

La muestra del candidato `de828ee9` se detuvo en S04. Se observó un HTTP 200 en 677 ms, rechazado con `ungrounded_metric`. Groq contabilizó 408 tokens de entrada y 198 de salida, 606 en total. Se realizó una solicitud y se omitieron S09 y S12. Quedaban 999 solicitudes de un límite de 1 000 y 7 092 tokens en la ventana de 8 000 tokens por minuto. La ventana reportada no acredita el saldo diario de una futura ejecución. El cuerpo rechazado se desconoce.

## P0. Reproducción sin red

S04 tiene progreso y promedio del 75 %, cinco seguimientos, un objetivo activo y tendencia progresiva. Se simularon seis HTTP 200 sobre el adaptador anterior con el mismo contexto. Las seis comprobaciones reprodujeron el comportamiento esperado.

| Texto simulado | Decisión de v2 | Contraste con S04 |
|---|---|---|
| `[[goal.1.progress]]` | Aceptado | Referencia al 75 % |
| «Progreso promedio: 75 %.» | Aceptado | Cifra oficial |
| «El progreso promedio es del 75 por ciento.» | Aceptado | Cifra oficial |
| «El objetivo lleva un avance del 75 %.» | `ungrounded_metric` | Falso positivo reproducido |
| «Con un 75 % de avance, el objetivo sigue progresando.» | `ungrounded_metric` | Falso positivo reproducido |
| «El objetivo lleva un avance del 99 %.» | `ungrounded_metric` | Cifra inventada |

El código real del segundo intento agrupaba esas decisiones. El experimento acredita la ambigüedad del validador y no identifica cuál condición produjo el rechazo real.

## P1. Contrato v3

Groq selecciona referencias, un foco de interpretación con evidencia y una recomendación general. La respuesta interna del proveedor tiene esta forma.

```json
{
  "metricRefs": ["g1.p", "checkInsLast28Days"],
  "interpretation": { "kind": "PROGRESSING", "evidence": "g1.t" },
  "recommendation": "CONTINUE_TRACKING"
}
```

NestJS inserta las cifras y redacta el reporte con frases en español. Las claves se validan contra el catálogo de la solicitud. También se verifica que la evidencia respalde la interpretación. En S04, una selección `DECLINING` sobre `g1.t` incumple esa regla aunque el JSON cumpla el esquema. Un objetivo con historial insuficiente no ofrece una clave de tendencia. Estados, fechas, duraciones y cifras provienen de Analytics o del periodo del servidor.

La elección de qué explicar y qué sugerir proviene del modelo. La redacción final se limita a formulaciones del servidor. Esta decisión reduce la libertad estilística y permite verificar la fidelidad de cada afirmación seleccionada sin una segunda llamada. La utilidad y la selección de los hechos siguen sujetas a evaluación. El catálogo compacto mantiene los 20 objetivos y el presupuesto máximo existente. El contrato HTTP, los datos persistidos y los permisos permanecen compatibles. `web-v1-metrics-3` separa la reutilización de resultados nuevos del historial anterior. [ADR-005](../../../docs/ADRS/ADR-005-INTEGRACION-IA-V1.md) · [Structured Outputs de Groq](https://console.groq.com/docs/structured-outputs)

## P3. Una única solicitud después de autorización

Desde `backend`, `npx tsx test/benchmark-groq.ts --plan-s04` calcula el presupuesto sin red. Se estiman **2 977 tokens** para S04. El saldo mínimo es de **11 solicitudes y 62 977 tokens diarios**, incluidos 10 y 60 000 reservados para evidencia pública. Confirmar el saldo efectivo y una ventana de tokens disponible antes de la ejecución.

Una vez autorizada esa llamada, confirmar el plan Free, inyectar `AI_API_KEY` por un canal seguro y configurar `GROQ_S04_AUTHORIZED=true`, `GROQ_FREE_CONFIRMED=true`, `GROQ_PRECHECK_REMAINING_REQUESTS` y `GROQ_PRECHECK_REMAINING_DAILY_TOKENS` con los saldos comprobados. Ejecutar:

```text
npx tsx test/benchmark-groq.ts --s04 --diagnostic
```

Se permite un único envío sin reintentos. Si Groq devuelve un contenido rechazado, solo este modo emite la respuesta del fixture y la regla exacta por stderr, con redacción de la credencial y un máximo de 8 192 caracteres. No incluye cabeceras ni razonamiento interno. Mantener la salida en la sesión local protegida. El diagnóstico está fuera de `src` y del artefacto Docker, queda apagado por defecto y se bloquea con `NODE_ENV=production` y en los modos de tres o 30 casos. La producción registra únicamente agregados.

Para aceptar la prueba focalizada, revisar que el resumen destaque el 75 % y la tendencia progresiva de S04, además de una sugerencia general pertinente. Un HTTP 200 o una selección válida que omita esos hechos no acredita la utilidad de este caso.

Esta corrección realizó cero llamadas reales. Si S04 falla, conservar la regla y el resultado antes de decidir otra ejecución. G2 sigue abierto y cualquier muestra adicional, benchmark completo o despliegue requiere autorización.
