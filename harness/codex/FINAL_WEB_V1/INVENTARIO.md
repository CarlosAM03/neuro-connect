# Inventario de la base

| Módulo | API o vista | Evidencia histórica C2 |
|---|---|---|
| Auth y perfil | `/auth/register`, `/auth/login`, `/users/me` | `core.e2e-spec.ts`, inicio de sesión y perfil |
| Objetivos y seguimiento | `/goals`, `/goals/:id/check-ins` | `core.e2e-spec.ts`, capturas 02 y dashboard |
| Analítica | `/analytics`, Dashboard y seguimiento | `analytics.e2e-spec.ts`, capturas 03 y 03b |
| Auditoría y red | `/audit-events`, `/support-network`, vistas de propietario y acompañante | `support-audit.e2e-spec.ts`, capturas 04–06 |
| Resúmenes | `/ai/summaries`, `/support-network/owners/:id/summaries` | `ai.e2e-spec.ts`, `summary-reads.e2e-spec.ts`, captura 07 con generación deshabilitada |
| Plataforma | `/health`, `/health/ready`, Web Vercel | Handoff de plataforma del 2 dic 2026 |

Rutas API con prefijo `/api/v1`. Cada cuenta administra sus objetivos y puede acompañar a otra mediante una relación dirigida con permisos, caducidad y revocación.
