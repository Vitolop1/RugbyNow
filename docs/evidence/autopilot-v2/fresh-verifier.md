# Verificación independiente de Autopilot y calendario SVNS

Revisión `f18e279051efc9c225818b1f8bf6ea489be48103`, base `4865673`. Worktree separado en `/home/pc/rugbynow-autonomy-fresh`, con enlace a las dependencias existentes para pruebas nativas. Se revisaron AGENTS, las dos Stories, los prompts dueños y las referencias PDD de verificación y formal. El diff y estado Git del worktree quedaron limpios.

## Pruebas y comandos

| Comando desde el worktree | Resultado | Evidencia |
| --- | --- | --- |
| `pdd status --json` | Salida 0 | `pdd-status.json` |
| `python3 -m unittest discover -v -s scripts/autopilot -p 'test_*.py'` | 26/26 | `python-baseline.log` |
| `node_modules/.bin/tsx --test tests/autopilotDiscovery.test.ts tests/sevensCalendar.formal.test.ts` | 4/4, con las 26 pruebas Python ejecutadas también por el puente TS | `native-baseline.log` |
| `python3 scripts/autopilot/competition_discovery.py --offline --today 2026-12-04` | Salida 0, 5 brechas en 120 días, 0 fuentes consultadas, 0 errores | `discovery-offline.json` |
| `env -i HOME="$plan_home" PATH=/usr/bin:/bin PYTHONDONTWRITEBYTECODE=1 python3 scripts/autopilot/dispatch_v57.py --plan` | Salida 0, eligió #4 luego de excluir #7 por PR, #3 por dependencia, #8 por aprobación y #5 por checkpoint ausente | `dispatch-plan.json`, `dispatch-gh-commands.jsonl`, `run-probes.sh` |
| `bash .local-qa/run-review-findings.sh` | Reprodujo A, B, C, D | `review-findings.log`, informes JSON y script |
| `git diff --exit-code && git status --porcelain=v1 && git rev-parse HEAD` | Salida 0, worktree limpio en el SHA indicado | Verificado tras ambas restauraciones |

El CLI del plan ejecutó la entrada real con HOME temporal y un doble estricto de `gh` que solo admite cuatro lecturas de la fixture. Solo quedaron `ai.lock` y `dispatch.lock` en su estado aislado. El suite Python incluye su prueba de transporte HTTP loopback en puerto efímero. El verificador no lanzó servidor de aplicación ni navegador.

## Deliberate-Break Probe

Reproducir ambos con `bash .local-qa/run-probes.sh` (incluye el plan aislado). Los parches documentan las mutaciones. Cada prueba se ejecutó en un proceso nuevo y se restauró el archivo productivo antes de la segunda mutación.

| Regla | Mutación | RED | RESTORE → GREEN |
| --- | --- | --- | --- |
| P0 precede evento verificado | `scripts/autopilot/queue_policy.py:42`, cambia el rango del P0 de 0 a 2 | `python3 -m unittest discover -v -s scripts/autopilot -p 'test_formal_queue_policy.py'` devuelve 1. En `test_urgency_is_stable_across_input_orders` aparece `AssertionError: 6 != 10`. | `git restore --worktree -- scripts/autopilot/queue_policy.py` y mismo comando, 3/3. |
| Rechazo de ID repetido por el calendario visible | `lib/sevensCalendar.ts:17`, elimina `ids.has(String(row.id))` | `node_modules/.bin/tsx --test tests/sevensCalendar.formal.test.ts` devuelve 1. En `bounded corrupt catalogue worlds fail closed and leave inputs unchanged` aparecen dos sedes donde se esperaba `[]`. | `git restore --worktree -- lib/sevensCalendar.ts` y mismo comando, 3/3. |

Logs `queue-red.log`, `queue-green.log`, `calendar-red.log`, `calendar-green.log`, `commands.log`.

## Hallazgos reproducidos en el candidato

- **A. Fail closed ante un respaldo parcial.** `scripts/autopilot/competition_discovery.py:138` acepta tres listas vacías con timestamp vigente. Ejecutar `python3 scripts/autopilot/competition_discovery.py --offline --today 2026-12-04 --inventory .local-qa/snapshot-empty-but-fresh.json`. Devuelve 0, `ok:true` y cinco faltantes de competición. El checkout real contiene 19 competiciones, 50 temporadas y 2101 partidos. El publicador toma el snapshot versionado, por lo que un truncado válido publicado se convertiría en propuestas. Corregir y cubrir rechazo de vacíos o truncados verificables.
- **B. Fail closed ante identidad duplicada.** `scripts/autopilot/competition_discovery.py:196` valida ID y edición/ciudad, pero admite dos filas para un solo slug canónico/edición si cambian ID y ciudad. Ejecutar `python3 scripts/autopilot/competition_discovery.py --offline --today 2026-12-04 --catalog .local-qa/catalog-duplicate-identity.json`. Devuelve 0, `ok:true` y dos brechas. Rechazar esa identidad duplicada antes de auditar.
- **C. Diagnóstico ante fallo de fuente.** `scripts/autopilot/opportunities.py:320` expone dos propuestas de incidentes HTTP pese a que el calendario falló y AC2 pide cero propuestas. `bash .local-qa/run-review-findings.sh` simula dos consultas fallidas por ruta, un fallo de fuente y bloquea todo uso de `gh`; devuelve salida de aplicación 1, cero creaciones y cero llamadas GitHub. La guarda de escritura funciona. Vaciar también `proposals` en ese caso para alinear la salida con AC2.
- **D. Fail closed ante duplicados visibles.** `lib/sevensCalendar.ts:17` solo deduplica el ID. `node_modules/.bin/tsx .local-qa/calendar-alternate-identity.ts` acepta dos filas iguales en edición, sede y fecha al cambiar el ID. Rechazar identidades duplicadas en la frontera de renderizado.

## Qué quedó comprobado y qué falta

- Las pruebas nativas confirman el orden P0/evento, exclusiones, cooldown, deduplicación exacta, cap UTC con issues cerrados, cadencia semanal de intentos y pausa por cuota desconocida o agotada. La prueba de interrupción usa Git y un proceso real y conserva un archivo rastreado modificado y otro sin rastrear al reconocer el árbol exacto. También rechaza un árbol activo, base equivocada, ausencia de checkpoint y árboles ambiguos.
- La revisión del adaptador pinneado y del código instalado PDD 0.1.57 confirma que el motor llama a `claimIssue` antes del puerto `createWorktree`, hace heartbeat y respeta `observe`. El adaptador vuelve a validar el árbol y conserva su copia omitiendo el borrado. El flujo determinista precede a la guarda de cuota y no inicia un turno de modelo; la investigación local exige slot, pausa vigente y cuota, y usa Medium. Solo el workflow cloud invoca `--apply` con su token GitHub, permisos de issues e instancia serializada. El servicio local invoca `--inspect`; sus propuestas quedan en el reporte.
- El calendario comprueba nueve fechas civiles, atribución, cuatro idiomas, búsqueda y HTML SSR del componente. El gate del directorio real, ancho/tema/teclado, y `pdd prove` quedan a cargo del proceso principal.
- No comprobado en vivo en esta verificación: API GitHub, transferencia real del lease, scheduler publicado, web de producción, cuota real y turno IA. El test de recuperación prueba el árbol local, no un lease remoto. No se usaron credenciales, GitHub de escritura ni modelos adicionales.

**Dictamen:** el conjunto nativo es sensible a regresiones en ambas reglas mutadas. Corregir los cuatro hallazgos de frontera y volver a verificar antes de activar el publicador.
