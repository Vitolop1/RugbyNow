# Live Experience & Smart Calendar — pendiente de cierre

PR [#132](https://github.com/Vitolop1/RugbyNow/pull/132), borrador. Issue #131. Rama `feat/live-smart-calendar`. Código de aplicación construido: `17b5b82fa3dfa45b4c6d32f2ad6a22c78e1ce1d8`. BUILD_ID `pN1rcVqZe3VedSxSwnqR7`.

**No integrado ni publicado.** La autorización del dueño para esta entrega ya existe. Falta cerrar la revisión independiente del último ajuste y completar el gate final con el verificador corregido antes de merge normal, pipeline y comprobación en rugby-now.com. No pedir de nuevo la autorización ordinaria ni iniciar funcionalidades nuevas.

## Implementado

- Hoy lee el reloj del clic; calendario compacto con mes/año, Ayer/Hoy/Mañana y fecha exacta, seguimiento de medianoche/zona y rango civil seguro.
- Marcas solo para partidos registrados disponibles; preferencias, guardados, filtros y bloques plegables conservados. Teclado, foco y contraste corregidos.
- Insignia y borde rojo compartidos, fases y minutos disponibles incluido cero, finales con precedencia, filtro que conserva prórroga/penales y rechazo de lecturas antiguas.
- Equipo/liga con refresco serializado visible. Perfiles de equipos siguen en snapshot; sus observaciones deportivas se superponen desde el endpoint de agenda existente por ID/competición/equipos exactos. Sin fuentes nuevas, claves, servicios ni escrituras productivas.

## Comprobado y límites

- 270 pruebas nativas, 68 formales, TypeScript, lint y ambas historias PDD code-target pasan.
- Mutaciones independientes de mañana, precedencia FT e identidad de partido dieron RED y se restauraron a GREEN. Recibos en receipts.
- Los 12 recorridos heredados pasaron. Calendario: 52 comprobaciones, cuatro idiomas, tres temas, 320/390/768/1440, teclado, preferencias, programas sin marca y límites/URL repetida.
- El gate general terminó con error en el último verificador nuevo: buscaba En vivo cuando el control real se llama En juego. Se corrigió ese selector y una espera de idioma tras hidratar. El mismo verificador pasó luego sus ocho casos contra el **mismo artefacto de producción**, en3118, incluidos equipo con endpoint estático + agenda variable, liga, LIVE0/HT/FT/fase/minuto/lectura antigua. No atribuir salida0 al comando general que salió1. Conservar recibo y repetir el gate corregido cuando se cierre la revisión.
- `pdd prove` sigue Not proved por modificación de script protegido respecto del merge base; no se eludió el control ni se debilitó una expectativa.
- Capturas before/after disponibles; las de LIVE están rotuladas como FIXTURE LOCAL. Se inspeccionó la captura móvil del calendario. No se acreditó latencia real de un partido en producción; continúa #33.

## Próximo paso exacto

Con cuota incluida disponible: cierre read-only del delta `c3914cc..17b5b82` (overlay de observaciones de equipo) y correcciones de selector/espera del verificador; Fresh probe del overlay ya pasó. Ejecutar gate integrado corregido y revisar checks del PR. Si todo pasa, sacar borrador, integrar por merge normal autorizado, esperar Cloudflare y verificar directamente ambas rutas, fechas y estados que realmente existan en producción. No comenzar otra auditoría general ni rehacer la implementación.

## Autopilot y consumo

0.1.57 configurado en observe, una IA, Medium y solo cuota incluida. Timers de PDD y oportunidades restaurados y activos; no hay IA ejecutándose. Última sonda: included_quota_exhausted. No más agentes/modelos hasta disponibilidad, no créditos ni proveedor alternativo. #102 conserva su worktree original y su hold protector de checkpoint; revisarlo antes de continuar, no borrarlo ni duplicarlo. Roadmap y demás tareas intactos.
