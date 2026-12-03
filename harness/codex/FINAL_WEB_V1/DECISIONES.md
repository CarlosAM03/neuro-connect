# Decisiones de implementación

- W04 mantiene GPT-OSS 20B como candidato. La selección final requiere benchmark y confirmación del plan Free. Consultar la comparación y el protocolo en `docs/ai/MODEL-EVALUATION-WEB.md`.
- W06 se mantiene mediante confirmación sintética por solicitud. La disponibilidad es global para cuentas autenticadas cuando se habilita el módulo. Se excluyen títulos libres y otros datos identificables de la proyección; se conserva la frontera de vista previa de desarrollo.
- Cada cuenta conserva sus permisos de propietario y acompañante, sin importar cuándo se registró. El uso de datos reales queda pendiente de una política y un consentimiento informado aprobados.
- El historial insuficiente según Analytics se resuelve sin proveedor. Solo se reutiliza un resultado del propietario con la misma proyección, versión de prompt, proveedor, modelo y día UTC de corte. La caché nunca cruza propietarios.
- Se conservan las cuatro migraciones. El registro de generación reutiliza `AISummary`. La versión del prompt se guarda dentro de `inputSnapshot`, que permanece interno.
