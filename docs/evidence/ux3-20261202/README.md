# Product Evolution 3.0 — evidencia

Antes: producción rugby-now.com tras PR106. Después: build de producción local, misma zona America/Argentina/Buenos_Aires y ES/claro. Publicidad y otros terceros bloqueados, sin generar impresiones ni clicks. Capturas de 1440 y390px; fecha de captura real preservada por el navegador. No se simularon datos deportivos.

| Superficie | Antes escritorio | Después escritorio | Antes móvil | Después móvil |
|---|---|---|---|---|
| home | [Antes](before/home-1440.webp) | [Después](after/home-1440.webp) | [Antes](before/home-390.webp) | [Después](after/home-390.webp) |
| pumas | [Antes](before/pumas-1440.webp) | [Después](after/pumas-1440.webp) | [Antes](before/pumas-390.webp) | [Después](after/pumas-390.webp) |
| pumas7s | [Antes](before/pumas7s-1440.webp) | [Después](after/pumas7s-1440.webp) | [Antes](before/pumas7s-390.webp) | [Después](after/pumas7s-390.webp) |
| agen | [Antes](before/agen-1440.webp) | [Después](after/agen-1440.webp) | [Antes](before/agen-390.webp) | [Después](after/agen-390.webp) |
| prod2 | [Antes](before/prod2-1440.webp) | [Después](after/prod2-1440.webp) | [Antes](before/prod2-390.webp) | [Después](after/prod2-390.webp) |
| worldcup | [Antes](before/worldcup-1440.webp) | [Después](after/worldcup-1440.webp) | [Antes](before/worldcup-390.webp) | [Después](after/worldcup-390.webp) |

Verificación:202 tests nativos, TypeScript,10historias PDD offline, build Cloudflare, recorridos principales y de regresión en producción local. Matriz equipos/ligas320/390/1440/1920,4idiomas2temas sin overflow. Mutación deliberada FT→próximo detectada y restaurada. Revisión ciega encontró Six Nations: corrección `resolvedRound`, prueba RED→GREEN y nueva verificación de3IDs en jornada1; revisor aprobó la corrección.

PDD prove: Not proved por confianza de recetas modificadas aún no integradas y cobertura de recetas de la base; no se sustituyó por PASS. Las pruebas y formal grid sí se ejecutaron directamente. Los archivos de entorno y credenciales no forman parte de esta entrega. Argentina XV no tiene identidad verificada y conserva404. No se prueba frescura remota, derechos nuevos, entrega de anuncios o datos en vivo por esta evidencia local.
