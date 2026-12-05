# Fresh Verifier PDD

- Checkout aislado en Ubuntu WSL: /home/pc/rugbynow-calendar-fresh.
- Base: 3104d33b91de0789e3e50f2beae4248fda3a61be.
- Código revisado: a7a9da2b810b4f60d18cf66934aef8503a73e7b5.
- Se revisaron AGENTS.md, el contexto y criterio de vivo de RugbyNOW, el diff completo, los tres prompts solicitados y las dos historias completas. Las historias faltaban en a7a9da2; el coordinador las copió desde 544f667 como archivos locales. Con ellas, pdd status --json pasó de dos escenarios huérfanos a cero.

## Resultados reproducibles

Usé PATH=/home/pc/.local/bin:/usr/bin:/bin para Node, npm y PDD.

- node --import tsx --test tests/agendaCalendar.formal.test.ts tests/agendaNavigation.test.ts tests/liveExperience.test.ts tests/liveRefresh.test.ts → 17/17, salida 0 antes y después de la mutación.
- npm run typecheck → salida 0.
- pdd lint → salida 0. pdd lint --diff --base 3104d33b91de0789e3e50f2beae4248fda3a61be → salida 0, con advertencia por edición de pdd.json.
- git diff --check 3104d33b91de0789e3e50f2beae4248fda3a61be HEAD → salida 0.
- pdd test --target code user_stories/smart-calendar.md user_stories/live-experience.md → PASSED para ambas con las historias copiadas. El runner reporta dirty por los archivos nuevos en este checkout.

## Deliberate-Break Probe

Cambié temporalmente la comparación de mañana en relativeAgendaDay de shiftAgendaDate(today,1) a shiftAgendaDate(today,2) en lib/agendaCalendar.ts. El comando node --import tsx --test tests/agendaCalendar.formal.test.ts salió 1 (2/3) por AssertionError [ERR_ASSERTION] en tests/agendaCalendar.formal.test.ts:19:46. Valor real 'date', esperado 'tomorrow'. Restauré el archivo byte a byte en finally y corrí nuevamente los cuatro archivos nativos (17/17, salida 0). git diff --quiet HEAD -- lib/agendaCalendar.ts salió 0.

## Hallazgos

1. **Calendario.** El código real devuelve 0000-12-31 para shiftAgendaDate('0001-01-01',-1). isAgendaDate acepta ese valor y relativeAgendaDay('0000-12-31','2026-12-04') arroja Invalid calendar date. DailyAgendaClient llama chooseDate con ese día, lo acepta y lo escribe antes del siguiente render. AgendaPageView también admite el año 0000 en la URL. La cuadrícula formal sí comprueba los límites de las flechas de mes.
2. **Vivo.** Con una entrada de prueba de estado base LIVE y sourceUrl https://example.invalid/#rn_status=after-extra-time, dailyEntryState devuelve LIVE. Lo mismo ocurre con awarded. DailyAgendaClient deriva de ese estado la insignia y el borde, aunque el rótulo de fuente diga final. LiveStatusBadge aislado sí rechaza after-extra-time cuando el adaptador se lo pasa.
3. **Cobertura.** Los escenarios de código comprueban el mismo exit_code agregado para todos los criterios de cada historia. Las pruebas directas acreditan funciones civiles, URL, estados e idiomas del componente y refresco aislado. Teclado, preferencias, apariencia y transición LIVE→FT en todas las pantallas requieren evidencia adicional.

## Límites

Navegador, build, recorrido de usuario completo y pdd prove se dejaron al checkout principal por el alcance asignado. No se observó la frescura de producción. No se usaron credenciales, ni se hicieron commits, publicaciones o escrituras de base de datos.
