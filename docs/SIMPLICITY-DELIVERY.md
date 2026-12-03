# Entrega121: simplicidad e identidad

Estado: implementada, en verificación; todavía no publicada.

- Rugby Hoy y Agenda: propósitos/canónicos separados, mismos partidos completos accesibles.
- Campeonatos: disclosure nativo con memoria personal por competición y edición; cuenta siempre visible.
- Noticias: rail de titulares manual, sin autoplay ni duplicación, fuente original, búsqueda y filtros.
- Traducción: motor local opcional, petición manual, caché por titular/fuente/idiomas, etiqueta y original recuperable; sin servicio externo. No equivale a traducción universal disponible en móvil.
- Apariencias: tokens compartidos para verde/claro/oscuro y logos sin marco blanco añadido. No se han borrado píxeles de imágenes originales.

Criterios: user_stories/simplicity-navigation.md. PDD: prompts/simplicity.prompt.md y dueños existentes. Evidencia antes/después: docs/evidence/simplicity-20261202/. El navegador publicitario se bloquea durante QA; no se simulan impresiones ni clics.

Inspiración revisada: https://www.promiedos.com.ar/ (prioridad partidos de hoy), https://www.rugbyrama.fr/ (jerarquía editorial), https://developer.chrome.com/docs/ai/translator-api (capacidad local y límites del dispositivo). Adaptación propia; no se copia diseño, código ni artículos. La investigación de otros portales conserva su cola existente.

No se cambia plan Cloudflare ni se compran créditos. Issue120 conserva el fallo1102 observado en la entrega anterior. La autorización actual no concede auto-merge futuro.
