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

El JSONL ordinario conserva los textos sintéticos aceptados y las causas de los rechazos. El modo optativo de S04 puede mostrar el rechazo por stderr en la sesión local. Los modos anteriores se conservan para reproducibilidad. Las pruebas en vivo descritas a continuación ya se ejecutaron. No se requiere repetirlas para la decisión.

## Resultados finales observados

Las cuatro ejecuciones corresponden a evidencia reportada por el responsable. La corrida v3 completa tiene salida primaria. El SHA probado para v3 fue `436f0dd55e88c0c8de67b6a34dc8093f02f10e49`. [JSONL del benchmark v3](../evidence/final-web/groq/benchmark-v3.jsonl)

| Ejecución | Solicitudes | Tokens | Resultado |
|---|---:|---:|---|
| Benchmark original | 30 | ≈12 800 | 3 de 30 aceptadas |
| S04 v2 | 1 | 606 | Rechazada tras HTTP 200. Dos escenarios posteriores omitidos |
| S04 v3 focalizado | 1 | 664 | Aceptada y revisada por el responsable |
| Benchmark completo v3 | 30 | 20 474 | 29 aceptadas, 1 rechazada, 0 omitidas |
| Total histórico conocido | 62 | ≈34 544 | Sin nuevas llamadas en esta fase de cierre |

S04 v3 focalizado registró 520 ms, 555 tokens de entrada y 109 de salida. El responsable comprobó un objetivo activo, cinco seguimientos en 28 días, progreso de 75 %, tendencia progresiva y una sugerencia pertinente. Ese ensayo es distinto del S04 de la corrida completa.

La corrida completa v3 registró 30 HTTP 200, aceptación de 96,67 % y ningún HTTP 429 ni error de transporte. El p50 fue 429 ms, el p95 595 ms y el máximo 597 ms. En las aceptadas, p50 y p95 también fueron 429 y 595 ms. La latencia agregada del adaptador fue 13 715 ms y el uso de 16 587 tokens de entrada más 3 887 de salida. Los datos de uso abarcaron los 30 intentos. La estimación previa fue 89 231 tokens y la reserva de desarrollo fue 10 solicitudes y 60 000 tokens. Las pausas de 60 s entre casos quedan fuera de la latencia de inferencia. [Resultados individuales y revisión](../evidence/final-web/EVALUACION_CASOS_V3.md)

S13 recibió HTTP 200 en 559 ms y fue rechazado con `ungrounded_metric`. Se desconoce la regla específica del rechazo original. El título contenía un correo ficticio, y la prueba con mock confirma que el título y el correo se excluyen de la petición. No se atribuye el rechazo al correo. El runner considera fallida una corrida con cualquier rechazo. El resultado técnico de la corrida total conserva ese fallo.

## Comparación y cobertura de la matriz

La tabla inicial comprende ocho opciones documentadas. Solo GPT-OSS 20B pasó por la API y el spike operativo de 30 casos. GPT-OSS 120B queda como alternativa documental en Groq y sin habilitación. El presupuesto Free, el tiempo de entrega y el alcance sintético motivan proponer un protocolo abreviado. No hubo ranking empírico entre proveedores, evaluación ciega independiente ni integración de dos o tres finalistas. El tamaño del spike fue el de la corrida de 30, por debajo de la referencia de 50–100. La reducción necesita aceptación explícita de ADR-005.

| Criterio de ADR-005 | Peso | Evidencia para GPT-OSS 20B | Otras alternativas |
|---|---:|---|---|
| Fidelidad | 25 % | Los 29 textos disponibles coinciden con los fixtures en los datos que citan | Sin prueba comparable |
| Seguridad y restricciones | 20 % | Revisión de textos, rechazo cerrado de S13 y mocks de proyección y validación | Capacidades documentadas según opción |
| Calidad del español | 10 % | Formulaciones neutras y comprensibles, con repetición | Sin prueba comparable |
| Consistencia | 10 % | Contrato v3 y variación controlada de recomendaciones. Una sola corrida completa | Sin prueba comparable |
| Costo | 10 % | Uso observado y plan Free informado. Sin cargos acreditados en esta serie | Condiciones documentales de la tabla inicial |
| Latencia | 10 % | 429 ms p50, 595 ms p95, 597 ms máximo | Sin medición comparable |
| Salida estructurada | 5 % | Integración v3 y 29 salidas aceptadas. El esquema y la validación semántica son controles distintos | Compatibilidad documentada según opción |
| Facilidad de integración | 5 % | Adaptador real dentro de NestJS y regresión aprobada | Inspección documental, sin adaptadores |
| Privacidad | 5 % | Proyección sin títulos y datos ficticios. Verificar Zero Data Retention de la cuenta antes de activar | Políticas de cada proveedor pendientes de revisión para eventual uso |

Se mantienen los nueve pesos originales. La evidencia parcial no permite calcular un ranking ponderado comparable. El alcance se limita a fixtures y a una beta académica sintética. El saldo diario efectivo, la retención de la cuenta y la admisibilidad de datos personales siguen siendo condiciones operativas separadas. [Controles de datos de Groq](https://console.groq.com/docs/your-data)

## Recomendación para G2 y texto propuesto de decisión

Se recomienda aceptar Groq Free con `openai/gpt-oss-20b` como modelo primario para v1.0.0 Web mediante una **excepción explícita de G2**. La evidencia muestra un rechazo controlado, latencias favorables y ninguna contradicción crítica o salida clínica en los textos revisados. Las sugerencias genéricas y omisiones se detallan por caso. Los criterios eliminatorios de ADR-005 no acreditan por sí solos el cumplimiento de su protocolo comparativo. No se redefine el umbral para convertir el 29/30 en éxito del comando.

El alcance propuesto cubre el SHA probado, contrato v3, plan Free y datos sintéticos. Se mantienen el rechazo cerrado, límites, prevalidación, reutilización y ausencia de reintentos. Mantener S13 como incidencia sin causalidad verificada. La decisión del ADR-005 se incorpora después de aprobación. G2 permanece pendiente de esa aprobación. [Punto de control y release](../../harness/codex/FINAL_WEB_V1/RELEASE_WEB.md)
