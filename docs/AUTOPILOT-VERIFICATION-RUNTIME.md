# Verificador de Autopilot: revisión pendiente

Estado al 2 de diciembre de 2026: propuesta operativa con revisión técnica independiente completada; **pendiente de aprobación humana para integrar**. La aplicación y Product Evolution 3.0 ya están publicadas mediante PR109/112/113; este cambio no modifica la aplicación.

## Causa reproducida y corrección propuesta

El parser real de PDD0.1.57 rechaza `&&` en verify_command. El comando directo `node scripts/verify-autopilot.mjs` conserva tests nativos, TypeScript y todas las historias contra código. El gate nativo conserva lint y prove. El runner de navegador aprovisiona su servidor de producción y Chromium, confirma mediante IPC que el proceso propio tiene el puerto3100, y ejecuta secuencialmente todos los recorridos anteriores. Un puerto ocupado falla sin reutilizar ni detener su propietario. Se conserva la unión de24 patrones de las recetas anteriores y sus aserciones.

El instalador local fija estrictamente PDD0.1.57 y modifica únicamente `[pddBin, 'test']` a `[pddBin, 'test', '--target', 'code']`; preserva bytes, permisos y respaldo `.rugbynow-original`, rechaza formas/versiones desconocidas y respaldos conflictivos. Es un ajuste local, no una nueva versión oficial de PDD. El objetivo es cumplir el contrato de cuota incluida sin invocar el intérprete alojado. El respaldo instalado fue comparado con el paquete publicado en caché y coincide byte por byte.

No cambia observe, Medium, una tarea simultánea, protecciones, aprobación humana, límites ni bloqueos de credenciales y gasto. `max_cost_usd` sigue siendo un campo técnico del esquema y no autoriza facturación.

## Evidencia independiente

Fresh Verifier, sesión independiente de Codex Medium:208 tests nativos, TypeScript,10 historias contra código y lint pasaron. Las cuatro suites reales de navegador pasaron, incluyendo1440/390 y recorridos320 existentes, cuatro idiomas, ambos temas y486 encuentros cargables. Se corrigieron defectos reproducidos RED→GREEN de limpieza de procesos descendientes y conservación CRLF. Una mutación deliberada del código de salida del puerto ocupado hizo fallar la aserción `0 !== 1`; restaurada la implementación volvió a pasar.

`pdd prove --base origin/main`: resultado global **Failed (exit 1)**. La auditoría heredada no pudo escribir su lock fuera del entorno de aislamiento de la revisión. Además, las recetas propuestas y las capacidades ausentes quedaron **Not proved**: la base todavía contiene las recetas anteriores. Son estados distintos; ninguno equivale a PASS. No se debilitó ni omitió este control.

Los intentos de revisión mediante el wrapper salieron75 al no poder consultar la cuota (`quota_probe_unavailable`), aunque una consulta directa posterior informó cuota incluida disponible y saldo extra cero. Se preservó la pausa fail-closed. La revisión ciega independiente finalmente se completó en una sesión de solo lectura: no encontró bloqueos en código y exigió corregir la distinción Failed/Not proved anterior. Esa precisión ya está corregida. Falta aprobación humana para integrar y adopción de las recetas revisadas en main antes de reanudar#86 con esta propuesta.

Evidencia local conservada: `/home/pc/.local/state/rugbynow-verification-runtime/` y `.local-qa/fresh-verifier-nbcoz_ku/` dentro del worktree. Las capturas generadas al verificar se conservan localmente; no reemplazan las capturas históricas publicadas.

## Reanudación y recuperación

1. Comprobar cuota incluida con el probe determinista; nunca habilitar saldo extra, API keys ni intérprete remoto.
2. La revisión ciega y su corrección documental están completadas; obtener aprobación humana para integrar este PR protegido.
3. Tras aprobación y controles, integrar por PR normal y actualizar main con fast-forward.
4. Comprobar el ajuste local con `python3 scripts/autopilot/apply-pdd-code-target.py /home/pc/.local/lib/pdd-next/node_modules/@promptdriven/pdd`. Es idempotente y rechaza versiones distintas.
5. Reejecutar el gate desde la base revisada. Solo después responder al bloqueo de issue86 y archivar su hold del dispatcher con la evidencia; conservar historial y código de Noticias.

Para revertir el ajuste instalado, verificar primero versión, respaldo y que el archivo actual difiera únicamente en ese argv; restaurar los bytes del respaldo con reemplazo atómico. Mantener detenido el consumo de IA hasta disponer de otra solución revisada que no invoque el intérprete alojado. No cambiar la cuota o los tests para eludir el bloqueo.

## Observación productiva pendiente

El último sync-live consultado [46909608007](https://github.com/Vitolop1/RugbyNow/actions/runs/46909608007) falló en el descubrimiento de ar-urba-top14:0 filas de fuente. El proceso declaró degradación,0 partidos activos esperados y preservó los datos existentes. No se atribuye este incidente al despliegue sin evidencia. sync-matches46915952081, Application checks y Workers Builds de main pasaron. Investigar esta fuente sin inventar fixtures ni convertir una ausencia en éxito.
