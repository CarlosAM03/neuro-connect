# Informe técnico del candidato NeuroConnect Web

## Integración

```mermaid
flowchart LR
    Web[Flutter Web] --> API[NestJS REST con JWT]
    API --> Analytics[Analytics determinista]
    Analytics --> Context[Métricas permitidas]
    API --> DB[(PostgreSQL 18 con Prisma)]
    Context --> Groq[Groq GPT-OSS 20B]
    Groq --> API
    API --> ACL[Permisos de propietario y relación dirigida]
```

El cliente consulta el estado global del módulo dentro de su sesión. El POST deriva el propietario del JWT y exige confirmación sintética por solicitud. Las cuentas anteriores y posteriores a la habilitación siguen el mismo flujo. Analytics define cuándo el historial permite interpretar una tendencia. Si falta historial suficiente en la muestra de objetivos, se guarda un reporte determinista rotulado «sin IA». El servicio reutiliza el resultado del mismo propietario con proyección idéntica y el mismo día UTC de corte. Una fila nueva de Groq queda `PENDING` antes de la llamada externa, que se ejecuta fuera de la transacción. Termina en `COMPLETED` o `FAILED`. El intervalo mínimo entre nuevas reservas por propietario es 30 s y un pendiente abandonado vence tras 60 s.

## Privacidad y fidelidad

El payload consta de métricas, estados y tendencias calculados por Analytics. La muestra de detalle se limita a 20 objetivos y los totales incluyen la cuenta completa. Los títulos, las notas de check-ins, las identidades, las relaciones de apoyo y las credenciales quedan fuera del cuerpo enviado a Groq. El snapshot de métricas y la versión de prompt se conservan en PostgreSQL y quedan fuera de todas las proyecciones HTTP. La clave se usa en la cabecera de autorización del backend al proveedor y solo se configura por un canal seguro.

El adaptador aplica HTTPS, destino y modelo fijos, 7 s de timeout, un solo intento y ninguna redirección. El modelo selecciona referencias, una interpretación con evidencia y una recomendación general del catálogo. El servidor verifica cada referencia y coteja el tipo de afirmación con el valor y estado de la evidencia, incluso cuando el JSON cumple el esquema. El texto final usa frases del servidor con cifras, fechas, duraciones y tendencias oficiales. Las respuestas inválidas se conservan como intentos fallidos sin texto ni cambio de disponibilidad general. La relevancia de la selección queda pendiente de evaluación real. [Contratos y diagnóstico S04](S04_CONTRATO.md)

La cuota compartida combina el límite por usuario, reservas serializadas en PostgreSQL, límites globales configurables y comprobación de cabeceras del proveedor. El intento se contabiliza aunque resulte rechazado tras HTTP 200. La telemetría registra agregados de códigos HTTP, motivos, latencia y tokens sin cuerpos privados ni credenciales.

## Resultados experimentales

El benchmark original aceptó 3/30 y la siguiente muestra se detuvo en S04 v2. La regresión simulada acreditó falsos positivos de cifras, sin acceso al cuerpo de S04 real. Con v3, el responsable aprobó S04 focalizado (520 ms, 664 tokens). La corrida completa v3 registró 29/30, 30 HTTP 200, 20 474 tokens, p50 de 429 ms, p95 de 595 ms y máximo de 597 ms. El fallo de S13 se conserva, con estado `ungrounded_metric` y contenido original desconocido. Los 29 textos aceptados se cotejaron con los fixtures. [Serie, comparación y evaluación](../../../docs/ai/MODEL-EVALUATION-WEB.md)

Se recomienda GPT-OSS 20B en Groq Free para esta beta, mediante aceptación explícita de la excepción G2. El contraste de alternativas fue documental. El spike real fue de un solo candidato y la revisión de textos no fue ciega. Los casos de sugerencias genéricas y énfasis incompleto se conservan en la evidencia. No hubo nuevas llamadas para preparar este informe.

La delegación usa los permisos vigentes y solo devuelve `COMPLETED` con `canViewSummaries`. Cada cuenta conserva objetivos propios aunque acompañe a otra. Revocación y expiración se consultan con cada solicitud. Las respuestas de resumen indican `Cache-Control: no-store`.

## Plataforma y deuda

Se mantienen el monolito NestJS, Prisma 6, las cuatro migraciones, Neon PG18, Render Free y Vercel Hobby. DEC-001 cubre exclusivamente GHSA-ggr8-5vv4-36mx en la cadena de herramientas Prisma y requiere aceptación de la mitigación para la demo sintética. El aviso independiente de `cross-spawn` se atendió con la actualización puntual a 7.1.0. Los gates, límites de la evidencia y procedimiento de publicación se detallan en [la matriz](MATRIZ_ALCANCE.md) y [el handoff](HANDOFF.md).

Se confirmaron 229 pruebas y CI verde para `436f0dd`. El dominio público y la API siguen en la beta anterior. El smoke público, persistencia productiva del primer resumen Groq y la recolección de capturas quedan condicionados a aprobación y despliegue. [Publicación y recuperación](RELEASE_WEB.md)

Android e iOS no se generaron, no se probaron y no se conectaron al backend en esta entrega.
