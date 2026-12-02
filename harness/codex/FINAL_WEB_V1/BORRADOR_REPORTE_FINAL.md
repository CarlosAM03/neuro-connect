# NeuroConnect — Borrador del reporte final académico

## Objetivo y alcance

NeuroConnect centraliza objetivos personales, check-ins e historial y permite compartir información seleccionada con una red de apoyo autorizada. El entregable de este cierre se limita a Web. **Android e iOS no se generaron, no se probaron y no se conectaron al backend.** El proyecto Flutter conserva sus fuentes multiplataforma.

## Método

El sistema usa un monolito modular NestJS, un cliente Flutter Web y persistencia PostgreSQL 18 con Prisma. A partir de los seguimientos se calculan indicadores de cumplimiento, frecuencia, progreso e inactividad. Las tendencias son descriptivas y se obtienen con reglas deterministas. La integración candidata envía una proyección de métricas a Groq para redactar un resumen informativo con sugerencias generales de organización. El periodo, el estado y el texto se consultan como reporte Web en el historial. El modelo candidato es GPT-OSS 20B. La selección definitiva depende de su evaluación con 30 escenarios ficticios.

## Validación y resultados

La red de apoyo es una relación dirigida. Una cuenta puede administrar su propio historial y acompañar a otra. Se verifican permisos de objetivos, progreso y resumen por separado, así como caducidad, revocación y denegación desde enlace directo. La estrategia de verificación utiliza casos automatizados de API, PostgreSQL aislado y pruebas del cliente Web. Consulte [resultados reproducibles](TESTS.md), [informe técnico](INFORME_TECNICO.md) y [trazabilidad](MATRIZ_ALCANCE.md).

La evidencia histórica de la beta ilustra el funcionamiento del núcleo, la analítica y la red de apoyo. Algunas pruebas humanas previas utilizaron datos reales y sus imágenes originales quedan fuera de la publicación. Las nuevas pruebas de cierre emplean fixtures sintéticos. La evidencia de infraestructura acredita la beta previa con Vercel, Render y Neon. La aceptación del candidato requiere pruebas de Groq en vivo y una nueva verificación pública con versiones trazables.

## Demostración pendiente

Registrar dos cuentas ficticias desde Web, crear un objetivo y check-in, revisar dashboard, generar y persistir un resumen, conceder acceso al acompañante, confirmar lectura, revocar y confirmar denegación y auditoría. Incorporar capturas nuevas de esos hitos y el SHA publicado cuando se ejecute. El build local, las pruebas con transporte simulado y el estado del despliegue previo acreditan etapas distintas de la validación.

## Conclusión

La versión candidata integra en Web el seguimiento determinista, la generación bajo demanda y la compartición condicionada por permisos. La validación pendiente del modelo y del recorrido público impide declarar terminado el cierre. Los resultados son informativos y no sustituyen atención profesional.
