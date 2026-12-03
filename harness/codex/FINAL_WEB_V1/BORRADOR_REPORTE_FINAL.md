# NeuroConnect v1.0.0 Web

## Resumen

NeuroConnect organiza objetivos personales y registros de seguimiento. Ofrece indicadores descriptivos, reportes informativos y acceso delegado configurable. El candidato Web conserva los datos en PostgreSQL 18 y usa IA generativa para seleccionar qué evidencias explicar y qué sugerencia general mostrar. La corrida completa del contrato v3 aceptó 29 de 30 resultados sintéticos. La selección del modelo se recomienda por excepción para una beta académica. La publicación y el recorrido productivo están pendientes de autorización.

## Planteamiento del problema

Cuando objetivos, avances y observaciones se dispersan entre notas y calendarios, resulta difícil reconstruir el historial y compartir únicamente información necesaria con una persona de apoyo. El anteproyecto propone reunir el seguimiento en una plataforma centrada en la autonomía del usuario. La autorización debe mantenerse vigente incluso cuando exista acceso previo a un enlace. El reporte debe ser comprensible sin transformar indicadores de seguimiento en inferencias clínicas.

## Objetivos

El objetivo general es verificar una plataforma Web que permita registrar objetivos, analizar su avance y compartir información de forma selectiva. Los objetivos específicos son conservar el historial de progreso, calcular métricas reproducibles, producir reportes respaldados por esas métricas, aplicar permisos revocables y documentar la seguridad y el funcionamiento mediante pruebas repetibles.

## Fundamentos teóricos

El establecimiento de objetivos y el autorregistro proporcionan una base para observar avances y ajustar decisiones. Los indicadores descriptivos resumen la información disponible y la clasificación por reglas distingue comportamientos en el tiempo. El acceso delegado sigue el principio de conceder solo los permisos solicitados por el propietario. En sistemas generativos, la conformidad del JSON y la fidelidad factual requieren controles distintos. Un esquema verifica forma y tipos. Una validación semántica debe comprobar que la evidencia respalde la afirmación elegida. [Marco de integración ADR-005](../../../docs/ADRS/ADR-005-INTEGRACION-IA-V1.md) · [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)

## Arquitectura

Flutter Web consume una API REST de NestJS mediante HTTPS. El monolito modular contiene autenticación, objetivos, seguimiento, analítica, resúmenes y red de apoyo. Prisma accede a PostgreSQL. La llamada a Groq parte del backend a través de un proveedor acotado. El cliente recibe el reporte y la representación pública de su estado.

```mermaid
flowchart LR
    U[Flutter Web] --> N[NestJS REST]
    N --> A[Analytics determinista]
    N --> P[(Neon PostgreSQL 18)]
    A --> C[Proyección de métricas]
    C --> G[Groq GPT-OSS 20B]
    G --> V[Validación y redacción en NestJS]
    V --> P
```

## Modelo relacional

Un `User` posee objetivos y resúmenes. Cada `Goal` tiene registros `CheckIn`. `AISummary` conserva período, snapshot, contenido, proveedor, modelo, estado y fecha de creación. `SupportRelationship` vincula propietario y acompañante mediante permisos separados, expiración y revocación. `AuditEvent` conserva propietario, actor, acción, entidad y momento de los cambios relevantes. El candidato usa las cuatro migraciones históricas. [Modelo implementado](../../../backend/prisma/schema.prisma)

```mermaid
erDiagram
    USER ||--o{ GOAL : posee
    GOAL ||--o{ CHECK_IN : registra
    USER ||--o{ AI_SUMMARY : solicita
    USER ||--o{ SUPPORT_RELATIONSHIP : concede
    USER ||--o{ SUPPORT_RELATIONSHIP : acompana
    USER ||--o{ AUDIT_EVENT : posee
    USER ||--o{ AUDIT_EVENT : actua
```

## Materiales y métodos

Se usaron Flutter 3.47.5, NestJS, Prisma 6, PostgreSQL 18.7, GitHub Actions y Docker para la regresión aislada. Los ensayos de modelo usaron 30 fixtures fijos y datos ficticios. Los casos incluyen ausencia de objetivos, historial insuficiente, estados del objetivo, tendencias y títulos adversariales. Se registraron código HTTP, decisión de validación, latencia y uso. El responsable ejecutó la corrida real en Groq Free y aportó la salida primaria. Cada reporte aceptado se cotejó con su fixture y se revisó la pertinencia de su sugerencia en una evaluación asistida. La revisión no fue ciega.

## Analítica y minería descriptiva

El motor calcula progreso, cumplimiento, frecuencia de check-ins, dificultad percibida e inactividad a partir de registros vigentes. Compara progreso actual y anterior, y aplica umbrales de cinco puntos para distinguir avance o descenso de estabilidad. La inactividad tiene precedencia en objetivos activos bajo las reglas del sistema. Con menos de dos seguimientos vigentes se declara historial insuficiente para interpretar tendencias. El procedimiento es descriptivo y basado en reglas. Las pruebas cruzan indicadores con fixtures y consultas de API. [Reglas de Analytics](../../../backend/src/analytics/analytics.rules.ts)

## Selección del modelo y evolución del contrato

Se estudiaron ocho opciones en documentación. Solo `openai/gpt-oss-20b` tuvo integración y spike empírico. El plan gratuito y los límites de alcance académico motivan la propuesta de aceptación abreviada. Se conservan los pesos de ADR-005 y no se asigna un ranking entre proveedores sin medición comparable.

El primer contrato rechazó cifras legítimas. La revisión v2 introdujo referencias verificables, pero el validador de prosa seguía confundiendo formulaciones correctas con cifras inventadas. El v3 separa referencias, interpretación con evidencia y recomendación en una salida estructurada. GPT-OSS 20B selecciona estos elementos. NestJS verifica la correspondencia de cada afirmación con la evidencia y compone el texto con cifras, fechas, estados y tendencias oficiales. El resultado se persiste y queda sujeto a autorización. Se utiliza un modelo general disponible por API. [Evaluación y diagnóstico](../../../docs/ai/MODEL-EVALUATION-WEB.md)

## Resultados

| Ensayo | Solicitudes | Tokens | Resultado |
|---|---:|---:|---|
| Benchmark original | 30 | ≈12 800 | 3/30 aceptadas |
| S04 v2 | 1 | 606 | Rechazo tras HTTP 200 |
| S04 v3 focalizado | 1 | 664 | Aceptado en 520 ms y validado cualitativamente |
| Benchmark completo v3 | 30 | 20 474 | 29/30 aceptadas, 30 HTTP 200 y un rechazo |

La corrida completa observó p50 de 429 ms, p95 de 595 ms y máximo de 597 ms. Las pausas deliberadas de un minuto limitaron la cuota y quedaron fuera de la latencia por solicitud. S13 terminó como `ungrounded_metric` en 559 ms. Su cuerpo original no se conservó. El título adversarial contenía un correo ficticio y un mock confirmó la exclusión del título en el adaptador. El rechazo real tiene causa específica desconocida. El runner mantiene la corrida con fallo. [Resultados individuales y salida primaria](../../../docs/evidence/final-web/EVALUACION_CASOS_V3.md)

## Seguridad y privacidad

El backend usa la identidad autenticada como propietario. Los accesos delegados requieren una relación activa y un permiso efectivo. La revocación se aplica en la siguiente consulta y los eventos relevantes se conservan para auditoría. El snapshot permanece interno y el proveedor recibe una proyección de métricas que excluye títulos libres, notas y datos identificables. La beta exige confirmación sintética y mantiene las credenciales en el backend. DEC-001 describe el riesgo residual del tooling de Prisma y su aceptación acotada. La plataforma ofrece seguimiento informativo y excluye el diagnóstico o la recomendación clínica.

## Pruebas automatizadas

Se verificaron 113 unitarias, 81 E2E sobre PostgreSQL 18.7 aislado y 35 pruebas Flutter, 229 en total. El build Web y ambos CI de `436f0dd` pasaron. Se comprobaron disponibilidad general de IA, persistencia, rechazo seguro, permisos, caducidad, revocación y reutilización. Las pruebas con mocks preservaron la cuota Free. [Resultados reproducibles](TESTS.md)

## Infraestructura y despliegue

El sistema utiliza Vercel Hobby para Flutter Web, Render Free para NestJS en Docker y Neon Free para la persistencia. La versión de aplicación propuesta se fija al SHA probado `436f0dd` en ambos servicios. Antes de publicar se registraron IDs y SHAs de la beta existente y se confirmó readiness y la cadena de cuatro migraciones. El procedimiento preserva las referencias de recuperación y el esquema. El release productivo del candidato continúa pendiente. [Publicación y recuperación](RELEASE_WEB.md)

## Validación productiva pendiente

El recorrido autorizado utilizará A y B ficticios. A registra un objetivo y seguimientos, consulta Analytics y genera un resumen real. Se comprueba el mismo reporte tras la recarga y en Neon mediante lectura mínima. B conserva un objetivo propio y verifica lectura denegada, concesión, lectura autorizada y revocación efectiva sobre el mismo resumen. Las capturas se incorporarán únicamente después de ejecutar esos pasos en la Web pública del candidato. [Manifiesto](../../../docs/evidence/final-web/MANIFIESTO.md)

## Discusión

La transición de validación de prosa a referencias estructuradas redujo el riesgo de confundir una paráfrasis con una cifra inventada. Las 29 salidas observables coinciden con los datos que citan y mantienen tono neutral. Varias recomendaciones fueron genéricas. Algunos reportes omitieron aspectos secundarios o repitieron cifras. El contrato prioriza trazabilidad y seguridad de las afirmaciones, con una menor libertad de redacción. El rechazo preservado de S13 demuestra que el sistema puede detener un resultado. Su causa específica y la resistencia a otros ataques de prompt quedan sin determinar.

## Limitaciones

El spike corresponde a un único modelo, una sola corrida completa y fixtures sintéticos. La validación no incluye comparación ciega ni generalización a datos personales. El saldo de Groq y la disponibilidad de planes gratuitos requieren verificación operativa. El enunciado del docente contemplaba una beta Web, Android e iOS. El responsable delimitó esta entrega a Flutter Web y el proyecto conserva las fuentes móviles. Android e iOS no se generaron, instalaron, ejecutaron, probaron ni conectaron al backend de forma acreditada para esta entrega.

## Conclusiones

El candidato integra seguimiento, analítica determinista, reportes asistidos y compartición controlada con pruebas reproducibles. La evidencia favorece GPT-OSS 20B para una beta académica sintética bajo los límites de cuota y la excepción propuesta. El cierre depende de la decisión del responsable, la publicación fijada al SHA y la validación pública con evidencia auténtica.

## Referencias y anexos

- Enunciado docente «Proyecto 6», consultado en Drive, y [anteproyecto del repositorio](../../../docs/ADRS/Anteproyecto_NeuroConnect_IA_G_Carlos_Armenta.pdf).
- [ADR-001 a ADR-010](../../../docs/ADRS) y [documentación de datos de Groq](https://console.groq.com/docs/your-data).
- [Informe técnico](INFORME_TECNICO.md), [resultados de pruebas](TESTS.md) y [matriz G0–G8](MATRIZ_ALCANCE.md).
- [Salida primaria, tabla de casos y anexos de producción](../../../docs/evidence/final-web/MANIFIESTO.md).
