# Contexto de RugbyNOW

Última consolidación: 20 de octubre de 2026, a partir de pedidos del dueño y cambios verificados. Este documento guarda decisiones duraderas; los valores, URLs, credenciales, cifras de cobertura y estados de servicios deben verificarse en sus fuentes actuales.

## Producto y forma de trabajar

RugbyNOW quiere ser una referencia de rugby como Promiedos lo es de fútbol: agenda, resultados, tablas, clubes, noticias y dónde ver partidos. La prioridad es una agenda rápida y confiable de hoy y de los próximos encuentros registrados, también en fichas de equipos y competiciones. El dueño quiere crecer internacionalmente y generar ingresos; monetización y micro-SaaS son objetivos a evaluar, no ingresos ni productos ya validados.

Preferencias confirmadas:

- La raíz `/` es la agenda diaria completa: fechas, Hoy, filtros y todos los partidos válidos del día antes de recomendaciones. Reutilizar `AgendaPageView` también en `/agenda`, con su propio canonical; no crear una portada previa ni un botón obligatorio para acceder al listado. Respetar zona horaria y fecha explícita de URL.
- Destacados es completamente opcional: acceso discreto «★ Ver destacados» junto a los controles, panel oculto inicialmente, sin perder fecha ni filtros al abrir/cerrar o refrescar datos. No mostrar un acceso vacío. Presentarlo como recomendación editorial, no como importancia objetiva; la agenda sigue siendo principal. Los próximos encuentros se muestran directamente por día, sin limitarse a un enlace o a los destacados.
- Destacados inteligentes: selección inclusiva sin cupo de dos,con motivos verificables y separación entre general,personal y guardados. La agenda completa conserva su orden; el panel opcional respeta todos los filtros y alcances. No inferir situaciones deportivas sin evidencia. La función editorial heredada conserva compatibilidad,pero no limita la selección nueva.

- Interfaz verde, deportiva, compacta y legible, inspirada en Promiedos y El Nine: filas alineadas, horarios, marcador, escudos y competiciones reconocibles. Evitar grandes bloques decorativos y tarjetas gigantes. La noticia sí lleva tarjeta compacta con foto.
- Referencia visual más reciente: navegación lateral de competiciones, resultados centrados y banner publicitario vertical como El Nine; mantener el verde y la densidad de Promiedos. Monetización híbrida con AdSense existente y consulta de patrocinio directo; rendimiento y entrega de anuncios todavía no verificados.
- En la agenda general, mostrar juntos los logos de todas las transmisiones verificadas del encuentro entre países, sin exigir seleccionar territorio. Deduplicar señales y conservar país, fuente, fecha y tipo de enlace en un detalle táctil/accesible. Identidad, comienzo UTC y edición deben coincidir; no extender derechos generales de una liga a sus partidos.
- Pro D2 de Francia es una prioridad explícita, con sus 16 clubes, partidos y tabla. Mostrar el logo de la señal real por encuentro y país (ej. Disney+, ESPN o CANAL+), sin asignar derechos por la sola pertenencia a una liga. Rugbyrama es un medio, no una señal confirmada.
- Product Evolution 3.0 (pedido del 1/12/2026) actualiza la pelota: óvalo minimalista verde/blanco, movimiento discreto únicamente durante carga y quieta cuando no hay encuentros; respetar movimiento reducido. Evitar costuras gruesas y giro 3D. Configuración lleva una tuerquita compacta en la cabecera y el selector de idioma muestra banderas. En teléfono/vertical la navegación no debe requerir desplazamiento horizontal.
- Historial entre ambos equipos con resultados reales y cobertura explícita. El dueño también pidió formaciones: publicarlas cuando exista una fuente verificable, no como predicción inventada. Desafíos de rugby inspirados en Futbol11: primera versión con preguntas diarias, práctica y explicaciones; acceso discreto desde la agenda vacía y menú secundario. El pedido más reciente baja su protagonismo: agenda y resultados primero, interfaz minimalista para visitantes nuevos; no sumar funciones visibles por cantidad.
- Mismo estilo entre todas las páginas. Prioridad de Los Pumas, URBA y rugby argentino junto al internacional; ES/EN/FR/IT y zona horaria independiente del país de transmisión.
- Navegación de agenda: mostrar próximos encuentros automáticamente sin exigir filtros diarios. La navegación manual permanece como control complementario desplegable, con flechas de 44 px, fecha/calendario y Hoy. Evitar duplicar Ayer/Hoy/Mañana si las flechas y el retorno ya cumplen esas funciones. Al seguir Hoy, acompañar el cambio de día/zona; una fecha elegida explícitamente conserva su día civil al cambiar zona. Mantener filtros, preferencias y URL coherentes.
- Poder seguir clubes, elegir y ordenar ligas y cambiar la apariencia desde Configuración. Temas verde/claro/oscuro, texto normal/grande y espaciado compacto/cómodo. Preferencias locales funcionales; una cuenta es opcional y todavía no hay sincronización entre dispositivos.
- Noticias presenta primero los titulares y mantiene un acceso compacto al diagnóstico por fuente. El primer resultado de la edición filtrada ocupa la portada. El título conserva su idioma; la edad se calcula al abrir la edición y la fecha se muestra en la zona elegida. A 320 px, la foto principal debe tomar el ancho de su celda para que la proporción no provoque desborde. Si una foto falla antes de la hidratación, comprobar también el estado del elemento al montarlo para mostrar el isotipo. Ver [evidencia E02](evidence/news-e02/README.md).
- Tablas de puntos y últimos resultados desplegables. Mostrar hasta cinco resultados según los disponibles en la edición.
- Escudos auténticos en tablas compactas: marco uniforme de 26 px, imagen contenida y contraste conservado en verde/claro/oscuro; reutilizar recursos antes de descargar. Usar `TeamCrest` también en agenda, clubes y fichas. La identidad visual actual no debe reemplazar un escudo histórico por una coincidencia de nombres.
- Product Evolution 3.0 reemplaza el aviso diminuto: HOY con fecha completa y mensaje grande y claro «No hay partidos registrados para hoy», con Próximos partidos inmediatamente debajo, agrupados por fecha completa. Evitar espacio decorativo innecesario. Iconos de configuración y pelota con formas simétricas y limpias. En TV, radio y streams, mostrar accesos al canal original en la propia fila y el logo de YouTube cuando corresponda; no esconderlos solo dentro del desplegable de TV ni usar búsquedas como si fueran canales.
- TV, radio y streams ofrece señales confirmadas por encuentro y guías de plataformas u organizadores oficiales. El pedido del 3/12/2026 retira las alternativas externas sin verificación y conserva las fuentes y el país de cada confirmación.
- Respuestas en español claro con voseo, actualizaciones breves y decisiones concretas. Trabajar con autonomía dentro del pedido, conservar lo útil, comprobar el resultado y explicar pendientes reales. No detener cada decisión menor para pedir permiso.

Plantillas de temporada, fichas deportivas de jugadores, lesiones públicas verificadas y fichajes/renovaciones/préstamos/salidas están expresamente incluidos en el pedido del 20/10/2026. Diferenciar convocatorias, plantel de temporada y formación de partido; separar confirmaciones de rumores y fechar cada fuente. Los canales de YouTube verificados forman parte de los accesos de streams. IA y nuevos micro-SaaS no quedan autorizados por estas ampliaciones.

## Repo y orientación rápida

Repositorio: https://github.com/Vitolop1/RugbyNow. Sitio: https://rugby-now.com/. Next.js 16, React 19 y TypeScript; Supabase; empaquetado OpenNext para Cloudflare Workers. Comprobá versiones y comandos en `package.json`, no en esta nota.

En esta máquina existen dos copias:

- `C:/Users/PC/rugbynow/RugbyNOW`: checkout original con cambios previos del dueño que no se deben sobrescribir.
- `C:/Users/PC/Documents/ChatGPT/Pagina web de rugby/RugbyNow`: checkout usado para las reparaciones y publicaciones de esta conversación.

No es una regla universal de ubicación: verificá el checkout y su estado en cada sesión. No copies archivos de entorno ni sus secretos para trasladar contexto.

Mapa de entrada:

| Necesidad | Archivos principales |
| --- | --- |
| Agenda diaria, fechas y guía editorial | `app/agenda/DailyAgendaClient.tsx`, `lib/dailyAgenda.ts`, `data/rugbyAgenda.ts`, `pages/api/home.ts` |
| Calendario y tablas de competiciones | `app/leagues/[slug]/CompactLeagueClient.tsx`, `pages/api/leagues/[slug].ts`, `lib/supabaseSnapshot.ts` |
| Tabla oficial URBA y bonus | `lib/officialStandings.ts`, `lib/standingsOverlay.ts`, `scripts/update-official-standings.ts` |
| Noticias y fotos originales | `lib/news.ts`, `lib/newsServer.ts`, `scripts/update-news.ts`, `app/news/NewsClient.tsx` |
| Navegación, preferencias y apariencia | `app/components/SiteHeader.tsx`, `app/settings/AppearanceSettings.tsx`, `lib/usePrefs.ts`, `lib/usePersonalization.ts`, `app/components/AppearanceSync.tsx` |
| TV exacta por encuentro y país | `lib/matchBroadcasts.ts`, `data/match-broadcasts.json`, `scripts/update-match-broadcasts.ts`, `app/components/BroadcasterLogo.tsx` |
| Historial entre equipos | `lib/headToHead.ts`, `lib/headToHeadServer.ts`, `app/components/HeadToHead.tsx`, `pages/api/matches/[id].ts` |
| Desafíos diarios y práctica | `app/games/`, `lib/rugbyQuiz.ts`, `data/rugby-quiz.ts` |
| Publicidad | `app/components/AdvertisingPlacement.tsx`, `lib/advertising.ts`, `app/advertise/` |
| Guías oficiales y medición consentida | `lib/officialWatchDirectory.ts`, `app/components/OfficialWatchDirectory.tsx`, `lib/analytics.ts` |
| Escudos y recursos | `lib/assets.ts`, `public/team-logos/`, `data/visual-assets.json`, `docs/VISUAL-ASSETS.md` |
| Importación, ejecución y respaldo | `scripts/sync-flashscore.ts`, `scripts/sync-matches.ts`, `scripts/sync-live-runner.ts`, `.github/workflows/`, `scripts/export-supabase-snapshot.ts` |
| Descubrimiento limitado y salud de fuentes | `lib/matchDiscovery.ts`, `lib/sourceRecovery.ts`, `lib/providerPolicy.ts`, `scripts/report-import-health.ts`; flujo y límites en `docs/LIVE-RELIABILITY.md` |

## Lecciones que no hay que perder

- Las recomendaciones basadas en fases oficiales deben cotejar número, comienzo UTC y ambos slugs resueltos con una única fila de fuente. Un cruce condicional sin equipos identificados no acredita una final o semifinal para equipos supuestos; regresión en tests/matchHighlights.formal.test.ts.

- Si el navegador rechaza el acceso a `localStorage`, idioma, tema y zona horaria siguen operativos durante la navegación en la misma pestaña. La prueba de #32 ejercita errores de lectura, escritura y acceso en Chromium a 1440 y 390 px. Configuración usa textos que no dan por hecho el guardado.

- GitHub había desactivado importaciones por inactividad. Un despliegue verde no demuestra actualización de datos. Revisar workflow, variables de activación, ejecución real y artefactos. Los programas que inventaban reloj/finales no deben reactivarse.
- Una competición terminada puede abrir un cuadro de playoffs en lugar de posiciones. Esperar la tabla, seleccionar su fase regular y resolver el consentimiento que bloquee esa selección. Validar filas completas antes de reemplazar datos.
- Una copia con más partidos no necesariamente es mejor: puede pertenecer a otra edición o a un dump de prueba. No desplazar la temporada y tabla verificadas para rellenar un calendario.
- Supabase limita resultados por defecto; los respaldos y consultas amplias necesitan paginación estable. Una importación puede haber guardado datos aunque un paso posterior falle: inspeccionar la etapa antes de repetir escrituras.
- Validar también los IDs resueltos antes de guardar una tabla: 16 filas de fuente pueden convertirse en 15 si falla un club o dos aliases convergen. Pro D2 rechaza escrituras incompletas antes del upsert.
- El bootstrap de competiciones debe recibir los mismos FLASH_URLS seleccionados para el importador; el workflow ya pasa esa variable a Ensure configured competitions.
- Un día del mes o un marcador no identifica una fecha de competición: el parser debe exigir un encabezado explícito o una fuente oficial por encuentro. Pro D2 usa la fecha de LNR si coincide la identidad y el comienzo UTC.
- Los nombres parecidos no identifican el mismo club: Lions no es Old Lions; Lobos de Uruguay no es Lobos de México; un Universitario sin contexto puede ser ambiguo. Conservar IDs, edición y procedencia.
- La grilla de Horacio/Norte Rugby es una referencia editorial fechada, en hora argentina. No es un feed recurrente ni prueba de transmisiones de otra semana o país.

## Ampliación comprobada del 20/10/2026

- Tablas oficiales por edición: URBA 2026 (14), Pro D2 2026/27 (16), Top 14 francés 2026/27 (14), Champions (4 grupos de 6) y Challenge (3 de 6). LNR publica bonus total; EPCR publica diferencia, BO y BD, pero no PF/PC: conservar desconocidos como null. No recalcular puntos ni desempates oficiales.
- Pro D2: 240 cruces de fase regular, 30 jornadas verificadas. 88 con día publicado y 152 con ventana de fechas; no presentar las fechas provisionales de otro proveedor como confirmadas. Los encabezados de día de LNR prevalecen sobre la ventana nominal de jornada (J7 incluye sábado 17/10).
- Mundial masculino XV 2027: 52 encuentros del PDF oficial, 16 cruces condicionales, UTC según la ciudad anfitriona y su DST. La edición archivada 2025/2026 contiene el clasificatorio final para 2027 disputado en noviembre de 2025; no es la fase final.
- Planteles LNR de los 30 clubes de Pro D2 y Top 14: 1.590 jugadores con ID público estable. La descripción oficial identifica expresamente 2026-2027; se conserva en `seasonEvidence`. La revisión inicial solo había leído el encabezado y omitido esa evidencia. Sin una edición explícita, el parser sigue devolviendo directorio. No confundir pertenencia al plantel publicado con disponibilidad para un partido. Lesiones y movimientos tienen fecha, fuente y clasificación; un registro viejo no demuestra disponibilidad actual.
- La tabla oficial debe resolver IDs reales por slug del catálogo aun cuando no exista una caché previa: usar rangos temporales negativos hacía perder identidades en las tablas europeas. Un club sin identidad debe quedar sin publicar, no recibir un ID inventado.
- Algunos países comparten ID entre XV y seven. Fichas, estadísticas y resultados se separan por disciplina, con selector visible; no fusionar categorías por el nombre del país. El generador de perfiles no debe identificar seven por la presencia de una sola competición SVNS.
- Las escrituras de resultados se condicionan a la fecha de observación dentro del UPDATE, evitando que una extracción anterior sobrescriba otra más nueva. Un FT no vuelve a LIVE/NS. Aplazamiento/suspensión/prórroga conservan calificadores explícitos de fuente, sin inventar reloj.

## Límites y pendientes conocidos

El proveedor de resultados activo usa Flashscore; hay un adaptador de evaluación de API-Sports, pero no se comprobó una segunda fuente estructurada con credenciales ni conmutación automática. No afirmar independencia del scraping o cobertura mundial completa. Ver `docs/PROVIDERS-AND-PERSONALIZATION.md` para la auditoría, atendiendo a que sus primeras secciones describen entregas anteriores.

La consulta de pantalla cada 15 segundos durante partidos LIVE no equivale a datos de origen cada 15 segundos: los trabajos de origen tienen una programación distinta y pueden demorarse. Una ejecución sin partidos activos no prueba un marcador cambiando. La prioridad explícita más reciente es comprobar el vivo y recomendar una arquitectura confiable, con evidencia de origen, recepción y pantalla. Ver `docs/LIVE-RELIABILITY.md` para auditoría, correcciones y la migración propuesta; no afirmar que una tarea activa o un informe verde equivalen a latencia comprobada.

El dueño quiere un indicador rojo evidente junto al estado y el marcador durante un vivo confirmado, conservando texto accesible y movimiento reducido. Incidente comprobado del 23/10: cambios de selectores de estado y espera sobre un contenedor vacío pueden dejar candidatos NS sin actualizar aunque el job quede verde; comprobar también los candidatos iniciados sin observación. Detalle, regresiones y límites en LIVE-RELIABILITY.

Persisten algunas identidades de escudos editoriales sin verificar y límites de historial de resultados; ver `docs/VISUAL-ASSETS.md`. La cobertura de un catálogo verificado no equivale a todos los clubes del mundo.

El control del navegador volvió a estar disponible el 20 de octubre de 2026. Se comprobó la agenda vacía, la ficha con historial, el selector de idiomas y los desafíos en computadora y en una vista de 390 px; la práctica no reemplaza el progreso diario y una recarga lo recupera. Comprobar la disponibilidad actual al retomar: las verificaciones HTTP no sustituyen una revisión interactiva.

## Cómo se mantiene esta memoria

Actualizar este contexto cuando el dueño cambie una preferencia duradera o aparezca una lección demostrada; actualizar la documentación técnica cuando cambie el funcionamiento. Conservar decisiones actuales, referencias útiles y pendientes concretos, sin secretos, transcripciones completas ni registros redundantes por turno. No guardar inferencias como preferencias confirmadas. El pedido de recordar contexto no concede permisos permanentes para compras, publicación de cualquier cambio, mensajes ni trabajos en segundo plano.

Para repetir una línea base operativa, usar `npm run audit:health`; alcance, umbrales y limitaciones en `docs/OPERATIONAL-HEALTH.md`. Separar métricas públicas de cuentas privadas y conteos del snapshot de consultas directas a la base. Un run verde no acredita éxito de cada fuente: revisar el estado individual de feeds. Una consulta HTTP 200 tampoco acredita parámetros válidos; los IDs deben validarse completos, sin aceptar prefijos numéricos como hace `parseInt`.

## Prioridad de tráfico y publicidad real

Pedido del 21/10: priorizar tráfico orgánico y publicidad, trabajar con muestras representativas y consumo eficiente. Preferir menos páginas útiles a miles de fichas repetidas. Los cambios de esta etapa requieren una rama y PR para revisión del dueño: no hacer merge ni publicar código automáticamente, aunque existan autorizaciones de etapas anteriores. Métricas privadas de Google fuera de Git. Ver docs/TRAFFIC-MONETIZATION.md para decisiones, consentimiento publicitario, medición e indexación.

El dueño pidió optimizar con poco crédito y priorizar visitas y monetización. Mostrar solo publicidad real: se retiró el creativo de muestra de los espacios AdSense. Si no hay entrega, se oculta el espacio y se recupera el ancho; conservar /advertise para consultas directas. No afirmar ingresos, aprobación o inventario vendido sin comprobar la cuenta. Las fichas de equipos entregan su contenido en HTML inicial usando el mismo modelo que la API; las páginas /rugby-results y /rugby-fixtures incluyen encuentros reales en servidor, con horarios UTC explícitos y acceso a zona local en Agenda. Equipos inexistentes responden 404. Las métricas privadas y capturas de cuentas no se publican en el repositorio.

## Continuidad de cobertura y vivo — 21/10/2026 UTC

- URBA publica un endpoint estructurado utilizado por su propia página `/fixture`: `/api/fixture/championship/2025176`. El ID incluye 2025 pero las 26 fechas publicadas pertenecen a 2026: la edición se valida por las fechas explícitas, no por dígitos del ID. Los 182 resultados regulares coinciden con PJ/G/E/P/PF/PC de los 14 clubes; se incorporan 70 resultados que faltaban y se preservan los dos cruces posteriores de la fuente existente. Fase regular completa no significa playoffs completos. No se calcula una fórmula universal de puntos.
- Top 14 francés 2026/27: 182 cruces regulares de 26 jornadas oficiales; 63 con día publicado y 119 en ventanas pendientes. Se comparten las validaciones LNR con Pro D2 sin mezclar clubes, ediciones ni namespaces de IDs. Los enlaces pendientes llevan la competición correcta.
- Planteles 2026/27 de 30 clubes, 1.590 IDs únicos, fuente/consulta/edición explícitas; estadio y capacidad publicados por LNR para los 30 clubes. Primer cuerpo técnico verificado: Provence Rugby, cinco cargos de su página oficial, sin suponer que todos son head coaches. Boletín de Toulouse del 16/10: nueve jugadores en lesión/readaptación, sin diagnósticos ni recuperación inventados. Préstamo de Nadir Bouhedjeur confirmado por Provence, visible en ambos clubes.
- Nuevo monitor independiente de LNR en el Worker existente, cron de un minuto y R2 existente. Modo `shadow`, sin secretos nuevos ni escrituras de resultados. `/api/live-monitor` separa el latido del scheduler de las lecturas en ventanas deportivas. Sin partido activo, `idle` no verifica la fuente. No usa el reloj calculado del cliente LNR ni transforma el inicio pasado en LIVE. La promoción a recolector de marcadores requiere contraste de un vivo real y equivalencias verificadas; GitHub sigue siendo el importador productivo. Estado de publicación/ejecución y revisión interactiva en `docs/CONTINUATION-2026-10-21.md`.

- La hora desconocida solo permite reconciliar duplicados del mismo día: no habilita juntar partidos de distintos meses entre los mismos clubes. Se reprodujo la pérdida de un resultado regular al convivir con un playoff y se corrigió con una prueba de 184 encuentros URBA (182 regulares + 2 posteriores).
- Top 14 añade siete transmisiones oficiales LNR de la próxima jornada, exclusivamente FR con equipos/hora exactos. Aliases explícitos para clubes franceses y logo general CANAL+ documentado; no se extienden derechos a otros países.

- Cuerpo técnico de Los Pumas XV: comunicado UAR del 9/10 identifica a Contepomi como head coach y anuncia Ledesma/Edwards. Mostrar incorporaciones anunciadas como tales y restringir por disciplina; el ID compartido Argentina no autoriza mostrarlas en Seven.

- PR19 publicado y refresh completo 39523515385 comprobado; calendarios y planteles nuevos persisten en el snapshot automático. El cron Cloudflare emitió informes productivos con 60 s entre 05:27:23.754 y 05:28:23.754 UTC del 21/10. Fueron idle: confirma scheduler, no un vivo deportivo ni la corrección de la irregularidad del importador principal. Mantener esta distinción al retomar. Detalle y matriz en CONTINUATION-2026-10-21.md.

## Autopilot solicitado el 1/12/2026

El dueño autorizó un servicio continuo en Ubuntu WSL2, con issues y PR autónomos en observe, aprobación humana antes de main y sin gastos adicionales ni operaciones destructivas productivas. La copia Linux es independiente de los checkouts Windows. Configuración y límites: WORKFLOW.md; operación y estado: docs/AUTOPILOT.md. La preparación previa sin activación ya no describe este encargo; no se autoriza auto-merge.

## Dirección vigente: Product Evolution 2.0

Pedido explícito del 1/12/2026: priorizar transformación visual significativa, móvil y experiencia editorial; después centro de partidos, Community con autenticación/privacidad/moderación antes de UGC, y contenido/estadísticas. Investigación recurrente de Rugbyrama, Flashscore, Sofascore, RugbyPass, ESPN, All.Rugby, Statbunker y Reddit. No basta con cambios técnicos invisibles. Identidad propia, datos confiables, observe y aprobación humana se mantienen. Roadmap vigente: ROADMAP.md; detalle y límites: docs/PRODUCT-EVOLUTION-2.0.md.


- Preferencias tras fallo transitorio de guardado: una notificación real de localStorage de otra pestaña invalida la caché temporal y relee el valor actual; clear restaura defaults y sessionStorage no interviene. RED multipestaña es≠fr y GREEN en `tests/preferences-browser.test.mjs` (integración 1/12/2026).

## Usabilidad 3.0: contratos y regresión

La dirección de [Product Evolution 3.0](PRODUCT-EVOLUTION-3.0.md) actualiza la prioridad visual sin descartar el roadmap 2.0. Equipos: próximos encuentros primero y resultados separados; competiciones: próximos/calendario/resultados, temporadas y jornadas publicadas. `fixtureTimeline` agrupa por día en la zona elegida; `FixtureDayList` revela días completos y muestra totales. No imponer cortes ocultos de filas. Agen tenía quince cruces pendientes y el backend devolvía seis: `tests/teamFixtureAvailability.test.ts` reproduce el defecto y protege su eliminación. No hay identidad verificada Argentina XV en el snapshot actual; conservar la ausencia en vez de redirigirla a Los Pumas.

Los controles manuales de fecha y búsqueda de portada son desplegables: abrirlos en los recorridos automatizados antes de usarlos, conservando las verificaciones de favoritos, TV y persistencia. Capturar estados estables después de hidratación/carga; una captura de «Cargando» no prueba un día vacío.

Jornadas: no filtrar por el campo crudo `round` cuando el servidor resolvió un calendario distinto. Six Nations tenía tres partidos en jornada1, dos con round=6 de origen; `resolvedRound` preserva la asignación del servidor sin alterar la fuente. `competitionRoundAvailability.test.ts` y el recorrido de Six Nations evitan volver a ocultarlos. Exponer las jornadas disponibles también sin `scheduleMeta`; ese metadato describe la fuente enriquecida, no la existencia del calendario.


## Agenda con contexto de competición — pedido vigente del 2/12/2026

El dueño prioriza escudos más grandes y una jerarquía fecha→competición/edición→encuentros, junto a navegación por categorías verificadas accesible también en móvil. El marco26px anterior sigue siendo apropiado en tablas; esta iteración usa38px en filas de agenda y32px en móvil. La dirección del 3/12/2026 agrupa todos los encuentros intercalados de una competición, edición y modalidad en un único bloque por día local. Los bloques siguen el primer encuentro y las filas se ordenan por hora dentro del bloque. El día seleccionado respeta el orden manual de ligas. Super Rugby Américas pertenece a América, no a Argentina. No deducir género, edad, fase o modalidad desde equipos o nombres ambiguos; categorías futuras requieren metadatos verificados.

Verificaci?n de contexto: un slug regional desconocido no acredita su pa?s; usar identidades exactas del cat?logo o metadatos expl?citos. Las identidades del catálogo conservan su bloque aunque cambie el nombre de fuente (agendaCompetition.formal.test.ts).

## Simplicidad e identidad — dirección del dueño del 2/12/2026

Rugby Hoy (/): partidos de hoy y próximos inmediatos, con calendario completo accesible. Agenda (/agenda): exploración completa por fechas; conserva todos los encuentros y navegación complementaria. Campeonatos plegables con memoria personal por identidad/edición, nunca cambios globales. No crear destinos vacíos de Estadísticas/Fichajes: ampliar secciones cuando haya datos y utilidad reales. Mantener estrellas inteligentes, favoritos, escudos grandes y TV.

Noticias evoluciona con selección horizontal manual sin autoplay, fuente e idioma original visibles. Traducción local opcional por titular y par de idiomas, solicitada por el lector, con caché acotada y etiqueta automática; conservar original ante incompatibilidad/error. No habilitar servicios externos de traducción ni IA diaria. Separar la comprobación de wiring con doble de navegador de una traducción efectivamente ejecutada por el motor nativo, que depende del dispositivo. Los fondos blancos añadidos por CSS pueden eliminarse; no borrar píxeles blancos de escudos originales ni alterar su identidad. Fuente técnica: https://developer.chrome.com/docs/ai/translator-api .

Tres identidades: verde deportivo, claro neutral y oscuro negro/gris con verde acotado a acentos. Esta entrega tiene autorización puntual de integración/publicación tras controles; observe y aprobación humana para entregas futuras permanecen. Issue121 identifica el alcance; incidente productivo1102 sigue separado en120 hasta probar un remedio.

Carruseles: reservar anchos de pista que produzcan overflow real, comprobar scrollLeft tras el control y mantener los textos sr-only absolutamente posicionados dentro de cada tarjeta (position:relative). Se reprodujo que una etiqueta accesible con contenedor exterior ensanchaba el documento pese al overflow:auto del rail; verify-simplicity conserva la regresión sin ocultar la página con overflow-x:hidden.

Noticias: el idioma por defecto EN puede coincidir con el HTML servido antes de que su búsqueda esté hidratada. Esperar solo html.lang o el tema de la cabecera no acredita que esa pantalla tenga handlers. Reproducido en verify-simplicity: deshabilitar los controles hasta el mounted propio y comprobarlo reteniendo scripts. El contraste de navegación también se mide, porque CSS de módulos puede superar un selector global de igual especificidad.

Traducción local: en producción la APITranslator existía pero availability no respondía. La regresión real dejó el botón esperando indefinidamente. Acotar disponibilidad a5s,creación a45s ytraducción a15s;liberar sesiones incluso si llegan tarde y conservar original/aviso/control habilitado. No interpretar mera presencia deAPI como motor funcional. Evidencias translation-deadline-red.log y tests/newsTranslationDeadline.formal.test.ts.

Recorridos dinámicos: se observaron timeouts de networkidle al navegar equipos/WorldCup; un diagnóstico posterior confirmó la pantalla WorldCup con14partidos. No se atribuye a una API concreta sin registros. Evolution3 espera DOM,pantalla/idioma yfuentes,conservando cadaaserción, en lugar de asumir que una página con actualizaciones debe quedar sin tráfico. El detectorformal dePDD necesita imports separados reconocibles; al formatearlos estándar, identificó el módulo real que las pruebas ya ejecutaban.

Animación de vacío: Hoy pasó a tener encuentros el3/12 y dejó de renderizar la pelota vacía, como corresponde. El recorridoEvolution3 conserva sus tresaserciones de movimiento pero visita una fecha explícita sin registros(2030-01-01) y espera el estadoempty; no asume que Hoy esté vacío. El recorrido de regresión también mantiene el control de animación sobre la carga real retenida.

## Profundidad deportiva y CPU — dirección del 3/12/2026

Conservar simplicidad, temas e idiomas y publicar tandas útiles. Prioridad #120, después #90. Reutilizar #91/#92/#93 para formaciones, estadísticas y cuotas informativas; #59/#70/#100 para fichajes, perfiles e historia; #110/#115/#118/#111/#78 para Sevens, categorías, instancias decisivas, campeones y cobertura inclusiva. Sin probabilidades inventadas, enlaces de apuestas ni servicios pagos. Relacionar fuentes, ediciones y disciplinas antes de ampliar contenido.

Calendarios: los joins por fixture y lectura repetían cientos de miles de visitas. Los índices deben preservar la primera coincidencia de Array.find, edición, equipos, prioridad oficial y observaciones frescas por invocación. No memoizar marcadores ni tiempo entre peticiones. calendarCpu.test.ts y calendarCpu.formal.test.ts protegen trabajo lineal y conservación. El dashboard confirmó exceso de CPU, no memoria. Sin logs históricos no atribuir un Ray individual ni cada error al foco de trabajo medido localmente.

Worker local: el enlace raíz node_modules de un worktree impedía aplicar el override Next de OpenNext y producía 500 Dynamic require middleware-manifest. Con las mismas dependencias instaladas y directorios locales (hardlinks de ficheros, sin instalar ni editar paquetes), el baseline empaquetado respondió 200. No corregirlo cambiando el producto ni los límites Cloudflare. El inspector requiere esperar al Worker HTTP y un cliente WebSocket compatible; un puerto de inspección abierto no acredita SSR verificado. Lint debe recorrer las fuentes, excluyendo únicamente los artefactos generados .open-next, .wrangler y .local-qa cuando ya exista un build.

Enlaces directos: un partido futuro puede moverse al día elegido durante la hidratación del padre, después del montaje del grupo. El efecto basado solo en identidad perdía ese objetivo y lo dejaba plegado. Suscribirse a preferencias/hash y observar únicamente el grupo hasta que llegue el objetivo exacto; desconectar al revelar o desmontar. La apertura temporal no escribe preferencias y el lector puede volver a cerrarlo. El recorrido verify-simplicity reprodujo el artículo match-16954 oculto antes de la corrección.


## Estabilidad, TV y AdSense — dirección del 3/12/2026

Hoy sigue el día de la zona del navegador hasta que el lector elige una zona. Las flechas y el selector fijan un día civil en la URL; Hoy borra esa fecha para que una recarga siga siendo automática. La cabecera indica la fecha completa. La comparación de días para vincular TV de LNR usa instantes UTC, además del URL exacto de la ficha y las identidades. Regresiones en agendaNavigation y matchBroadcasts.

El dueño informó rechazo de AdSense por contenido de bajo valor. Mantener meta de propiedad y ads.txt, con la entrega bloqueada y estado `not-approved`. Analítica opcional y las consultas directas de patrocinio conservan sus propios usos. Antes de reactivar entrega, verificar estado Ready de Google y consentimiento mediante CMP certificado donde aplique. La solicitud de otra revisión requiere autorización del dueño. Dar prioridad a contenido original de utilidad sobre duplicación de titulares o textos genéricos. [Estado de sitios AdSense](https://support.google.com/adsense/answer/12170222) · [Políticas de editores](https://support.google.com/adsense/answer/10502938) · [Consentimiento de Google](https://support.google.com/adsense/answer/13554116).

## Descubrimiento y recuperación segura (4/12/2026)

Una reserva pdd:working no prueba actividad: LIVE3 #33 quedó así tras OOM del cgroup de 4 GiB. Recuperar solo con checkpoint, identidad Git, lease nativo y ausencia de procesos; preservar el mismo árbol y cambios inéditos. No aumentar memoria ni reiniciar en bucle. El calendario SVNS revisado distingue 2026/27 de 2026 y ofrece fechas civiles con atribución CC BY-SA; la API remota aporta pistas, nunca confirmación automática de datos deportivos. El publicador diario vive únicamente en GitHub Actions; la investigación local es semanal, report-only y comparte el único slot de IA. Procedimientos en docs/AUTOPILOT.md.

## Valor original y consentimiento publicitario

La prioridad de AdSense del 4/12/2026 exige herramientas/análisis originales con muestra y metodología, no volumen de artículos. Publisher verificado y ads.txt no equivalen a sitio aprobado; mantener not-approved hasta comprobar Ready y CMP aplicable. La elección actual de Analytics no es CMP certificada. No declarar bots por país ni activar exclusiones irreversibles sin evidencia. Continuidad y tareas reutilizadas en docs/MONETIZATION-QUALITY.md.
