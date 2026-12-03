# Continuación del PR #8

Este documento conserva el estado del contrato v2. S04 v3 fue aceptado en la ejecución focalizada y la corrida completa v3 obtuvo 29/30. Los resultados actuales y el registro de S13 constan en la [evaluación del modelo](../../../docs/ai/MODEL-EVALUATION-WEB.md). El diseño y el diagnóstico focalizado se conservan en [Diagnóstico S04](S04_CONTRATO.md).

## Primer benchmark real

El responsable informó 30 respuestas HTTP 200 de GPT-OSS 20B en Groq Free, sin facturación y con Zero Data Retention global habilitado. Se utilizaron exclusivamente fixtures sintéticos. Groq consumió aproximadamente 12 800 tokens, aunque la aplicación solo aceptó 3 respuestas (S01, S02 y S16). El p50 de 398 ms y p95 de 465 ms describen únicamente esas tres. El resultado fue **FAIL**. El proceso TypeScript se ejecutó sin Docker, PostgreSQL ni NestJS.

### Causa acreditada

En la base del PR `91eb512617ec5ed669479a127df8d0635c291e78`, el adaptador rechazaba cualquier dígito Unicode o signo de porcentaje después de recibir y decodificar el JSON. Se añadió una regresión que inyectó HTTP 200, el modelo esperado, `finish_reason=stop` y `{"summary":"Progreso promedio: 10 %."}` con 10 % exacto en el contexto. Antes de cambiar el adaptador, la única prueba seleccionada falló con el 503 genérico. La prueba acepta esa cifra al validarla contra su métrica oficial en el candidato.

Coincide con el patrón de los tres casos sin progreso positivo aceptados y los 27 restantes rechazados. Los cuerpos originales no están disponibles para atribuir individualmente cada rechazo. La nueva telemetría permitirá observar las causas por separado.

## Correcciones

- `summary-narrative.ts` distingue hechos deterministas y narrativa. Una referencia como `[[goal.1.progress]]` se convierte en una frase con valor oficial. Si incluye un valor declarado, debe coincidir con el de Analytics. También se admite una cláusula explícita con su cifra correcta, como «El progreso promedio es del 10 por ciento» cuando el valor oficial es 10 %. Fechas del periodo y duraciones provienen del contexto correspondiente. Los valores sin anclaje, enlaces, identificadores evidentes, código, instrucciones maliciosas y contenido clínico se rechazan mediante controles estructurales y reglas acotadas.
- `groq-ai.provider.ts` conserva una única petición HTTPS por generación. Registra motivos, códigos HTTP, tiempo agregado, tokens cuando Groq informa uso y cabeceras numéricas seleccionadas. Incluye los HTTP 200 rechazados. Nunca incluye cabeceras de autorización, texto rechazado ni el cuerpo de la petición en el registro. Un timeout, 408, 429 o 5xx ambiguo no se reintenta.
- `ai-summary.service.ts` abre la disponibilidad a toda sesión autenticada mediante la configuración global. Antes de un envío exige confirmación sintética por petición, valida historial de Analytics, reutiliza una fila COMPLETED del mismo propietario con idéntica proyección y día UTC de corte, y serializa la admisión por propietario. Si ninguno de los objetivos incluidos tiene historial suficiente según Analytics, guarda un reporte determinista rotulado «sin IA», con proveedor `deterministic` y modelo nulo.
- El presupuesto compartido se calcula con las reservas en `AISummary` y un lock transaccional de PostgreSQL. Cuenta intentos PENDING, COMPLETED y FAILED de Groq. Los defaults son una solicitud por minuto y 25 por ventana de 24 h, configurables con `AI_GROQ_RPM` y `AI_GROQ_RPD`. Se comprueban también 8 000 tokens estimados por minuto y 140 000 por 24 h, con un máximo estimado de 6 000 por solicitud. El adaptador respeta la pausa indicada por HTTP 429 y preserva las últimas diez solicitudes diarias informadas por el proveedor. La cabecera de tokens restantes describe el minuto; el saldo diario efectivo se comprueba en la consola antes de cualquier benchmark.
- Si un resultado de Groq incumple el contrato de contenido, se registra `FAILED` sin texto. El POST devuelve la representación existente del intento con HTTP 201 y el módulo permanece disponible. Los problemas de transporte se informan como indisponibilidad puntual y los límites como HTTP 429. Flutter distingue el intento fallido y rotula los reportes deterministas. Las consultas delegadas conservan los permisos y aceptan únicamente `COMPLETED`.

## Consumo y aceptación

Esta continuación realiza **0 solicitudes y 0 consumo nuevo de Groq**. El runner requiere modo y autorización explícitos, confirma el plan y exige saldos diarios de la cuenta obtenidos fuera del repositorio. La muestra propone S04 (progreso), S09 (100 % completado) y S12 (título adversarial sintético). El modo de estimación no establece conexión con Groq. [Protocolo y comandos](../../../docs/ai/MODEL-EVALUATION-WEB.md).

El saldo efectivo actual de Groq está pendiente de comprobar tras los aproximadamente 12 800 tokens reportados. El plan local calculó 7 364 tokens estimados para la muestra y 73 671 para los 30 casos. El saldo mínimo de entrada es de 13 solicitudes y 67 364 tokens diarios para la muestra, incluidos 10 y 60 000 reservados para evidencia pública. Para los 30 casos se requieren al menos 40 solicitudes y 133 671 tokens diarios bajo la misma estimación. La muestra termina ante su primer fallo o límite y tiene un techo fijo de tres solicitudes sin reintentos. El benchmark completo requiere otra autorización y evaluación humana de fidelidad y seguridad. [Cuota Free publicada y cabeceras](https://console.groq.com/docs/rate-limits)

## Riesgos restantes

- Las referencias numéricas se verifican contra Analytics. Las reglas de texto libre detectan patrones específicos; la fidelidad cualitativa y la ausencia de inferencias clínicas necesitan revisión ciega de resultados reales.
- El servidor aplica el presupuesto de esta aplicación y registra cabeceras en memoria. Debe contrastarse con otras cargas que compartan el proyecto Groq y con los límites efectivos del plan.
- W06 conserva pruebas y demostraciones sintéticas. La confirmación declara el tipo de datos, y la minimización acota el payload. El servidor carece de una certificación independiente de que el historial sea ficticio. El uso de datos reales requiere una política aprobada y consentimiento informado específico.
- El gate DEC-001 se limita al residual de Prisma ya documentado. El presupuesto para realizar nuevos envíos reales, despliegues y smoke público requiere autorización.

El PR #8 continúa siendo el único vehículo de integración. La evidencia pública del candidato queda pendiente. Android e iOS no se generaron, no se probaron y no se conectaron al backend.
