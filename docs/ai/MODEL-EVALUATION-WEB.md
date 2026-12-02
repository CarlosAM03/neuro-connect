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

**Benchmark live `EXTERNAL_BLOCKED`.** Falta una credencial Groq Free en un entorno protegido y la confirmación del plan. La revisión documental no certifica el comportamiento del modelo.

Desde `backend`, ejecutar `npx tsx test/benchmark-groq.ts` con `GROQ_FREE_CONFIRMED=true` y `AI_API_KEY` inyectada en la sesión segura. La salida JSONL tiene texto sintético, tiempos y uso si Groq lo devuelve. Conservar respuestas separadas de la tabla anonimizada de puntuaciones. Medir por separado los códigos HTTP de cuota y fallos en la consola de Groq durante la corrida.
