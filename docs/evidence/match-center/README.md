# Match Center · evidencia local

La base del 3 de diciembre de 2026 es el commit `96429ab`. El preview anterior se mantuvo en `localhost:3117`. Las capturas posteriores se generan con el recorrido real desde el checkout de desarrollo. Ambos bloquean peticiones a terceros, incluida publicidad.

- Final real de Pro D2. Montauban–Oyonnax, partido 16913, resultado 24–23 y temporada 2026/2027. La fuente de TV para Francia es la ficha exacta de la LNR.
- Pendiente real de Pro D2. Agen–Nevers, partido 16977. La ficha de la LNR publica la ventana de la jornada sin día ni hora confirmados.
- LIVE es una respuesta observada de prueba interceptada únicamente en Playwright, rotulada en cada captura. Contiene 12–7 al minuto 23. No es una observación de producción.

Comparaciones de escritorio y teléfono a 1440 y 390 px en claro y oscuro. El recorrido comprueba también el tema rugby, los cuatro idiomas, navegación por teclado y el país de TV independiente de la zona horaria.

Para repetir el recorrido con un servidor local ya iniciado, establecer `MATCH_CENTER_QA_URL` y ejecutar `node scripts/verify-match-center.mjs`. `MATCH_CENTER_QA_OUTPUT` controla el directorio. La suite serial de verificación lo incluye en su servidor de producción local.
