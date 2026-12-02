# Decisiones de implementación

- W04 mantiene GPT-OSS 20B como candidato. La selección final requiere benchmark y confirmación del plan Free. Consultar la comparación y el protocolo en `docs/ai/MODEL-EVALUATION-WEB.md`.
- W06 se aplica mediante consentimiento explícito por solicitud y una lista de UUID de fixtures sintéticos configurada en el backend. Al proveedor se envían las métricas calculadas por Analytics. Se excluye también el título libre, que podría incluir identificadores o instrucciones. La vista previa de desarrollo conserva su contrato local.
- Cada cuenta conserva sus permisos de propietario y acompañante. La lista operativa de cuentas sintéticas acota el envío externo durante esta entrega.
- Se conservan las cuatro migraciones. El registro de generación reutiliza `AISummary`. La versión del prompt se guarda dentro de `inputSnapshot`, que permanece interno.
