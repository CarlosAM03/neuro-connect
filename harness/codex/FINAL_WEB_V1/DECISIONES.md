# Decisiones de implementación

- W04 recomienda GPT-OSS 20B en Groq Free tras 29/30 salidas aceptadas. Requiere aprobación de G2 por excepción y del alcance abreviado de ADR-005. La decisión formal se añade al ADR tras aprobación. [Evaluación](../../../docs/ai/MODEL-EVALUATION-WEB.md)
- W06 se mantiene mediante confirmación sintética por solicitud. La disponibilidad es global para cuentas autenticadas cuando se habilita el módulo. Se excluyen títulos libres y otros datos identificables de la proyección; se conserva la frontera de vista previa de desarrollo.
- Cada cuenta conserva sus permisos de propietario y acompañante, sin importar cuándo se registró. El uso de datos reales queda pendiente de una política y un consentimiento informado aprobados.
- El historial insuficiente según Analytics se resuelve sin proveedor. Solo se reutiliza un resultado del propietario con la misma proyección, versión de prompt, proveedor, modelo y día UTC de corte. La caché nunca cruza propietarios.
- Se conservan las cuatro migraciones. El registro de generación reutiliza `AISummary`. La versión del prompt se guarda dentro de `inputSnapshot`, que permanece interno.
- Propuesta de release. Fijar ambas plataformas al SHA de aplicación probado `436f0dd` y conservar ese ancestro al integrar la documentación. No crear `v1.0.0` hasta verificar G7 y G8. Limitar el smoke a tres intentos reales, con una primera generación y reutilización. [Punto de control](RELEASE_WEB.md)
