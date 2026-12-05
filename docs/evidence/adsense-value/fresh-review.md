# Verificacion independiente de RugbyNow Insights

- Head `9a14c11173e375a9ecb48f90821304798a241656`. Base `4f8b885`.
- Worktree aislado `/home/pc/rugbynow-adsense-fresh` en WSL Ubuntu, dependencia instalada enlazada solo para correr nativos. Sin cambios rastreados al cierre.
- Alcance revisado: historia `insights-value`, prompts `insights-results` y `insights-editorial`, calculos, comparador, editorial/fuentes/privacidad, metadatos y archivo semanal.

## Comandos y resultados

| Comando | Resultado |
| --- | --- |
| `PATH=/home/pc/.local/bin:/usr/bin:/bin pdd status --json` | Obtuvo estado local, guardado en `.local-qa/pdd-status.json`. |
| `PATH=/home/pc/.local/bin:/usr/bin:/bin pdd lint` | OK, 21 prompts, 38 historias/escenarios, 6 dibujos, 0 errores, 0 advertencias. |
| `PATH=/home/pc/.local/bin:/usr/bin:/bin pdd lint --diff` | OK, 5 prompts, 6 historias/escenarios, 0 errores, 1 advertencia por `pdd.json`. |
| `PATH=/home/pc/.local/bin:/usr/bin:/bin PDD_RUNTIME_URL=https://127.0.0.1:9 pdd test --target code user_stories/insights-value.md` | PASS, entrega limpia `9a14c11`. El recibo verifica el exit code del proceso nativo; la cobertura de navegador se valida mediante la receta real aparte. |
| `node --import tsx --test tests/insightsResults.formal.test.ts tests/insightsValue.test.ts` | 8/8 antes y despues de la mutacion. |
| `git diff --check 4f8b885 9a14c11` | Exit 0. |

## Deliberate-Break Probe

Cambie temporalmente en el archivo real `lib/insightsResults.ts` el denominador de `pointsForAverage` de `team.played` a `(team.played + 1)`. Con `node --import tsx --test tests/insightsResults.formal.test.ts`, 4/5 quedaron verdes y el grid formal quedo RED con exit 1 y `ERR_ASSERTION` en `tests/insightsResults.formal.test.ts:126` (actual `0.6666666666666666`, esperado `1`). Restaure con `git restore -- lib/insightsResults.ts`, ejecute nuevamente ambos archivos (8/8 GREEN) y confirme `git diff --exit-code -- lib/insightsResults.ts`. Los recibos estan en `.local-qa/deliberate-break-{red,restored-green}.txt`.

## Reglas y bordes

| Regla | Evidencia |
| --- | --- |
| FT explicito, marcadores nulos y relaciones excluidos, cutoff UTC, identidad unica | Grid y casos nativos ligados a codigo de produccion. Sonda en `.local-qa/edge-insights.ts` confirma fecha valida bisiesta, fecha sin hora excluida el dia del corte y exactitud al cruzar 1 ms. |
| Deduplicacion previa a filtros, conflicto entre ediciones, separacion por IDs y disciplina | Casos nativos confirman copias equivalentes 12:00/12:00:00 y copias divergentes FT/LIVE o cross-edition. La sonda encontro el borde de cero con signo indicado abajo. |
| Totales, invariantes, perspectivas y medias exactas, hasta cinco recientes y empates | Tier 1, grid finito importando produccion y mutacion causal. Sonda confirma overflow excluye solo la edicion afectada con `MAX_SAFE_INTEGER + 1`. |
| Datos reales, enlaces, muestras independientes, fecha y cobertura honestas | Casos nativos cotejan Pro D2, identidad y marcadores con el respaldo. Revision de JSX confirma aviso de muestra diferente, distincion de instante del respaldo, comparacion opcional y limites de cobertura. |
| Fuentes, SEO, archivo, anuncios | Prueba nativa cubre los dos sitemaps, exclusion del template Week 1, traducciones y estado `not-approved`. Metadatos `noindex, follow` y las dos paginas WebPage se comprobaron en codigo. |
| Fecha semanal independiente de zona del host | Render React SSR del componente real con el respaldo y CSS ignorado por su loader, primero en TZ=Pacific/Auckland y luego TZ=America/New_York. `cmp` de todas las etiquetas `time`: exit 0. La cabecera y los articulos coinciden. El hook usa ingles en SSR y primer render, y sincroniza preferencias al montar. |

Hallazgo menor reproducido en esta revision: un FT con dos copias iguales salvo `home_score: 0` y `home_score: -0` termina con `conflictingIds: 1` y cero partidos. Ambas variantes pasan `validScore` y son el mismo puntaje, por lo que esperaba cero conflictos y un partido. `Object.is` distingue los ceros. El respaldo actual serializa el cero de forma canonica. Evidencia en `.local-qa/edge-insights.txt`. Se informo al agente principal.

## No probado en este worktree

Build, hidratacion y recorridos reales de navegador, suite nativa completa y `pdd prove` completo pertenecen a la corrida principal para reutilizar su servidor y evitar duplicar trabajo. Este render SSR aislado solo prueba estabilidad de timestamp y no reemplaza esa corrida. Sin interprete hospedado, servicios remotos ni entrega real de anuncios.

El agente principal confirmo la correccion del cero con signo en `2970552`, con regresion RED previa y 9/9 GREEN en su worktree. El presente probe independiente corresponde a `9a14c11`.
