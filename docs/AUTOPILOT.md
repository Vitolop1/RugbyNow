# RugbyNOW: operación de PDD Autopilot

Activado el 1 de diciembre de 2026 en Ubuntu WSL2. Copia independiente: `/home/pc/rugbynow`; repositorio `Vitolop1/RugbyNow`; sitio público `https://rugby-now.com`.

## Estado y alcance

PDD **core**, modo **observe** fijado en esta máquina. Tick cada diez minutos; un worker y una suite concurrentes; cuota de recursos 50%; límite sin progreso 45 minutos, dos horas por trabajo y dos reparaciones. Codex nativo usa la sesión ChatGPT existente; la CLI de GitHub usa la sesión autorizada de Vitolop1. No se configuran claves API, créditos adicionales, uso de resets facturables ni cuentas nuevas. Cuando la cuota se agota, el trabajo debe esperar.

Builder y revisión ciega son sesiones separadas de Codex. Se conserva el contrato de evidencia estricto, CI GitHub, tests existentes y recetas de main. Observe genera ramas/PR y comprobaciones; **nunca integra ni despliega**. Los cambios de infraestructura de este PR esperan revisión humana. Hasta integrarlo, los ajustes efectivos son locales y PDD muestra el aviso esperado de que main todavía no tiene Autopilot configurado.

Herramientas instaladas: Node 24.13.1, NPM nativo, GitHub CLI 2.106.0, Codex 0.172.0 y PDD 0.1.56 en `~/.local/`. Ubuntu es 26.04: Playwright 1.58.2 se ejecuta con el binario compatible de Ubuntu 24.04 (`PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64`) y dependencias nativas instaladas. El navegador real fue ejercitado; no se declara soporte oficial de esa combinación.

## Backlog

Se recuperaron 60 IDs. Siete ya publicados no se reabren; 50 issues nuevos conservan prioridad, criterio y dependencias; R05, R42 y R54 se vinculan a PR22/PR20 existentes para no duplicarlos. Cinco tareas externas quedan fuera del opt-in. Índice completo: [AUTOPILOT-BACKLOG.md](AUTOPILOT-BACKLOG.md). Primera ejecución: [issue 32 / R36](https://github.com/Vitolop1/RugbyNow/issues/32), errores de almacenamiento de preferencias.

Los issues listos llevan `pdd:autopilot`; `blocked by #N` impide tomarlos mientras su dependencia siga abierta. El orden de alta prioriza P0 y después P1/P2. Eliminar la etiqueta impide nuevas tomas; para un trabajo iniciado usar las opciones de control y revisar su claim antes de liberarlo.

## Ver mejoras y aprobar

Abrir [Pull Requests](https://github.com/Vitolop1/RugbyNow/pulls). Cada cambio de interfaz debe aportar capturas antes/después de escritorio y móvil, errores y limitaciones, comandos reproducibles y pruebas sobre el recorrido real. Los PR nuevos no cambian el sitio público hasta que los integres. No se promete URL de preview pública automática: depende de los checks/proveedores existentes del repositorio.

Para probar un PR localmente sin tocar el checkout de control:

```bash
cd /home/pc/rugbynow
git worktree add --detach ../rugbynow-review-NUMERO origin/main
cd ../rugbynow-review-NUMERO
gh pr checkout NUMERO --detach
npm ci
npm run dev:local
```

Los comandos crean un worktree de revisión y mantienen intacta la carpeta de control activa. Abrir `http://localhost:3100` desde Windows. El servidor local rechaza archivos de entorno con credenciales y bloquea accesos productivos mediante el preload existente.

Revisar Files changed, capturas, pruebas y checks del HEAD actual. Aprobar/solicitar cambios en GitHub y usar **Merge pull request** solo cuando estés conforme. Si el PR lo creó tu misma cuenta, GitHub no permite autoaprobar una review; tu acción manual de merge sigue siendo la aprobación del dueño. Autopilot no la sustituye. No habilitar auto-merge.

## Control desde PowerShell

```powershell
# Estado y logs
wsl -d Ubuntu -- /home/pc/.local/bin/rugbynow-autopilot-status
wsl -d Ubuntu -- bash -lc 'cd /home/pc/rugbynow && pdd autopilot logs 32 --follow'

# Detener nuevas tareas y descubrimiento; el paso actual puede terminar
wsl -d Ubuntu -- /home/pc/.local/bin/rugbynow-autopilot-stop

# Iniciar o recuperar siempre en observe
wsl -d Ubuntu -- /home/pc/.local/bin/rugbynow-autopilot-start

# Investigación periódica y evidencia local
wsl -d Ubuntu -- systemctl --user status rugbynow-opportunities.service --no-pager
wsl -d Ubuntu -- journalctl --user -u rugbynow-opportunities.service -n 30 --no-pager
```

Cerrar un visor `--follow` con Ctrl+C no detiene el worker. Los logs PDD están en `~/.local/state/pdd/autopilot/`; las inspecciones en `~/.local/state/rugbynow-opportunities/`. Ninguna credencial se guarda en Git. Los archivos de autenticación Linux tienen permisos 0600 y el directorio Codex 0700.

## Descubrimiento periódico y recuperación

Timer diario a las **09:15 America/New_York**, con dispersión de hasta veinte minutos. Inspecciona cinco rutas públicas sin ejecutar anuncios; dos fallos en días distintos producen una propuesta investigable, no una afirmación de caída continua. Una inspección de solo lectura por semana compara el código y observaciones públicas acotadas de Rugbyrama, Flashscore, Sofascore y ESPN con todos los issues/PR existentes. Máximo dos issues nuevos por día; huellas estables y similitud impiden duplicados. Tareas con cambios sensibles esperan intervención; solo propuestas seguras reciben opt-in. No se fabrican conclusiones si la evidencia es insuficiente.

`rugbynow-opportunities.timer` usa Persistent=true y límite de treinta minutos, 2 GiB y un CPU. Una escritura GitHub con resultado incierto conserva su huella; si aparece en la lectura completa siguiente se reconcilia. Si no puede determinarse, se retienen nuevas escrituras para evitar duplicarlas y se informa por journal; revisar los issues y el estado antes de reanudar. No borres la huella sin comprobar el resultado remoto.

La tarea Windows **RugbyNOW PDD Autopilot WSL** inicia Ubuntu al iniciar sesión, repite una comprobación cada cinco minutos, mantiene un keepalive sin ventana y reintenta tres veces si falla. Systemd tiene linger y timers habilitados. El keepalive no ejecuta start ni revierte una detención manual. El servicio vuelve después de reiniciar e iniciar sesión; no corre con Windows apagado o suspendido. No se reinició la PC durante la configuración: se verificaron la tarea en ejecución, el proceso keepalive y las unidades habilitadas.

## Comprobaciones y límites

- Base main: 137/137 tests, TypeScript, siete historias PDD contra código y lint correctos.
- Navegador local: agenda, favoritos, noticias, TV y sitemaps, 1440/390 px, seis capturas iniciales, cero errores de página y 111 solicitudes externas bloqueadas.
- Descubrimiento: tests de deduplicación, cap diario, fuentes admitidas y rechazo de secretos; grilla de valores inválidos y CLI real de cinco probes sin escritura.
- `pdd prove` de la configuración nueva debe volver a ejecutarse sobre un commit limpio. Una receta nueva no es confiada hasta que una persona la integre en main; cualquier `Not proved` se conserva como límite, nunca como pase. La integración operativa realiza sus lecturas y comprobaciones reales de acceso, sin declarar capacidades ficticias.
- El intérprete alojado PDD no tiene acceso confirmado para esta cuenta. Las pruebas `--target code` no requieren IA ni pago. No se envían trabajos facturables para resolver esa falta de acceso.
- No se verificaron aún precisión/latencia de un partido real, acceso privado a AdSense/CMP/Analytics, ingresos o derechos por territorio. Esas dependencias siguen explícitas en los issues.

Fuentes de operación: [PDD oficial](https://github.com/promptdriven/pdd#autopilot-on-your-own-repository) y la ayuda/código instalados de PDD 0.1.56, contrastados durante la activación.

## Product Evolution 2.0: estado de cola vigente

La dirección posterior del dueño prioriza una transformación visual significativa. Se añadieron veinte entregas concretas: E01–E05 visual, M01–M04 centro de partidos, C01–C06 comunidad, D01–D04 contenido/retención y G01 calidad/crecimiento. Se reutilizan seis issues de UX existentes. Solo la activa #32 y las siguientes E01/#85 y E02/#86 conservan opt-in; las anteriores no se borraron. Ver [PRODUCT-EVOLUTION-2.0.md](PRODUCT-EVOLUTION-2.0.md) y [EVOLUTION-ISSUES.md](EVOLUTION-ISSUES.md).

La investigación semanal incluye ocho portales y capturas privadas rotativas de dos por semana, con límites y bloqueos registrados. El máximo de dos nuevas oportunidades usa el día civil de America/New_York. El tablero se actualiza cada diez minutos en `/home/pc/.local/state/rugbynow-opportunities/PROGRESS.md` y `C:/Users/PC/rugbynow/.autopilot-setup/PROGRESS.md`. El sincronizador nunca promueve integraciones marcadas para aprobación; exige dependencia cerrada como completada y PR realmente integrado. Retiene máximo tres tareas opt-in abiertas y promueve como máximo dos por tick.

Las unidades efectivas se conservan para revisión en `scripts/autopilot/systemd/`, junto con los wrappers locales de inicio/detención/estado y el proveedor de suscripción. Un cambio aprobado de estos archivos requiere reinstalarlos explícitamente; integrar un PR no modifica por sí solo servicios del sistema.

Límite observado en la primera ejecución: PR84 construido, CI y suite nativa correctos; su revisor independiente agotó la cuota incluida de Codex. Autopilot conserva el trabajo para reintentar al recuperarse la cuota; no se habilitaron créditos. No se declara revisado el PR por tener CI verde.

Recuperación comprobada: el primer cliente WSL terminó con STATUS_CONTROL_C_EXIT y se observaron ticks retrasados; se añadió el trigger Windows de cinco minutos y un keepalive que solo solicita ticks vencidos cuando el estado guardado y pdd.json siguen habilitados en observe. El journal confirmó un tick automático posterior. Esto no prueba continuidad con la PC apagada, suspendida o sin sesión de usuario.
