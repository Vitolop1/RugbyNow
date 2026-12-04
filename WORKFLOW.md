---
mode: observe
allow_same_family_in_observe: true
base: main
label: pdd:autopilot
max_concurrent: 1
max_turns: 12
timeout_minutes: 30
max_cost_usd: 1
max_repair_rounds: 1
verify_command: "node scripts/verify-autopilot.mjs"
merge_strategy: merge-queue
trusted_users: ["Vitolop1"]
protected_paths:
  - .github/**
  - AGENTS.md
  - WORKFLOW.md
  - pdd.json
  - package.json
  - package-lock.json
  - supabase/**
  - data/**
  - scripts/autopilot/**
  - next.config.ts
  - wrangler.jsonc
  - custom-worker.ts
  - scripts/sync-*
  - scripts/update-*
  - scripts/export-*
  - scripts/rebuild-*
  - scripts/local-*
  - tools/dev-dashboard/**
  - scripts/verify-*
  - tests/**
  - .env*
  - .dev.vars*
hooks:
  after_create: "npm ci --prefer-offline --no-audit --no-fund"
  before_remove: ""
providers:
  default: codex
  reviewer: codex
  codex:
    family: openai
    cmd: ["/home/pc/.local/bin/rugbynow-codex", "exec", "--json", "--dangerously-bypass-approvals-and-sandbox", "-c", "model_reasoning_effort=\"medium\"", "-c", "features.multi_agent=false", "-"]
    read_only_cmd: ["/home/pc/.local/bin/rugbynow-codex", "exec", "--sandbox", "read-only", "--ephemeral", "-c", "model_reasoning_effort=\"medium\"", "-"]
    prompt_via: stdin
    account_pool: none
---

# RugbyNOW: PDD Autopilot 0.1.57

WORKFLOW.md de origin/main es la configuración ejecutable del motor 0.1.57. pdd.json conserva las recetas PDD y el historial de configuración 0.1.56, cuyo timer permanece detenido. No mezclar sus comandos ni reiniciar su reserva huérfana.

## Ejecución y cuota

Una tarea de IA simultánea, una reparación por entrega, treinta minutos por etapa y Medium habitual para implementación y revisión. High requiere una justificación de complejidad y un cambio explícito revisado; no es el valor predeterminado. Builder y revisor son sesiones independientes de Codex. Antigravity y Claude siguen instalados y excluidos.

Solo se permite autenticación ChatGPT y cuota incluida. El wrapper rechaza API keys, créditos adicionales, saldo distinto de cero o estado desconocido. Revisa la cuota antes de cada etapa y cada treinta segundos durante la ejecución; al llegar al 95% detiene únicamente su proceso y pausa hasta renovación. No compra créditos, no usa resets ni cuentas alternativas. PDD Cloud facturable queda inaccesible mediante un origen loopback sin servicio. El campo max_cost_usd es un límite técnico obligatorio del esquema, no autorización de facturación; nunca sustituye esos bloqueos.

El dispatcher y un lock global impiden IA paralela, incluso para investigación. Tick cada diez minutos; pausas de cuota guardadas en disco, sin repetir llamadas mientras están vigentes. Investigación IA como máximo semanal, solo cuando no hay otro turno y la cuota lo permite; probes, tablero y descubrimiento diario son deterministas. El único publicador de oportunidades es GitHub Actions; el proceso local solo informa. Métricas de tokens se conservan cuando el proveedor las informa; no equivalen a un costo monetario exacto.

## Cola y producto

Priorizar la entrega de mejoras verificadas antes de iniciar nuevas funcionalidades importantes; seguir docs/DELIVERY.md. Noticias #86 se conserva en la entrega consolidada de esta sesión y no debe reimplementarse. La portada#85 y competición#88 quedaron cubiertas porPR109; no reabrirlas por el cooldown histórico ni duplicar su trabajo. PR84 y el resto de PR20–29 quedaron integrados y verificados mediante PR106; issue32 está resuelta. No repetir esa auditoría. La prioridad vigente es Product Evolution3.0: próximos encuentros automáticos y usabilidad; ROADMAP.md y docs/PRODUCT-EVOLUTION-3.0.md conservan todo el alcance2.0. No duplicar PR existentes ni cambios activos. La misión complementaria está en docs/GLOBAL-RUGBY-MISSION.md: expansión global verificada,Sevens,campeones e históricos; conserva todas las prioridades y protecciones existentes.

## Calidad y publicación

Prompt propietario e historia antes de implementación; RED→GREEN para defectos, pruebas nativas, TypeScript, lint, escenarios PDD contra código y prove. No debilitar criterios ni sustituir un Not proved por PASS. Builds según alcance. Limitar procesos Next con CIRCLE_NODE_TOTAL=2 y ejecutar build y navegadores secuencialmente; no dejar un servidor dev durante el build. El turno86 agotó4GB al ejecutar verificaciones: preservar su código, no reiniciar en bucle ni elevar el límite de memoria para ocultar el fallo. Para cambios visuales: antes/después, 1440/390 px, claro/oscuro, cuatro idiomas y Playwright con publicidad externa bloqueada. Usar datos e imágenes autorizados y no inventar resultados, minutos, transmisiones ni actividad de usuarios.

Observe obligatorio. Ningún PR futuro se integra automáticamente; el dueño conserva aprobación de main, publicaciones e integraciones sensibles. Las autorizaciones puntuales de integración/publicación del dueño no habilitan auto-merge para futuros PR. Sin escrituras destructivas en producción, gastos adicionales, nuevas cuentas, UGC público o apuestas por inferencia. No modificar el checkout Windows original.

## Verificación ejecutable0.1.57

El parser de verify_command no ejecuta shell ni acepta &&. El comando directo ejecuta tests,TypeScript y todos los escenarios contra código. El gate nativo conserva lint/prove obligatorios antes del comando del repositorio. La receta integrada aprovisiona y comprueba su propio navegador/servidor3100:fallan si no están disponibles;no se declaran capacidades inexistentes. Conserva todos los grupos y recorridos anteriores,sin omitir aserciones. El ajuste local documentado del gate0.1.57 selecciona --target code,como exige este proyecto;no usa el intérprete alojado.

## Autopilot 2.0: descubrimiento y recuperación

La prioridad vigente es P0, luego eventos verificados próximos (14 días), prioridad editorial y disponibilidad; nunca el número del issue por sí solo. Revisar dependencias y PR existentes antes del turno. Un checkpoint interrumpido solo se reanuda en su árbol registrado tras validar identidad Git, lease y ausencia de procesos; una segunda interrupción exige revisión. No borrar trabajo ni liberar reservas por inferencia.

Descubrimiento de calendario diario en GitHub Actions, máximo dos nuevas tareas por día UTC con deduplicación entre issues abiertos y cerrados. Solo fuentes y ediciones del catálogo revisado; cambios remotos son pistas pendientes de contraste, no datos deportivos confirmados. No habilitar scraping de organizadores sin derechos. Monitoreo estricto cada cuatro horas, independiente de la PC. El roadmap completo permanece vigente. Ver docs/AUTOPILOT.md y docs/AUTOPILOT-CLOUD.md.

## Prioridad permanente: valor original y AdSense

Pedido del dueño del 4/12/2026: elevar calidad y originalidad es una prioridad principal junto con la confiabilidad. Después de incidencias P0 y eventos próximos, favorecer herramientas y análisis deterministas de resultados registrados, comparaciones útiles, guías originales y navegación clara. Reutilizar Insights y la metodología publicada; no producir artículos genéricos en masa ni ampliar cobertura por cantidad. Una ausencia o una muestra parcial siempre queda explícita.

Reutilizar #46 (rechazo y revisión AdSense), #41 (derechos de fotos), #47 (CMP), #81 (Search Console/país/intención) y #100 (estadísticas); no duplicar auditorías ni reconstruir entregas publicadas. Investigar periódicamente una oportunidad concreta de contenido original, fuentes permitidas, SEO o retención y convertirla en una entrega pequeña con criterios, pruebas y revisión. No modificar filtros permanentes de Analytics sin evidencia ni fabricar tráfico.

Observe y aprobación humana siguen vigentes. No activar anuncios por verificar el dominio ni cambiar not-approved sin confirmar Ready y consentimiento publicitario adecuado. El consentimiento de estadísticas no es una CMP certificada. No activar cuotas, apuestas, afiliados, contenido protegido o nuevas integraciones comerciales por inferencia. No solicitar revisiones repetidas de AdSense automáticamente: la autorización puntual de esta entrega no se extiende a futuras solicitudes ni a cambios de facturación.
