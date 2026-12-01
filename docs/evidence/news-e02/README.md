# Portada de Noticias E02

Cada archivo conserva cuatro capturas de Chromium. La columna izquierda muestra `origin/main` en `a23d178`. La derecha muestra esta rama. La fila superior usa el tema claro y la inferior, el oscuro.

| Idioma | Escritorio, 1440 px | Móvil, 390 px |
| --- | --- | --- |
| Español | [1440 ES](1440-es.webp) | [390 ES](390-es.webp) |
| English | [1440 EN](1440-en.webp) | [390 EN](390-en.webp) |
| Français | [1440 FR](1440-fr.webp) | [390 FR](390-fr.webp) |
| Italiano | [1440 IT](1440-it.webp) | [390 IT](390-it.webp) |

Las dos versiones usan el respaldo del 1 de diciembre de 2026 y simulan que los feeds fallaron a las 23:48 UTC, de modo que la comparación muestra el mismo material y el caso de cobertura degradada. El navegador solo permitió los recursos locales y las imágenes exactas de la edición. La publicidad y la analítica externas quedaron bloqueadas. Las fechas y los enlaces provienen del respaldo.

## Abrí la vista local

Ejecutá `npm run dev -- --webpack --hostname 127.0.0.1 --port 3186` y visitá `http://127.0.0.1:3186/news`. Probá buscar un término del titular sin tildes, filtrar por mercado y medio y abrir Estado de las fuentes con el teclado. Cambiá el idioma desde la cabecera y el tema desde Configuración. Elegí Nueva Zelanda para comprobar el estado sin titulares y encontrar All Blacks en Fuentes internacionales.

El recorrido automático ejecuta la ruta completa con feeds locales reproducibles y bloquea terceros. La matriz incluye 1920, 1440, 390 y 320 px. Los casos de antigüedad y caracteres se comprueban en el código de producción.

```sh
node --import tsx --test tests/news-editorial.test.mjs tests/newsEditorialText.test.ts
```

Para regenerar las capturas de una versión, iniciá su servidor local con `RN_NEWS_FIXTURE_MODE=fallback` y `NODE_OPTIONS=--import=/ruta/a/tests/fixtures/news-editorial-preload.mjs`. Ejecutá la prueba desde la rama E02 apuntando al puerto de ese servidor y asignando un directorio de salida.

```sh
RN_NEWS_TEST_URL=http://127.0.0.1:3186 RN_NEWS_SCREENSHOT_DIR=/tmp/news-e02 node --test tests/news-editorial.test.mjs
```

## Repetí la verificación PDD local

`pdd test --target code user_stories/news-editorial.md` arranca su propio servidor y ejecuta el recorrido de Noticias. Para las recetas de regresión del repositorio, iniciá el servidor con el respaldo local y el mismo preload de capturas en el puerto 3100. Con Chromium instalado, ejecutá `PDD_CAPABILITIES=browser,local-server pdd prove --base origin/main --focused` desde un worktree descartable del mismo commit con las dependencias instaladas. La receta de integración vuelve a escribir sus capturas de referencia en el worktree desde el que se ejecuta.
