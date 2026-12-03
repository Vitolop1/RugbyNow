# Entrega121: simplicidad e identidad

Estado de implementación: verificada localmente. La integración y publicación se confirman por SHA en el recibo de [issue121](https://github.com/Vitolop1/RugbyNow/issues/121); no se deducen de esta documentación.

- Rugby Hoy y Agenda: propósitos/canónicos separados, mismos partidos completos accesibles.
- Campeonatos: disclosure nativo con memoria personal por competición y edición; cuenta siempre visible.
- Noticias: rail de titulares manual, sin autoplay ni duplicación, fuente original, búsqueda y filtros.
- Traducción: motor local opcional, petición manual, caché por titular/fuente/idiomas, etiqueta y original recuperable; sin servicio externo. No equivale a traducción universal disponible en móvil.
- Apariencias: tokens compartidos para verde/claro/oscuro y logos sin marco blanco añadido. No se han borrado píxeles de imágenes originales.

Criterios: user_stories/simplicity-navigation.md. PDD: prompts/simplicity.prompt.md y dueños existentes. Evidencia antes/después: docs/evidence/simplicity-20261202/. El navegador publicitario se bloquea durante QA; no se simulan impresiones ni clics.

Inspiración revisada: https://www.promiedos.com.ar/ (prioridad partidos de hoy), https://www.rugbyrama.fr/ (jerarquía editorial), https://developer.chrome.com/docs/ai/translator-api (capacidad local y límites del dispositivo). Adaptación propia; no se copia diseño, código ni artículos. La investigación de otros portales conserva su cola existente.

No se cambia plan Cloudflare ni se compran créditos. Issue120 conserva el fallo1102 observado en la entrega anterior. La autorización actual no concede auto-merge futuro.

## Verificación de la entrega

230pruebas nativas,TypeScript,12historiasPDD anteriores preservadas y las doshistorias de Noticias/Simplicidad verificadas contra código,build completoCloudflare y todos los recorridos previos/nuevos:correctos. Nueva matriz36combinaciones de1440/390/320,ES/EN/FR/IT y3temas. La comparación completa de486encuentros entreHoy/Agenda conserva todos los IDs. Se incluyen casos de persistencia/pestañas/escritura denegada,hash de partido con campeonato plegado,fragmento inválido,controles antes/después de hidratación,carrusel con desplazamiento real,contraste de encabezados/navegación,traducción/caché/error/original y descarte de respuestas tardías.

FreshVerifier independiente en checkout aislado: omitir temporada falla conAssertionError;restauración exacta y2formales verdes. Revisión ciega read-only aprobada. `pdd prove --base origin/main --focused` devuelveNotproved3 por el cambio del verificador aún no confiado en la base; la receta integrada completa se ejecutó directamente y terminó0. No se sustituye ese estado porProved. Los recibosPDD deStories registran base+árbol modificado;la aplicación permaneció idéntica alcommit491485f durante la receta completa. Detalle estructurado en evidence/simplicity-20261202/verification.json.

Las capturas bloquean publicidad y terceros: las fotos remotas pueden mostrar el fallback previsto. La fuente original permanece enlazada. No se afirma haber probado el modelo nativo de traducción del dispositivo;el doble de navegador solo prueba el circuito de interfaz.
