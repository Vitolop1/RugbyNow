# RugbyNOW — Product Evolution 2.0

Dirección explícita del dueño, 1 de diciembre de 2026. La prioridad inmediata es una transformación visual significativa: plataforma internacional moderna, atractiva, completa, rápida y práctica. No basta con correcciones invisibles. Conservar identidad propia y verde, precisión deportiva y densidad útil; la nueva instrucción permite modernizar jerarquía, composición, tipografía y espacios sin quedar atados al diseño anterior.

## Orden de producto

1. Rediseño visual: portada, editorial, resultados, navegación/búsqueda/filtros, pantallas grandes, móvil, claro/oscuro y publicidad integrada. Cada entrega cambia una experiencia visible completa y aporta antes/después.
2. Centro de partidos: resumen, forma y enfrentamientos realmente disponibles, estadio/árbitro/TV, después formaciones, cronología y estadísticas con evidencia por campo. Cuotas informativas solo con fuente y autorización exactas; sin apuestas ni enlaces comerciales.
3. Community: foro general, equipos/competiciones, comentarios, encuestas/predicciones gratuitas y perfiles/reputación. Primero contratos de autenticación, privacidad, moderación, seguridad, spam y denuncias; ninguna publicación pública de UGC por estar en el roadmap.
4. Contenido y estadísticas: aprovechar tareas existentes de mercado/lesiones/planteles/fichas/calendarios; ampliar históricos/rankings, videos oficiales, favoritos y notificaciones de forma progresiva y verificable.
5. Excelencia técnica y crecimiento: vivo, recuperación, proveedores, SEO, rendimiento, seguridad, accesibilidad, Analytics, internacionalización y retención. Un incidente de integridad real puede adelantarse; las optimizaciones invisibles ordinarias dejan pasar el rediseño.

## Próximas entregas

E01 transforma la primera pantalla de la portada; E02 transforma la página de Noticias. Son independientes: CSS de alcance propio, sin cambios incompatibles a archivos de comportamiento compartidos. La tarea #32 quedó cerrada. PR106 integró y publicó PR20–29 y PR84 en main (`a23d178`) con autorización expresa. Las próximas entregas requieren su propia aprobación. E03 unifica lectura de resultados tras E01; E04 moderniza una ficha de competición; E05 adapta la publicidad sin nuevos servicios ni impresiones de QA. Las tareas existentes de foco, vacíos, búsqueda, filtros y móvil se reutilizan sin duplicarlas.

No generar un nuevo sistema de resultados, preferencias o identidad por cada pantalla. Inspeccionar PR26/27/29 y reutilizar su comportamiento cuando esté en main; una propuesta pendiente no se trata como publicada. Ante conflicto de alcance, reducir la entrega visual al límite compatible o declarar la dependencia, sin cerrar ni alterar otros PR.

## Investigación permanente con evidencia

Fuentes: Rugbyrama, Flashscore, Sofascore, RugbyPass, ESPN, All.Rugby, Statbunker y r/rugbyunion, con posibilidad de añadir otras fuentes primarias relevantes. Inspección semanal acotada y capturas rotativas de dos sitios por semana, sin login, anuncios de prueba, extracción masiva ni elusión de bloqueos. Distinguir estructura observada, apariencia efectivamente capturada y propuesta propia. Títulos/metadatos no demuestran una función o diseño completo.

Lectura del 1/12/2026: [Flashscore](https://www.flashscore.com/rugby-union/) presenta competiciones fijadas/equipos y agenda; [Sofascore](https://www.sofascore.com/rugby) describe resultados, forma y favoritos; [Rugbyrama](https://www.rugbyrama.fr/) organiza noticias principales y flujo editorial; [RugbyPass](https://www.rugbypass.com/) combina noticias, partidos, guía de TV y directorios; [r/rugbyunion](https://www.reddit.com/r/rugbyunion/) muestra hilos, categorías y variantes compacta/tarjetas. Son referencias de oportunidad, no autorizaciones de reproducción. All.Rugby no pudo leerse con esta herramienta, Statbunker devolvió 403 y ESPN mostró una comprobación de acceso: no se inventan hallazgos ni se eluden esos límites.

Oportunidades propias: portada deportiva con información escaneable, editorial con contenido antes que diagnósticos extensos, ficha de partido progresiva según cobertura y comunidad organizada por identidad. No copiar código, textos protegidos, fotografías o composiciones literalmente; usar recursos propios o autorizados.

## Contrato de calidad y publicación

PDD: prompt propietario e historia antes de implementación, dibujo .ui.svg para pantallas nuevas/rediseñadas, criterios observables, tests automatizados, RED→GREEN para defectos, lint/test/prove con límites honestos. Capturas relevantes antes/después, 1440/390 px y extremos 1920/320 px, claro/oscuro, ES/EN/FR/IT, teclado, contraste y reduced motion. Las pruebas bloquean terceros publicitarios y no fabrican métricas deportivas o comerciales.

Observe permanece obligatorio. El dueño aprueba main y toda publicación; integraciones sensibles, gastos, migraciones productivas, UGC, notificaciones y fuentes comerciales requieren su autorización específica. No se rebajan tests o gates. No se interrumpen tareas activas.

## Progreso y promoción de la cola

Core elige la issue lista más antigua, no el color de prioridad: las tareas anteriores se conservan con `pdd:later`; solo E01/E02 se habilitan como siguientes, además de la tarea activa. Las dependencias `blocked by #N` conservan el orden. El sincronizador lee GitHub cada diez minutos y genera un tablero local; solo después de que todas las dependencias estén CERRADAS COMO COMPLETADAS y tengan PR integrado, puede promover una entrega no sensible. Cerrar una tarea como descartada no habilita descendientes.

Tareas sensibles nunca se promueven por calendario. Las propuestas nuevas tienen máximo dos altas al día; durante esta etapa se priorizan mejoras visibles. El backlog técnico permanece disponible ante incidentes probados y para fases posteriores. Ver [entregas concretas](EVOLUTION-ISSUES.md) y [operación](AUTOPILOT.md).
