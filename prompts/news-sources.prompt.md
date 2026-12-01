# Fuentes internacionales de noticias de rugby

Owns the complete registry `lib/newsSources.ts`.

## Dependencies

None.

## Purpose

Ampliar descubrimiento internacional con fuentes identificadas y separar feeds comprobados de sitios originales sin feed validado. El registro no solicita red ni presume que un feed sigue disponible para siempre.

## Contract

Exporta `NewsSource` con id, name, url, feed, language strings y hosts:string[]. Exporta `NewsDirectory` con id, name, url, language, market strings y kind `feed|directory`. `NEWS_SOURCES:NewsSource[]` contiene los feeds RSS comprobados; `NEWS_DIRECTORIES:NewsDirectory[]` contiene esos medios y directorios oficiales de otros mercados. `NEWS_MARKETS:string[]` contiene los mercados únicos en orden de aparición.

Los feeds comprobados son UAR (AR/es), ESPN Scrum (global/en), BBC Rugby Union (ENG/en), Rugbyrama (FR/fr), SA Rugby Magazine (ZA/en) y FIR (IT/it). Las URLs canónicas están en el registro. BBC, Rugbyrama, SA Rugby Magazine y FIR respondieron con RSS válido en la comprobación pública del 1 de diciembre de 2026; la salud de cada intento posterior se registra por fuente. No se agregan endpoints que respondieron 404/403/HTML como si fueran RSS.

El directorio incluye accesos originales de Irish Rugby (IE/en), Rugby Australia (AU/en), All Blacks (NZ/en) y World Rugby (global/en), sin prometer importación de sus titulares. Solo HTTPS, IDs únicos y nombres claros. Los hosts son dominios de artículos permitidos; no se permite una coincidencia por substring.

## Rules

- Un visitante puede encontrar fuentes de Francia, Inglaterra, Argentina, Irlanda, Sudáfrica, Australia, Nueva Zelanda e Italia desde `/news`.
- Un enlace de directorio nunca se presenta como feed operativo ni como titular reciente.
- No se importan cuerpos completos ni se atribuyen licencias, derechos de imagen o disponibilidad mundial por el mero acceso público.
- Los idiomas originales se conservan; no se inventan traducciones de titulares.

## Presentation integration

La pantalla heredada conserva encabezado, preferencias, tarjetas con foto o fallback neutral y movimientos de jugadores. Sus filtros de mercado editorial, medio y búsqueda deben seguir siendo legibles a 390 px: búsqueda en una fila completa de al menos 300 px útiles, sin scroll horizontal. Directorio y salud de fuentes usan detalles compactos y texto alineado; no se agranda la portada ni se inventan fotos. Los estados de fuente fallida siguen accesibles en el desplegable. La integración de presentación es brownfield; este prompt solo posee el registro completo indicado arriba.
