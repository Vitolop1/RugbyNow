# Entregas de RugbyNow

Una mejora solo está entregada cuando está publicada y verificada en rugby-now.com. Estados:propuesto→en desarrollo→implementado→verificado→pendiente de aprobación→main→publicado→verificado en producción.

Antes de iniciar una funcionalidad importante,revisar PR terminados y preparar un grupo compatible. Partir de origin/main en una rama release,conservar commits/worktrees y resolver conflictos sin sobrescribir datos más nuevos. Una sola preview consolidada,preferentemente3117. Reutilizar evidencia válida; repetir lo afectado por integración o reparaciones.

PDD mantiene prompt,historia,casos y recetas. Verificar tests,TypeScript,escenarios contra código,build y recorridos reales. scripts/verify-browser-suite.mjs prepara su propio entorno,corre Noticias aisladas antes del build y conserva todos los recorridos; no omitir verificaciones por capacidades fingidas. Declarar Failed/Not proved con su causa; una receta nueva necesita revisión/adopción humana antes de ser base confiable.

Preparar un PR de integración que identifique commits/PR incluidos,pruebas,preview y pendientes. Dentro de observe,pedir una sola aprobación para el grupo compatible cuando corresponda. Sin autorización,no integrar ni publicar. La autorización explícita de esta entrega cubre#114,#116,Noticias#86 y destacados#117 verificados; no concede auto-merge ni publicaciones futuras.

Tras el merge,seguir Application checks y Workers Builds del SHA real de main,abrir producción con navegador limpio y comprobar funciones,datos disponibles y errores. Archivar capturas/recibos con SHA y enlaces. Cerrar únicamente tareas/PR cubiertos con evidencia. Si hay regresión crítica,recuperar la versión estable por el pipeline normal,sin forzar merges ni modificar destructivamente datos.

Restaurar Autopilot observe,Codex Medium,una tarea,cuota incluida y pausa fail-closed. Priorizar la siguiente tarea concreta solo después de verificar producción. La visión2.0/3.0/Global Rugby Intelligence y el backlog de Sevens,campeones,historia,fichajes,planteles,noticias y comunidad siguen vigentes; ninguna idea pendiente se presenta como funcionalidad publicada.
