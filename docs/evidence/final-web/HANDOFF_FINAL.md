# Handoff final Web

Corte parcial del 2 de diciembre de 2026 (Tijuana). Véanse [resultados públicos](RESULTADOS_VALIDACION_PUBLICA.md) y [manifiesto](MANIFIESTO.md).

- Candidato `436f0dd55e88c0c8de67b6a34dc8093f02f10e49`, PR #8 integrado en `1be6d97defc40d19e3380649957a28165228bee7`.
- Render `srv-dc7tktmq1p3s73elpmr0`, despliegue `dep-dc8fdtmc6qcc73es64i0` Live con SHA de aplicación exacto. Recuperación `dep-dc7up3e8bjmc73culeq0`.
- Vercel `neuroconnect-academic-web`, dominio `https://neuroconnect-academic-web.vercel.app`. Recuperación `dpl_6qfPmmRcGr2RmhxexEF57ZmEd3wo`. Build candidato compilado, `main.dart.js` SHA-256 `b122f53b6be17c2badbb5fee13a47be60646ff8c038619cf925e76ce385de8a0`.
- G7 y G8 continúan pendientes. No hay IDs sintéticos nuevos ni intentos Groq productivos acreditados en este corte.

Si se interrumpe esta sesión antes de publicar Vercel, obtener el SHA aprobado desde GitHub y compilar `app` con Flutter 3.47.5. Ejecutar `flutter pub get --enforce-lockfile` y `flutter build web --release --no-web-resources-cdn --dart-define=API_BASE_URL=https://neuroconnect-api-academic.onrender.com/api/v1`. Publicar `build/web` en el proyecto existente de Vercel, verificar READY y confirmar el dominio estable. La captura inicial y la evidencia HTTP permanecen en esta rama.
