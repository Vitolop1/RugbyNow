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
verify_command: "npm test && npm run typecheck && pdd lint --diff && pdd test --target code && pdd prove --base origin/main"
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
  after_create: ""
  before_remove: ""
providers:
  default: codex
  reviewer: codex
  codex:
    family: openai
    cmd: ["/home/pc/.local/bin/rugbynow-codex", "exec", "--json", "--dangerously-bypass-approvals-and-sandbox", "-c", "model_reasoning_effort=\"medium\"", "-c", "features.multi_agent=false", "-"]
    read_only_cmd: ["/home/pc/.local/bin/rugbynow-codex", "exec", "--sandbox", "read-only", "--ephemeral", "-c", "model_reasoning_effort=\"high\"", "-"]
    prompt_via: stdin
    account_pool: none
---

# Reanudación: transición mínima a PDD 0.1.57

Esta cabecera prepara el motor oficial 0.1.57; no se activa hasta revisar e integrar este WORKFLOW en main. El 0.1.56 instalado se conserva para leer el historial, sin borrar su reserva huérfana ni detener systemd. Antigravity y Claude permanecen instalados y excluidos de la ejecución.

El campo USD es exclusivamente un límite contable del motor, no autorización de compras ni facturación: solo se permite la sesión ChatGPT existente con cuota incluida comprobada por el wrapper. Sin API keys, créditos extra, resets ni PDD Cloud facturable. Si la cuota falta o es desconocida, detenerse sin reparar en bucle.

Respetar el cooldown legado de #85 (2/12/2026 12:59 America/New_York) y conservar sus registros; #86 es la siguiente candidata cuando la transición sea aprobada. La clasificación aislada de #86 funcionó con Codex. Una clasificación no equivale a implementación verificada.

## Política heredada conservada

# RugbyNOW: PDD Autopilot en observe

Configuración autorizada el 1 de diciembre de 2026. Motor **core** de PDD 0.1.56; `pdd.json` es la configuración ejecutable. En esta versión, el YAML de proveedores de WORKFLOW corresponde al motor experimental vNext y **no configura core**. Este archivo define instrucciones de operación; no se inventa un presupuesto positivo para activar vNext.

## Ejecución y proveedores

- Ubuntu WSL2; copia independiente `/home/pc/rugbynow`, base `main`.
- Codex CLI nativo, sesión ChatGPT ya existente, sin API keys ni créditos extra. Builder y Blind Read-Only Reviewer son sesiones separadas del mismo proveedor; modo observe y aprobación humana obligatoria.
- Etiqueta opt-in `pdd:autopilot`; una tarea y una suite a la vez; 50% de recursos; 45 minutos sin progreso, dos horas por tarea y dos reparaciones como máximo. Tick cada diez minutos, sin llamadas de IA cuando no hay trabajo.
- Sin auto-merge, deploy, cambios de producción ni avisos externos. Los diagnósticos quedan locales (`report: draft`). Acceso al intérprete alojado no concedido: pruebas PDD contra código con cero llamadas IA; no presentar ese resultado como verificación del intérprete.
- Rutas protegidas y reglas de screenshots en AGENTS.md. Core añade su protección inmutable de política/manifiestos; observe retiene todos los PR para una persona.

## Verificación por trabajo

Actualizar prompt responsable e historia antes de cambiar módulos propios; reproducir RED en defectos. Ejecutar `pdd lint --diff`, `npm test`, `npm run typecheck`, `pdd test --target code` y `pdd prove --base origin/main`. Mantener las recetas `verify.paths` de main: ninguna se sustituye por un resultado simulado. Ejecutar build Next para aplicación y OpenNext para Worker/empaquetado. Toda falta de capacidad queda `Not proved` y bloquea la aceptación correspondiente.

Para interfaz, servidor local con `scripts/start-local-verification.mjs`, escritorio 1440 px y móvil 390 px, Playwright con terceros bloqueados y capturas antes/después. Artefactos fuera de Git en `.local-qa/`, enlazados o descritos en el PR. No generar visitas, clics ni impresiones publicitarias reales.

## Backlog y descubrimiento

`IMPROVEMENT_BACKLOG.md` conserva los 60 IDs originales y criterios. Las siete tareas publicadas no se reabren. Issues pendientes conservan ID, prioridad, dependencia, criterio y enlaces a PR relacionados. Dependencias externas quedan sin opt-in hasta contar con evidencia/acceso; nunca se inventa su resolución.

El servicio local de oportunidades ejecuta una revisión diaria acotada de rutas públicas y una inspección semanal de oportunidades/competidores con Codex de solo lectura. Máximo dos nuevos issues al día, deduplicados por huella estable y comparación con todos los issues/PR abiertos. No activa tareas con credenciales, datos productivos, compras, política o migraciones; esas propuestas esperan decisión humana. No hay extracción masiva ni elusión de bloqueos.

## Servicio y recuperación

Systemd mantiene el timer PDD y el timer diario de oportunidades; linger habilitado. Una tarea de Windows inicia WSL al iniciar sesión y un keepalive de WSL mantiene la distribución abierta. El keepalive solo sostiene WSL; no vuelve a activar Autopilot si una persona lo detuvo. Ver `docs/AUTOPILOT.md` para control, límites y evidencia.

## Product Evolution 2.0

La prioridad de cola vigente es E01/E02 y las mejoras visuales verificables, según docs/PRODUCT-EVOLUTION-2.0.md. Los incidentes de integridad reales conservan urgencia; el mantenimiento técnico ordinario queda diferido. No interrumpir claims activos. El tablero se sincroniza por lectura cada diez minutos; las fases sensibles nunca se activan por un timer.
