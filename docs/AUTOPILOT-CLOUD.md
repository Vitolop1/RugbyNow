# Operación local y nube — Autopilot 2.0

Producción sigue en Cloudflare. GitHub Actions publica descubrimientos deterministas diarios (07:13 UTC, máximo dos issues nuevos por día) y ejecuta el monitoreo estricto existente cada cuatro horas (minuto 37). Son workflows del repositorio público con runners estándar; no usan modelos, secretos nuevos ni almacenamiento adicional de artifacts en ejecuciones programadas. El resumen del job conserva el resultado. Las frecuencias son programadas, no una garantía de ejecución puntual.

PDD Autopilot 0.1.57 sigue en Ubuntu/systemd, observe, una tarea, Medium y wrapper de cuota incluida. El timer y la tarea de Windows existentes funcionan con VS Code cerrado mientras Windows/WSL estén activos. PC apagada o suspendida detiene el desarrollo local; no detiene la web ni los workflows de nube. Cuota desconocida o 95% alcanzado detiene IA hasta renovación, sin créditos extra.

Se comprobó `codex cloud --help` y `codex cloud list --json` (lista vacía), sin iniciar tareas ni transferir credenciales. Codex Cloud permite tareas remotas con planes elegibles, pero no se verificó un entorno publicado capaz de hospedar este dispatcher, sus leases y su guardia local de cuota. No se activó un sustituto no verificado ni una API facturable. No equivale a declarar que la cuenta carece de acceso a Cloud.

Fuentes oficiales consultadas el 4/12/2026:
- [Codex con el plan ChatGPT](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).
- [Codex Cloud y entornos](https://help.openai.com/en/articles/20001545-using-codex-cloud).
- [Automatizaciones locales](https://learn.chatgpt.com/docs/automations.md?surface=app).
- [Agents API: facturación separada](https://developers.openai.com/api/docs/guides/agents-api/overview).
- [GitHub Actions: runners estándar en repositorios públicos](https://docs.github.com/en/actions/concepts/billing-and-usage).

El calendario público muestra nueve sedes verificadas de SVNS 2026/27, fechas civiles, fase, hombres/mujeres, fuente y licencia. No inventa partidos, equipos, pools, horarios, resultados o clasificaciones. La API de Wikimedia permite detectar cambios con atribución; los términos de World Rugby no autorizan scraping comercial automático. Las incorporaciones de partidos requieren datos verificables y derechos adecuados.
