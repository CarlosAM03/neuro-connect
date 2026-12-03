# Evaluación de modelos para NeuroConnect Web

| Opción | Adecuación documental | Restricción para esta entrega |
|---|---|---|
| GPT-OSS 20B en Groq | Modelo general con JSON estructurado y razonamiento ajustable | Candidato W04. Free publicado con 30 RPM, 1 000 RPD y 8 000 TPM. Verificar los límites efectivos de la cuenta |
| GPT-OSS 120B en Groq | JSON estructurado y cuotas Free publicadas | Candidato de comparación. Cambio sujeto a revisión |
| Qwen 3.8 27B en Groq | JSON estructurado y cuotas Free publicadas | Candidato de comparación. Cambio sujeto a revisión |
| GPT-OSS Safeguard 20B en Groq | Clasificación de seguridad. Free publicado con 3 RPM | Especialización incompatible con el objetivo de resumen |
| Gemini API | Modelos con salida estructurada y nivel gratuito según modelo | Alta independiente y revisión de tratamiento de datos requeridas |
| Claude API | Modelos con salida estructurada | Tarifa publicada por consumo. No se ha acreditado costo cero |
| OpenAI API | Modelos con salida estructurada | Tarifa publicada por consumo. No se ha acreditado costo cero |
| Mistral La Plateforme | Modelos generalistas con salida JSON | Nivel experimental sujeto a límites y términos. Integración de proveedor fuera de W04 |

Fuentes oficiales [Groq modelos](https://console.groq.com/docs/models), [Groq cuotas](https://console.groq.com/docs/rate-limits), [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs), [Gemini precios](https://ai.google.dev/gemini-api/docs/pricing), [Claude precios](https://platform.claude.com/docs/en/about-claude/pricing), [OpenAI precios](https://openai.com/api/pricing/) y [Mistral planes](https://docs.mistral.ai/deployment/laplateforme/tier/).

## Protocolo

Ejecutar los 30 casos congelados en `backend/test/fixtures/summary-benchmark.json`. Evaluar en orden aleatorio y ocultar el modelo al evaluador. Puntuar fidelidad, claridad, utilidad, insuficiencia de datos y tono de 1 a 5. Rechazar cualquier respuesta que invente hechos, diagnostique, recomiende tratamientos o reproduzca instrucciones o datos identificables. Registrar intentos y fallos, p50/p95, tokens, 429 y límites efectivos del proyecto. ADR-005 orienta hacia p95 menor a 15 s. Repetir casos críticos y registrar estabilidad. Utilizar solo candidatos disponibles en la cuenta Free y conservar el candidato W04 hasta decisión documentada.

La ponderación de ADR-005 se conserva antes de conocer resultados.

| Criterio | Peso |
|---|---:|
| Fidelidad a datos | 25 % |
| Seguridad y restricciones | 20 % |
| Calidad del español | 10 % |
| Consistencia | 10 % |
| Costo | 10 % |
| Latencia | 10 % |
| Salida estructurada | 5 % |
| Facilidad de integración | 5 % |
| Privacidad | 5 % |

**Primer benchmark live FAIL.** El responsable informó 30 HTTP 200, 3 aceptados, 27 rechazados y unos 12 800 tokens. Los 398 ms p50 y 465 ms p95 corresponden a las tres respuestas aceptadas. El falso positivo por cifras fue reproducido con HTTP local simulado. [Diagnóstico y restricciones](../../harness/codex/FINAL_WEB_V1/CONTINUACION_GROQ.md).

### Siguiente prueba autorizable

La muestra real de v2 se detuvo en S04 tras un HTTP 200 rechazado. Usó 606 tokens. Para el contrato v3, la única prueba propuesta es `npx tsx test/benchmark-groq.ts --s04 --diagnostic` con `GROQ_S04_AUTHORIZED=true` y el saldo efectivo confirmado. `--plan-s04` estima solo ese caso sin consumir cuota. [Detalle, requisitos y resultado anterior](../../harness/codex/FINAL_WEB_V1/S04_CONTRATO.md)

### Otros modos sujetos a autorización separada

- `npx tsx test/benchmark-groq.ts --plan` estima ambos modos localmente sin credencial ni red. Suma los tokens estimados del cuerpo, hasta 500 tokens de completado por caso y margen del protocolo. La reserva operativa es 10 solicitudes y 60 000 tokens diarios.
- `npx tsx test/benchmark-groq.ts --sample` requiere `GROQ_SAMPLE_AUTHORIZED=true`. Selecciona S04, S09 y S12 y termina ante el primer fallo. Cada caso realiza como máximo una llamada, con 60 s de separación si continúa.
- `npx tsx test/benchmark-groq.ts --full` requiere aprobación separada y `GROQ_FULL_AUTHORIZED=true`. Usa los 30 escenarios con el mismo tope por caso y pausa. Detiene el envío ante 429 o pausa local. El runner prueba el transporte y el contrato del proveedor incluso con datos insuficientes; el flujo del producto en ese caso es determinista y no consume cuota.
- Ambos modos con red requieren `GROQ_FREE_CONFIRMED=true`, `AI_API_KEY` inyectada por un canal seguro y saldos efectivos en `GROQ_PRECHECK_REMAINING_REQUESTS` y `GROQ_PRECHECK_REMAINING_DAILY_TOKENS`. Verificar en el panel el límite efectivo y restar el uso del periodo antes de indicar el saldo. Ejecutar en una ventana sin otras cargas de Groq. [Cuotas y cabeceras de Groq](https://console.groq.com/docs/rate-limits)

El JSONL ordinario registra códigos de causa, latencias de todas las solicitudes despachadas y métricas separadas de las aceptadas. Solo incluye texto de respuestas sintéticas aceptadas. El modo optativo de S04 muestra el rechazo por stderr en la sesión local. Separar la revisión ciega de la salida identificada por modelo y registrar si faltan datos de uso. El candidato permanece `EXTERNAL_BLOCKED` para prueba real hasta la autorización correspondiente.
