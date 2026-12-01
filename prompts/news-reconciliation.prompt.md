# Reconciliación y salud de noticias

Owns the complete pure module `lib/newsReconciliation.ts`.

## Purpose

Preservar titulares originales ante una falla sin presentar un intento reciente como recuperación exitosa. Este núcleo no consulta red, disco ni cuentas.

## Dependencies

None. Los tipos NewsItem/NewsData y el validador existente de imágenes permanecen en el módulo heredado `lib/news.ts`; no se le asigna propiedad parcial.

## Public contract

`reconcileNews(input) -> NewsData` recibe un objeto con `sources: {id:string,hosts:string[]}[]`, `results: ({ok:true,items:NewsItem[]}|{ok:false})[]` en el mismo orden, `previous:NewsData`, y `now:string` ISO UTC válido. NewsItem conserva el contrato existente de `lib/news.ts`: id, title, href, sourceId, sourceName, publishedAt, language (strings), image opcional string. NewsData contiene generatedAt string, items array y feeds array.

Cada feed devuelve sourceId, ok boolean, checkedAt string, count integer >=0, lastSuccessAt string|null, status `fresh|fallback|empty|unavailable` y retainedCount integer >=0. Son campos aditivos al contrato existente.

`canonicalNewsUrl(value:string) -> string|null` acepta solo HTTPS sin usuario/contraseña, retira fragmento y parámetros de seguimiento utm_* (sin distinguir mayúsculas), fbclid y gclid; conserva los demás parámetros y su significado. Devuelve null si la URL no es válida.

## Domain decisions

- Un resultado ok con cero titulares es una respuesta válida vacía: `empty`, ok=true, count=0, lastSuccessAt=now; no rescata titulares anteriores de esa fuente.
- Un fallo preserva únicamente titulares anteriores válidos de esa fuente, con sus fechas originales: `fallback` si hay alguno y `unavailable` si no hay ninguno; ok=false, count=0.
- lastSuccessAt solo viene del éxito actual o de evidencia anterior: lastSuccessAt válido del feed anterior, o checkedAt válido de un feed anterior ok=true. Ningún éxito anterior puede estar después de now (sin tolerancia). generatedAt por sí solo nunca demuestra éxito de una fuente.
- Solo se publican fechas válidas entre now menos 30 días (incluido) y now más 5 minutos (incluido). Nunca rejuvenecer publicaciones conservadas ni inventar fechas de éxito. now inválido o longitudes sources/results distintas lanzan Error antes de devolver cambios.
- Reloj, publicaciones y evidencia de éxito usan instantes UTC completos `YYYY-MM-DDTHH:mm:ssZ`, opcionalmente con una a tres cifras fraccionarias. Validar sus componentes por round-trip ISO; no aceptar fechas imposibles normalizadas por `Date.parse`, horas fuera de rango, offsets, fechas parciales ni espacios. Una fecha de éxito inválida se desconoce y una publicación inválida se excluye, tanto del resultado actual como del respaldo.
- Cada resultado solo aporta artículos cuyo sourceId coincide con la fuente y cuyo hostname es uno de sus hosts permitidos o un subdominio real. Se preservan título, idioma, fuente y enlace original canónico; no se agregan cuerpos de artículos. HTTPS, allowlist y ausencia de credenciales se validan también para fallback y antes de cualquier enriquecimiento posterior. Un enlace de otro host se excluye y nunca se consulta.
- Se deduplica globalmente por URL canónica, eligiendo la publicación más reciente; los empates conservan el primer candidato. Se ordena por fecha descendente, con orden estable en empates. No se fusionan artículos distintos por un título parecido.
- Se conserva como máximo 12 artículos por fuente. count mide los artículos actuales válidos antes de deduplicación global; retainedCount mide titulares rescatados válidos antes de esa deduplicación. Inputs no se mutan.

## Integration

El cargador servidor y el actualizador CLI usan la misma reconciliación. `loadNews` conserva el respaldo si una fuente falla; el CLI mantiene su política de no sobrescribir cuando todas las solicitudes fallan. La pantalla identifica fuente degradada y muestra solo último éxito conocido. Un mensaje de fuente fallida no afirma una caída actual permanente.

El parser RSS heredado valida el día y la hora de la fuente antes de normalizarlos a UTC, para que un 31 de noviembre no se convierta en una publicación válida del 1 de diciembre. Conserva las fechas ISO completas con zona y el formato RSS habitual `DD Mon YYYY HH:mm:ss` con día de semana opcional y zona GMT, abreviatura reconocida o desplazamiento numérico. Rechaza fechas imposibles y formatos sin evidencia completa de calendario/hora; no reemplaza la zona publicada por una local. Las seis fuentes configuradas y los feeds capturados se verifican sin nuevas solicitudes de red.

## Dependencies

None. El contrato de tipos existente se importa solo como TypeScript; los hosts permitidos vienen explícitamente de cada fuente configurada.
