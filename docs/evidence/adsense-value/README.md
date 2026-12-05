# Valor original y preparación AdSense

Entrega PR #130. Insights permite comparar dos equipos con finales registrados por competición/edición y consultar cada partido. Diez métricas y tres guías originales por idioma, método/cobertura claros y cuatro idiomas/tres temas; ninguna posición oficial o predicción inventada. Editorial, About, Privacy, Terms y Sources explican autoría, contacto y límites. El archivo semanal se identifica como histórico y sus fechas usan UTC explícito; Week 1 queda noindex/follow.

Verificación: tests nativos, TypeScript, build Cloudflare y doce recorridos de navegador. El nuevo recorrido cubre 24 combinaciones, SSR sin JavaScript, comparación y muestras, enlaces de edición, cinco páginas informativas, canónicos/JSON-LD, fuentes, contraste, archivo semanal y cero intentos publicitarios. Las capturas before son de producción previa; after, del artefacto compilado. La guardia mantiene not-approved.

Fresh Verifier aislado: mutación del denominador provocó RED y restauración GREEN; comparó SSR semanal entre dos zonas horarias. Se corrigió equivalencia 0/-0 con regresión causal. Revisor ciego separado revisó artefacto/contratos y pidió dos ajustes de copy, corregidos: tablas no siempre oficiales y archivo histórico visible. El enlace de competición conserva el nombre exacto de la edición. También se distingue generación del respaldo de publicación.

El primer runner terminó con error de sintaxis en la nueva aserción de edición; los once recorridos anteriores pasaron. Tras corregir ese script, node --check y ESLint pasan y el recorrido completo restante pasó las 24 combinaciones sobre el mismo artefacto compilado. El recibo original fallido se conserva junto al reintento verde; no se cambió ningún resultado esperado.

PDD contra código pasa. `pdd prove` conserva Not proved porque las recetas protegidas cambiaron respecto a la base; no se desactiva el control. Las recetas reales se ejecutaron directamente y se adjunta su evidencia. No se afirma aprobación de AdSense, CMP configurada, derechos comerciales de fotos resueltos ni crecimiento de tráfico por esta entrega. Esos controles siguen en sus tareas existentes.
