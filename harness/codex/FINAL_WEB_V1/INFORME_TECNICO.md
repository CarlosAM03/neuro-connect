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

El cliente consulta disponibilidad en su sesión. El POST valida la confirmación de datos sintéticos y usa el propietario derivado del JWT. La lista de fixtures permitidos reside en el backend. Se serializa la admisión por propietario con un lock breve sobre su fila de usuario. La fila `AISummary` queda `PENDING` antes de la llamada externa, que se ejecuta fuera de la transacción. El servicio termina en `COMPLETED` o `FAILED`, registra proveedor y modelo y recupera trabajos abandonados tras 60 s. El intervalo mínimo por propietario es 30 s.

## Privacidad y fidelidad

El payload consta de métricas, estados y tendencias calculados por Analytics. La muestra de detalle se limita a 20 objetivos y los totales incluyen la cuenta completa. Los títulos, las notas de check-ins, las identidades, las relaciones de apoyo y las credenciales quedan fuera del cuerpo enviado a Groq. El snapshot de métricas y la versión de prompt se conservan en PostgreSQL y quedan fuera de todas las proyecciones HTTP. La clave se usa en la cabecera de autorización del backend al proveedor y solo se configura por un canal seguro.

El adaptador aplica HTTPS y destino/modelo fijos, dos intentos como máximo, 7 s por intento y ninguna redirección. Los errores de autenticación, cuota y cuerpo inválido se manejan con un mensaje genérico. Se valida la estructura y se rechazan cifras, enlaces, contenido clínico por reglas básicas y respuestas truncadas. Las cifras visibles se construyen con Analytics. Las reglas textuales tienen límites semánticos y G2 exige revisión humana de fidelidad, contenido no clínico y utilidad. No hay evidencia de comportamiento de Groq en vivo en este candidato.

La delegación usa los permisos vigentes y solo devuelve `COMPLETED` con `canViewSummaries`. Cada cuenta conserva objetivos propios aunque acompañe a otra. Revocación y expiración se consultan con cada solicitud. Las respuestas de resumen indican `Cache-Control: no-store`.

## Plataforma y deuda

Se mantienen el monolito NestJS, Prisma 6, las cuatro migraciones, Neon PG18, Render Free y Vercel Hobby. DEC-001 cubre exclusivamente GHSA-ggr8-5vv4-36mx en la cadena de herramientas Prisma y requiere aceptación de la mitigación para la demo sintética. El aviso independiente de `cross-spawn` se atendió con la actualización puntual a 7.1.0. Los gates, límites de la evidencia y procedimiento de publicación se detallan en [la matriz](MATRIZ_ALCANCE.md) y [el handoff](HANDOFF.md).
