# Agenda, TV y publicidad · verificación

La base pública se capturó el 3 de diciembre de 2026 en Agenda y TV, a 1440 y 390 px, con tráfico de terceros bloqueado. El navegador detectó un intento de carga de AdSense en ambas páginas. Las capturas posteriores corresponden al build de producción local con los mismos anchos y el mismo bloqueo.

- `verify-agenda-stability.mjs` prueba la detección de zona, la medianoche con un reloj de navegador controlado, la conservación de fecha/zona manual y el regreso a Hoy. Comprueba bloques, orden y paridad de IDs contra la API real de la aplicación en un día registrado.
- `verify-release-journeys.mjs` exige el enlace oficial Disney+ del encuentro SIC–Buenos Aires y su crédito Norte Rugby. `verify-match-center.mjs` exige las 16 posiciones de Pro D2 y dos enfrentamientos de Top 14 con su edición real.
- `verify-ad-browser.mjs` comprueba meta de propiedad y ads.txt, cuenta intentos de HTTP publicitario y de encolado incluso con permiso de analítica, cambia el ancho y espera más que el antiguo timeout del slot. La autorización de Google sigue pendiente según el dueño.
- Las pruebas nativas reproducen el fallo de agrupación intercalada, la persistencia errónea de Hoy y el cruce de un día por offsets de TV. La regresión del navegador también detectó que una preferencia ausente se trataba como selección de zona manual.

La revisión independiente encontró dos casos adicionales. El HTML inicial de una fecha de noviembre decía «Today’s matches» aunque ya mostraba la fecha histórica. La comparación sin JavaScript queda en `historical-before` / `historical-after`, con los mismos anchos. La prueba formal de divulgación también protege la independencia entre un identificador de catálogo y un nombre de fuente de igual grafía.
