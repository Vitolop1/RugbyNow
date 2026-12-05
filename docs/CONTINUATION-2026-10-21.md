# Punto de reanudación — Product Evolution 3.0

## Agenda: escudos y contexto de competición — 2/12/2026

Rama feat/agenda-competition-context, entrega E03/#87 preparada para revisión, no integrada ni publicada. Escudos38/32px; fecha→competición/edición→encuentros también en próximos; navegación regional/selecciones/copas y explorador móvil con selección/restauración/favoritos verificados.207 tests,TypeScript,11 historias PDD,build y recorridos reales verdes; matriz36combinaciones. Prove exit3 Not proved por confianza de recetas nuevas en merge-base; formal bounded/real-host pasaron. Evidencia docs/evidence/agenda-context-20261202. Derivada#115(diferida). Noticias#86/código y verificador#114 se conservan; no integrarlos automáticamente.



Entrega actual: `feature/evolution3-upcoming`, base main7fd4595. Reutiliza #85/#88/#63 y añade #107/#108. Próximos automáticos en portada/equipos/competiciones, fechas completas, progreso sin corte oculto, pelota discreta. Evidencia: `docs/evidence/ux3-20261202/README.md`. Verificaciones completadas y corrección Six Nations aprobada por revisión ciega. Dueño autorizó integración y publicación:PR109 y PR112 publicados mediante Cloudflare build d411f08e,commit3ff21fd; comprobados en https://rugby-now.com con4idiomas2temas,1440/390. Evidencia pública:docs/evidence/ux3-production-20261202/README.md.

Noticias #86 conserva commit960167c en su worktree independiente. Su último turno llegó al límite4GB de memoria; no borrar ni rehacer ese commit, no duplicar tarea. Mantener una IA, Medium, observe y cuota incluida. El resto del roadmap2.0 continúa.

---

# Continuación de RugbyNOW — 21/10/2026 UTC

## Agenda completa al entrar — preparado para revisión

Rama `codex/agenda-first-home`, base `84b1b19`; sin merge ni despliegue. El sitio público ya usa el mismo componente en `/` y `/agenda`: comparación interactiva del 17/10 devuelve los mismos 40 IDs, sin límite de vista previa. La jerarquía mostraba publicidad y dos destacados antes de fechas/listado. En el día actual no había partidos cargados; “Ver agenda” cambiaba a una fecha futura y omitía de las sugerencias los dos destacados, por lo que podía saltarse el próximo día disponible.

Se conserva la implementación compartida. Título compacto, barra de fechas con Hoy y controles de 44 px, agenda completa primero; sugerencias solo en el estado vacío, luego Destacados contraído y la misma unidad publicitaria horizontal. Rail conservado. El acceso a próximos indica la fecha y no excluye encuentros destacados. Hoy sigue la zona elegida y el cambio de día; una fecha explícita/manual permanece fija. No se modificaron resultados, importadores, fuentes, IDs publicitarios, Analytics ni el algoritmo editorial pendiente del PR21.

Verificación: 84 pruebas, TypeScript y build Next correctos. HTTP del build: ambos recorridos contienen 40 encuentros en el HTML inicial, títulos distintos y canonical `/`; `/agenda` sale del sitemap para listar la URL canónica sin romper la ruta. Navegador real: portada pública directa, paridad de rutas y comparación local; flechas, Hoy, búsqueda/favoritos y recarga; selección de fecha por teclado, 29/2/2028→1/3; Hoy en Auckland pasa al día 22 mientras Argentina está en 21, y una fecha manual no cambia al elegir otra zona. ES/EN/FR/IT conservados. Destacados permanece abierto al refrescar y comienza cerrado al entrar. Cuarenta filas en móvil y escritorio; sin desbordamiento a 375 y 305 px CSS (francés en la segunda), controles de 44 px, cero imágenes rotas observadas y sin errores/warnings de consola en la navegación local revisada. Capturas y evidencia SSR fuera del repo, en `research/agenda-home-2026-10-21/`.

Límites: local usa el respaldo versionado sin copiar secretos; no valida una escritura LIVE ni entrega real de anuncios. Se comprueba orden de unidades después del listado y se conservan sus identificadores; no se afirma fill/ingresos. La nueva jerarquía no está publicada y requiere aprobar el PR. Los PR21/22 de Destacados/fechas siguen abiertos: esta corrección comparte archivos con ellos y reutiliza los mismos helpers previstos de `agendaNavigation`, sin fusionar ramas; revisar esos solapamientos al integrar. Los pendientes de datos y vivo pertenecen a sus PR separados.

## Punto de reanudación: LIVE 2.0 preparado para revisión

Trabajo nuevo aislado en `codex/live-reliability-v2`, desde main `84b1b19`; no mezcla los PR de interfaz/SEO/memoria ni el trabajo sin commit de transmisiones. Detalle y evidencia en [LIVE-RELIABILITY.md, sección LIVE 2.0](LIVE-RELIABILITY.md#live-20--correcciones-preparadas-el-21102026).

- Implementado: recuperación acotada de tablas vacías, navegación/reintentos/timeout de feed, informe parcial con exportación independiente, descubrimiento limitado de fixtures sin candidatos previos y salud de observaciones LNR. No se rediseña la agenda ni se crea un recolector adicional.
- Comprobado: 89 pruebas, TypeScript, builds Next/OpenNext, bundle Wrangler sin despliegue, runtime local del cron; SRA ocho filas, Pro D2 16 cruces elegibles, LNR ocho/siete cruces programados; resumen con los artefactos del fallo 39645508948. Lecturas sin escrituras.
- Publicado: nada de LIVE 2.0. Cloudflare productivo mantiene el monitor shadow anterior. No se hizo merge ni deploy.
- Pendiente: ejecución real del workflow modificado tras aprobación; tres encuentros reales en más de una competición y demora fuente→base→API→pantalla; equivalencias de IDs y exclusión de recolectores antes de diseñar/activar writer. No hay credencial API-Sports de evaluación ni cobertura LIVE validada. No se solucionan los intervalos de horas de GitHub con una mejor consulta de pantalla.

Las secciones siguientes documentan la entrega previa ya publicada, no el estado de publicación de LIVE 2.0.

## Base y alcance

Base main 50f8bd9, original eff631a con cambios del dueño preservada. Rama `codex/coverage-live-continuation`. Se retoman los cinco pendientes del dueño. Sin reparaciones masivas en Supabase ni traslado de entornos.

## Datos incorporados

| Cobertura | Fuente / evidencia | Alcance |
| --- | --- | --- |
| URBA Top 14 2026 | https://urba.org.ar/fixture?id=2025176&view=results y endpoint público usado por su cliente | 26 jornadas / 182 resultados, 70 antes ausentes; coherencia exacta con PJ/G/E/P/PF/PC. Dos cruces posteriores conservados. |
| Top 14 Francia 2026/27 | https://top14.lnr.fr/calendrier-et-resultats/2026-2027/j1 hasta j26 | 182 regular, 63 días confirmados, 119 pendientes. No playoffs inventados. |
| Tablas existentes | URBA, LNR y EPCR originales refrescados | 86 filas; no se amplía esta cifra como si hubiera nuevas tablas. |
| Planteles 2026/27 | Páginas `/effectif-staff` de 30 clubes Pro D2 / Top 14, edición en meta description conservada como seasonEvidence | 1.590 jugadores distintos, IDs LNR estables, posición y país de la fuente; no disponibilidad inferida. |
| Estadios | Páginas `/informations` de los mismos 30 clubes | Nombre/capacidad/dirección cuando publicada. No inferir ciudad ni domicilio personal. |
| Cuerpo técnico | https://www.provencerugby.com/lequipe-pro/ | Cinco cargos deportivos de Provence, consultados 21/10. Los Pumas XV añade Contepomi y las incorporaciones anunciadas de Ledesma/Edwards del comunicado UAR 9/10: https://uar.com.ar/mario-ledesma-y-shaun-edwards-se-suman-al-cuerpo-tecnico-de-los-pumas/ . No se presentan los anuncios como funciones ya iniciadas ni se muestran en Seven. |
| Disponibilidad | https://www.stadetoulousain.fr/actualite/equipe-pro/119299-st-exeter-le-point-infirmerie | Parte 16/10, nueve registros fechados; web abierta en navegador porque el fetch de investigación respondió 403. No eludir controles. |
| Préstamo | https://www.provencerugby.com/nadir-bouhedjeur-prete-a-soyaux-angouleme/ | Nadir Bouhedjeur, 16/9, inmediato hasta fin de temporada; fuente compartida en ambos clubes. |

## Corrección adicional encontrada

La deduplicación consideraba cualquier hora desconocida suficiente para juntar partidos de los mismos clubes en días distintos. Se reprodujo con URBA: desaparecía un resultado regular ante un playoff posterior. Ahora la ausencia de hora solo permite comparar el mismo día. El respaldo público debe devolver 184 encuentros URBA con sus dos cruces posteriores.

Se agregan siete transmisiones francesas oficiales del Top 14; aliases exactos, logo CANAL+ de LNR y URL del catálogo de rugby. No se trasladan señales a otros países ni fechas.

## Vivo

Persisten intervalos de horas en GitHub. Nuevo monitor Cloudflare por minuto en modo observación, sin escribir resultados. Ver LIVE-RELIABILITY.md. API de agenda real sin activos al revisar; no se puede acreditar retraso con un partido en curso.

## Verificación

81 pruebas y TypeScript correctos. Los builds Next/OpenNext pasaron y los checks Application y Workers del estado final y del merge terminaron con éxito. Revisión interactiva local a 390 y 1440 px: navegación a marzo URBA y ficha de resultado recuperado, 14 filas de tabla, Top 14/fechas pendientes/ficha sin hora inventada, Provence/estadio/staff/59 jugadores y acceso a jugador con temporada explícita. Sin desborde de página ni errores de consola observados. Prueba de runtime local con Wrangler/workerd: `/__scheduled` 200 y `/api/live-monitor` 200, `shadow`, `writesResults=false`, `idle`, `delayed=false` a 00:37:14 UTC. Dieciocho rutas del build respondieron HTTP 200; es una comprobación aparte de la revisión interactiva. Bundle Wrangler dry-run válido, sin cambio de secretos.

## Publicación y comprobación pública

PR19 https://github.com/Vitolop1/RugbyNow/pull/19 publicado mediante merge `31ef6cc`. Workflow posterior https://github.com/Vitolop1/RugbyNow/actions/runs/39523515385 terminado con éxito: pasos de tablas oficiales, ambos calendarios LNR, URBA, 30 planteles, 30 instituciones, noticias, transmisiones, exportación completa y commit comprobados individualmente. Se ejecutó con `standings_only=true`: no demuestra escrituras de un resultado en vivo. El bot `ddc56f3` conserva los nuevos archivos; snapshot 00:50:57.644 UTC con 19 competiciones, 50 temporadas, 166 equipos, 1.980 partidos de base y 306 filas de tablas. Los calendarios oficiales adicionales se integran por separado, sin presentar su cantidad como filas nuevas en Supabase.

API pública contrastada: URBA 184 encuentros, 182 finales y 14 filas de tabla; Top 14 francés 63 encuentros fechados, 119 pendientes y 14 filas de tabla; Provence 59 jugadores de la edición 2026/27, estadio y cinco cargos deportivos. Revisión interactiva pública de los resultados de marzo URBA en escritorio; cuerpo técnico de Los Pumas en móvil, incorporaciones anunciadas etiquetadas y ausencia del staff XV tras cambiar a Seven. Sin desborde de página a 355 px efectivos ni errores de consola observados en esa navegación. Se conservó el tema claro elegido en el navegador. Capturas de comprobación guardadas fuera del repo en research/audit-2026-10-21. No equivale a revisar interactivamente todas las rutas del catálogo.

Cron productivo comprobado por `/api/live-monitor`: `scheduledAt` 05:25:23.754, 05:27:23.754 y 05:28:23.754 UTC del 21/10; recepción aproximadamente 0,65 s después. Las dos últimas observaciones prueban un intervalo de 60 s del scheduler. Todas devuelven `shadow`, `writesResults=false`, `idle`, `sources=[]`, `delayed=false`: no hubo lectura de una fuente deportiva dentro de ventana ni cambios de tanteador. La irregularidad del importador principal de GitHub sigue pendiente. El próximo contraste debe registrar origen → escritura → API → pantalla durante encuentros reales; un latido puntual no demuestra disponibilidad continua.

## Pendientes que no se ocultan

Vivo real y promoción controlada del recolector; calendarios completos y tablas oficiales de los torneos restantes; planteles/staff fuera de Francia; ampliar disponibilidad/movimientos con fuentes nuevas. Los playoffs de URBA y Francia no quedan completos por completar la fase regular. No hay cuenta sincronizada ni ingresos garantizados.


## Rediseño compacto de agenda — 22/10/2026

Implementado en `codex/agenda-competition-clarity`, basado expresamente en PR26 (`codex/agenda-first-home`), sin incorporar las ramas de SEO, vivo, fechas, escudos o selección editorial. Revisar primero PR26 y luego este cambio; no se fusionó ni desplegó código. Se reutilizó el avance local de `internationalBroadcasts.ts` conservando intacto su checkout de origen.

- Competiciones con borde/espacio moderado, acento verde, logo existente, conteo, enlace al torneo y contador LIVE/HT exclusivamente confirmado por estado. Escudos proporcionados y fallback por ruta, incluida falla cacheada antes de hidratación.
- Destacados se abre únicamente desde «Ver destacados», oculto al cargar; sin persistencia nueva. Conserva apertura al refrescar/navegar dentro de la agenda, fecha y filtros. No hay control vacío. Se conserva el selector editorial existente; el algoritmo alternativo del PR21 sigue separado.
- Logos de todas las transmisiones verificadas en la misma fila, deduplicados por proveedor, con detalle táctil de país, fuente, fecha publicada/comprobada y tipo de enlace. Índice exacto por competición/equipos/comienzo UTC y edición compatible; se propaga la temporada existente en la lectura de agenda. Sin derechos nuevos ni cambios de importadores, esquema o escrituras de Supabase. Las fuentes editoriales sin URL siguen identificadas como guía fechada, sin inventar enlaces.

Comprobado: 89 pruebas, TypeScript y build Next. Revisión interactiva local a 355/390/430/1024/1440 px (ancho útil menor por scrollbar), 40 partidos del 17/10 y ningún desborde horizontal ni imagen rota observada; un solo partido Pro D2 del 22/10 y día vacío 21/10. Apertura/cierre por clic y teclado, refresh con panel abierto, navegación y búsqueda; ES/EN/FR/IT y temas verde/claro/oscuro. Detalle Disney+ de Argentina y CANAL+ SPORT de Francia con fuente/fecha/tipo de enlace. LIVE 0–0, HT, FT, hora pendiente y fallback revisados con fixture temporal claramente rotulado en servidor local de desarrollo, retirado antes del build final; no hubo escrituras deportivas. Esto no acredita un vivo real.

Capturas fuera del repo: `../research/agenda-clarity-2026-10-22/` (desktop/mobile-after y states-local-fixture); antes: `../research/agenda-home-2026-10-21/`. El inventario sigue en 212 assets, sin descargas nuevas. Sin errores/warnings observados en consola durante esta revisión. No se verificó entrega de anuncios reales en localhost; IDs y unidades existentes se conservan. Pendiente aprobación del PR y comprobación pública posterior; no llamar publicado a estas capturas locales.

Comprobación adicional del build final servido con Next start: `/` y `/agenda` entregan los mismos 40 IDs de partido en HTML inicial, canonical raíz y Destacados oculto. Hidratación móvil de ese build: 40 filas visibles, panel oculto y sin desborde ni errores/warnings observados. API del día del fixture temporal comprobada sin registros de prueba.

## Auditoría operativa — 22/10/2026, rama codex/operational-audit

Se retomó desde `main` af5a567 sin incorporar los PR abiertos #20–#27 ni tocar las dos copias con cambios del dueño. Se reprodujo en producción que `/api/matches/16913oops` y `16913.5` devuelven el partido 16913. La rama exige ID entero completo y seguro, con regresión sobre el handler; se comprobó 400 local para ambos casos y 200 para ID válido con competición. No se alteraron datos deportivos.

Se añade una línea base reutilizable de lectura (`npm run audit:health`) y workflow manual con resumen/artefactos, sin otra tarea programada. La ejecución real pública de 13:08 UTC detectó el parámetro inválido aceptado, intervalos prolongados del scheduler y el feed ESPN fallido; no se ocultó la degradación detrás de HTTP 200. Resultados y límites públicos: `docs/OPERATIONAL-HEALTH.md`. Datos de cuentas Google quedan fuera de Git, entregados al dueño en un informe local privado.

90 pruebas, TypeScript y build Next correctos. Cloudflare/OpenNext no cambian. El monitor productivo sigue shadow/idle/sin escrituras; falta contraste de tres partidos reales. El workflow nuevo todavía no se ejecutó en GitHub y no se activó agente semanal. Cambios preparados para PR; sin merge ni despliegue. No interpretar este apartado como publicación posterior a PR19.


## Integración pendiente de aprobación — 1/12/2026

Estado vigente: rama `release/pending-improvements-20261201`, base b0b060a. Los 11 PR20–29/84 se conciliaron localmente, incluida regresión multipestaña reproducida y corregida. Evidencia actual y límites en [RELEASE-2026-12-01.md](RELEASE-2026-12-01.md). No publicado ni integrado a main. Las secciones fechadas anteriores son evidencia histórica. Próximo paso: aprobación del dueño y pipeline Cloudflare; después verificación pública y cierre con evidencia. Autopilot conserva observe, Medium, cuota incluida y un solo actor.


## Publicado y comprobado — 1/12/2026

El dueño aprobó expresamente integrar y desplegar las mejoras verificadas. PR106 integrado mediante a23d178c67ca3903cb5e066d340d8a7a13afedd0; Application checks y Workers Builds productivos SUCCESS. Cloudflare build cb97eaca-8c04-4f27-9198-2eb3bc368050, versión e11c0578-4cc4-4d2e-ab1f-1f4285af4717. No se ejecutó un despliegue manual alternativo ni se modificaron datos productivos.

Verificación directa de rugby-now.com: portada sin query con el nuevo control Hoy en1440/390px, agenda/alias con los mismos25 IDs deportivos (40filas con guía editorial) del17/10, TV, cuatro idiomas y claro/oscuro en1440/390/320px,16 escudos ProD2 de26px, sin errores de página, imágenes rotas ni overflow. API IDs inválidos400, entidades inexistentes404, PNG social200 y sitemaps sin lastmod inventado. Preferencias productivas9/9, incluidos fallos de storage y recuperación entre pestañas. Terceros publicitarios bloqueados, sin impresiones/clics simulados.

Monitor público: GET200, scheduler healthy, source idle, shadow/writesResults=false/databaseWrites0 y producción not-verified. Esto prueba el endpoint y latido actual, no partidos completos ni latencia deportiva. Capturas/reportes productivos: ~/.local/state/rugbynow-integration/production/ y copia Windows .autopilot-setup/production-evidence/; antes/después revisados en docs/evidence/release-20261201/.

PR20–26,28,29 y84 quedaron MERGED por su inclusión en106; PR27 se cerró con evidencia de que su head también es ancestro del merge, aunque su base dependiente no permitía marcarlo automáticamente. Se añadió evidencia de publicación a cada PR. Issue32 cerrado. Todos los11 pendientes resueltos; no quedan PR abiertos al comprobar.

Autopilot0.1.57 permanece observe, Codex cuota incluida, una tarea, builder/revisor Medium y sin gastos adicionales. La pausa por cuota se respetó y se renovó automáticamente: a las23:31UTC retomó Noticias86 con un único worker; portada85 conserva cooldown hasta2/12/2026 12:59:18EST. La aprobación de106 no autoriza merges de futuros PR.

Pendiente de herramientas, sin ocultar: tras adoptar recetas/verificador, pdd prove continúa Not proved porque clasifica el wrapper verify.formal_command como spec-model-only al no seguir sus procesos hijos, aunque los tests formales importan código real y las mutaciones causan aserción. No se alteró el verificador para omitir esa limitación ni se afirmó Proved. La reparación de ese reconocimiento debe revisarse separadamente sin interrumpir86. Permanecen sin acreditar vivo continuo, ingresos/entrega AdSense y métricas privadas. Noticias86 y las ligas/Sevens/campeones/estadísticas futuras no se presentan como publicados por106.

Detalle de la preparación y matriz por PR: [RELEASE-2026-12-01.md](RELEASE-2026-12-01.md).


## Reanudación operativa — 2/12/2026

PR109/112/113 publicados y verificados en rugby-now.com; Cloudflare Workers Builds y check de main9b41ceb pasaron. Noticias#86 conserva su código y queda bloqueada por el verificador. Corrección en rama fix/autopilot-verification-runtime:208 tests y recorridos reales verdes; revisión ciega completada sin bloqueos de código; prove Failed(exit1) por lock externo bloqueado y bootstrap separado NotProved. Ver docs/AUTOPILOT-VERIFICATION-RUNTIME.md. No integrar este borrador sin cerrar esas verificaciones. Timer observe se conserva; pausa de cuota persistente y hold86 permanecen.


## Entrega consolidada — 2/12/2026

PR114 adoptado en main0251474; rama release/consolidated-20261202 reúne PR116(bbb977c),destacados6d97b5c(issue117) y Noticias960167c/dd28228 recuperadas sin pérdida de worktrees. Reparaciones de identidad/vigencia/foco/alcances y almacenamiento con regresiones; ejecución completa del runtime y publicación en curso. Seguir docs/DELIVERY.md y recibo final de la entrega; no confundir preview con publicado. Autopilot temporalmente coordinado para una IA y futura reanudación observe.

## Autopilot 2.0 — checkpoint 4/12/2026

Rama `feat/autopilot-continuous-discovery`, árbol `/home/pc/rugbynow-autonomy-v2`. Implementados: calendario público de nueve sedes SVNS 2026/27, descubrimiento diario y monitoreo estricto en nube, prioridades P0/eventos y recuperación acotada del árbol LIVE3 #33. No afirmar publicación antes del despliegue. Conservar #33 y su trabajo original; no reiniciar investigación general. Próximo paso: concluir gates, revisión independiente, integración/publicación autorizada de esta entrega e instalar runtime revisado; mantener observe y aprobación futura.

PR #127: validación final completa aprobada, incluidos once recorridos de navegador y calendario 4 idiomas/3 temas. Revisiones independientes y evidencia en docs/evidence/autopilot-v2. Pendiente confirmar integración y despliegue real antes de declarar publicado.

## AdSense y valor original — checkpoint por cuota (4/12/2026)

Árbol `/home/pc/rugbynow-adsense-value`, rama `feat/adsense-original-value`, base `4f8b885`, producto `06a2f39`, interfaces PDD `8f2f871`, dirección permanente `9a14c11`, correcciones `2970552`. No está integrado ni publicado. Autorización vigente del dueño: publicar esta entrega verificada y pedir revisión AdSense después de comprobar las correcciones; no comprar créditos.

Implementado: /insights con comparador por competición/edición, PJ/G/E/P/PF/PC/promedios/forma y enlaces reales; guías/metodología, /editorial y confianza/about/privacy/terms/sources con cuatro idiomas y tres temas; sitemap/enlaces; /weekly UTC para resolver React418 reproducido; archivo /weekly/week-1 noindex. No activar anuncios: propiedad verificada no es Ready. No modificar pagos.

Comprobado: 257 tests nativos del primer corte, TypeScript, ocho tests dirigidos; Fresh Verifier aislado con mutación causal RED/restauración GREEN y weekly SSR idéntico en dos zonas. Corregido borde signed-zero con nueva regresión RED→GREEN (nueve dirigidos) en2970552; corregido lint heredado de SiteHeader con componente keyed por ruta. PDD Insights y sitemap PASS; lint PDD cero errores/aviso de receta protegida. Informe independiente `/home/pc/rugbynow-adsense-fresh/.local-qa/fresh-report.md`. La compilación/suite completa iniciada corresponde al código de06a2f39; últimos dos ajustes requieren validar artefacto final. Logs `.local-qa/delivery-*`, capturas antes `docs/evidence/adsense-value/before`, otras antes en `/tmp/rugbynow-adsense-before`.

Bloqueo real: guardia included_quota_exhausted; renovación1796423735 (2026-12-04 22:35:35 UTC;17:35:35 America/New_York). No lanzar más IA antes de renovar, comprar créditos ni cambiar proveedor. Timers anteriores restaurados observe con guardia; no interrumpir tareas ni perder este árbol.

Pendiente exacto: 1) recoger salida de la suite actualmente iniciada (no repetir checks que sigan válidos); 2) build final tras2970552, comprobación visual/funcional del artefacto final, reparar cualquier oráculo causal sin debilitarlo; 3) revisión ciega independiente (no ejecutada por cuota), prove honesto; 4) consolidar evidencia y revisión de PR, integrar normalmente cuando todos los checks pertinentes pasen, publicar Cloudflare y verificar https://rugby-now.com; 5) AdSense sesiónChrome197008 autorizada y publisher coincide. UI bloqueada/minimizada: pregunta asíncrona al dueño para restaurar ventana. NO se solicitó revisión. Al publicar comprobar Sitios→rugby-now.com y sólo con evidencia suficiente confirmar correcciones y Solicitar revisión. Hay alerta de pagos en cuenta: no entrar ni modificar facturación. GA4/GSC actuales no se leyeron; no inventar países, métricas o diagnóstico de bots. Reutilizar #46/#47/#41/#81/#100.

No repetir investigación: políticas y hallazgos están en docs/MONETIZATION-QUALITY.md. Baseline `.local-qa/public-baseline.json`: ads.txt/robots/sitemap200, publisher4088690490762441, adsnotapproved,0adScripts; weeklyReact4181440/390; weekly/week1muybreve. No afirmar resueltos derechos de fotos o CMP por un aviso propio de Analytics. Mantener todas las otras funcionalidades y futura aprobación humana.

## AdSense — reanudación verificada

PR #130: cuota renovada, revisión ciega completada y sus dos hallazgos corregidos; integración de snapshots origin/main e4dbbe5 sin conflictos. Build, tests, TypeScript y doce recorridos de navegador pasan sobre la versión consolidada. Evidencia docs/evidence/adsense-value. Pendiente confirmar publicación en Cloudflare y producción; no solicitar revisión AdSense antes de comprobarla. Mantener not-approved, observe y aprobación futura.
