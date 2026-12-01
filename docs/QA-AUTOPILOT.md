# QA de Autopilot y Product Evolution 2.0

Fecha: 1/12/2026. Copia Linux independiente de main 7cbacd953c3e5e2a2796db817b130bdf43d83f38. No se modificaron los checkouts Windows originales.

## Evidencia

- PDD core/observe guardado; un worker, una suite, 50%, límites 45 min sin progreso/dos horas/dos reparaciones; sin auto-merge. Sistema y tarea Windows configurados para recuperación y sin reactivar una detención manual.
- 137/137 pruebas base, TypeScript, siete historias PDD contra código y lint sin errores. No se alteró el test runner existente ni se eliminaron expectativas.
- Once tests del control operativo, con grillas de estado/razón de cierre/merge/aprobación y valores inválidos, deduplicación, cap diario/cola, fuentes y formatos de credenciales; cero llamadas externas en esos tests.
- Fresh Verifier independiente reprodujo guards ausentes (clasificación sensible, formatos de tokens y reconciliación de día), luego confirmó las correcciones. Mutación temporal de reconocimiento de huella provocó AssertionError y se restauró el archivo. Reportes privados en /tmp/rugbynow-verifier-* y /tmp/rugbynow-reverify-*.
- CLI de descubrimiento real: cinco GET de producción, sin escritura; inspección semanal inicial: nueve probes y dos oportunidades creadas. La dirección posterior amplió las fuentes a ocho, añadió capturas rotativas y difirió metadata invisible frente al rediseño.
- Chromium local: seis capturas iniciales de agenda/noticias/TV a 1440/390 px, favoritos y sitemaps; cero errores de página y 111 solicitudes externas bloqueadas. No hubo impresiones o clics de anuncios de prueba.
- Benchmark real acotado: RugbyPass capturado en escritorio/móvil con estructura editorial observable y recursos parcialmente bloqueados; Sofascore devolvió contenido de verificación de acceso pese a HTTP200, sin diseño verificable. El recolector diferencia ese estado y no elude restricciones. Fuentes textuales y límites documentados en PRODUCT-EVOLUTION-2.0.md.
- Primer worker: issue32/PR84, ocho pruebas Chromium, TypeScript/build y contraste RED→GREEN informados por el worker; CI Application checks y Workers Builds con éxito, sin auto-merge. El revisor independiente del worker encontró límite de cuota: no se declara revisión aprobada por esos checks.
- Cincuenta issues del backlog recuperados, dos oportunidades y veinte entregas Evolution. Tres criterios ya representados por PR20/22 no se duplicaron. Cola opt-in efectiva: #32 activa; #85 y #86 siguientes. Dependencias y autorizaciones sensibles retenidas.
- Tablero generado desde GitHub, timer de diez minutos; promoción requiere cierre completed y PR integrado, nunca approval=true. No cambia ni cierra tareas activas.

## Límites honestos

`pdd prove` de esta configuración puede quedar Not proved: verify.paths de Autopilot es una receta nueva y todavía no existe como receta confiada en main. Se ejercita directamente antes de proponer el PR. Los tres contratos de producto se identifican como propuestas futuras, sin declararlos operaciones activas ni inventar prompts consumidores implementados. La receta nueva de integración verifica el recorrido real de GitHub/PDD → CLI → tablero y sus guards; no afirma haber implementado Community ni el centro de partidos.

La revisión ciega final de la configuración no se declaró concluida. La integración de este PR requiere revisión humana. No se probó un reinicio de Windows ni continuidad con la máquina suspendida; se comprobaron tarea, proceso, linger, timers y un tick automático tras recuperación. No se verificaron datos deportivos en vivo, entrega/ingresos AdSense, métricas privadas ni nuevas integraciones.

Verificación independiente adicional: 2/2 tests de promoción con grilla de 120 combinaciones y 16 probes negativos. Mutación temporal de state_reason==completed causó una aserción real, restaurada; proveedor y recuperación confirmados con fronteras sustituidas.

## Revisión autorizada de PR105

WORKFLOW consolidado para 0.1.57: una tarea, Codex exclusivamente, Medium habitual, una reparación. Sin saldo de créditos extra ni claves API; estado desconocido bloquea, vigilancia de cuota cada treinta segundos y pausa al 95%. PDD Cloud facturable bloqueado por origen loopback. Validación del esquema con el loader de 0.1.57 correcta; 13 tests operativos, npm test, TypeScript, siete historias contra código, integración CLI real y systemd verify correctos. La receta nueva se ejercitó directamente; su confianza de merge-base solo se adquiere con la integración autorizada, sin falsear pdd prove. #84 conserva su revisión pendiente.

Revisión independiente final de la configuración0.1.57: recomendación de integración,13/13 tests y10 probes adicionales; lock real de actor/dispatcher, rechazo de créditos/saldo/desconocidos, parada propia ante error y umbral95%, cooldown85 y exclusión32. Gate real devuelve held-observe con comprobaciones verdes. Mutación temporal >=95→>95 hizo fallar aserción, restaurada. Reporte privado /tmp/rugbynow-v57-review-phnb1h9g/results.json. El chequeo periódico no es un límite transaccional del proveedor; no hay saldo extra ni API key habilitados.
