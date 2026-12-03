# Handoff final — NeuroConnect v1.0.0 Web

Cierre funcional del 2 de diciembre de 2026 (Tijuana).

- Aplicación: `436f0dd55e88c0c8de67b6a34dc8093f02f10e49`. PR #8 integrado en `1be6d97defc40d19e3380649957a28165228bee7`.
- Render: `dep-dc8fdtmc6qcc73es64i0`, Live, SHA exacto. Recuperación `dep-dc7up3e8bjmc73culeq0`.
- Vercel: `dpl_GHMqBtm35r7VLVUJ4WPWx5rdF7tZ`, READY, producción, SHA de origen aprobado. Alias público verificado. Recuperación `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo`.
- Neon PG18.7, cuatro migraciones. Lectura final: 3 usuarios, 4 objetivos, 7 check-ins, 21 eventos, 1 relación histórica revocada y 2 AISummary (1 FAILED sin texto, 1 COMPLETED con proveedor groq, modelo openai/gpt-oss-20b y snapshot v3).
- G2 aprobado por excepción: 29/30. G7 PASS. G8 recorrido principal acreditado; pruebas complementarias aisladas y limitaciones detalladas en resultados públicos.
- El responsable completó manualmente el recorrido desde navegador Android con su cuenta preexistente y la relación de apoyo autorizada. El resumen persistido a las 21:33:32 se leyó mediante acompañante; retirada del permiso a las 21:43:32 y revocación completa a las 21:44:08, verificadas en Neon. No se regeneró para compartirlo.
- Dos intentos de generación registrados. No se confirmó consumo exacto productivo ni causa del fallo inicial. No se modificaron datos directamente en Neon.
- Defecto residual de UI: texto obsoleto en edición de permisos. No impide lectura ni revocación.
- Las 19 capturas aportadas por el responsable complementan el paquete parcial de Codex. El ZIP remoto previo no contiene el recorrido manual; no debe rotularse como paquete final completo.
- Etiqueta Git y GitHub Release pendientes: el conector de ChatGPT carece de operaciones de creación de tags/releases. No se ha creado ninguna referencia que simule una etiqueta. Publicar v1.0.0 apuntando al SHA de aplicación aprobado, no al HEAD documental.

[Resultados públicos](RESULTADOS_VALIDACION_PUBLICA.md) · [Matriz G0–G8](../../../harness/codex/FINAL_WEB_V1/MATRIZ_ALCANCE.md) · [Aplicación](https://neuroconnect-academic-web.vercel.app)

## Historial de preparación por Codex

La compilación de prueba READY `dpl_DFTFZkG61Zq4kZqfgQotgvHvTtSr` precedió a producción. La revisión automática rechazó transferir fragmentos binarios opacos del build local; se utilizó compilación nativa de Vercel desde GitHub con Flutter 3.47.5. El artefacto local main.dart.js tenía SHA-256 `b122f53b6be17c2badbb5fee13a47be60646ff8c038619cf925e76ce385de8a0`; no afirmar equivalencia binaria con el build de Vercel sin medición.
