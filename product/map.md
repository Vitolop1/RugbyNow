# RugbyNOW: map

Sentence: "Transformar RugbyNow en una plataforma internacional moderna, atractiva y útil, empezando por un rediseño visible y manteniendo datos deportivos confiables."
Size: large (2 CORE Stories, 6 parts)

## Parts

| Part | Folder | What it is |
| --- | --- | --- |
| Experience | app/ | Pantallas de agenda, navegación y diseño; enfrenta personas |
| Editorial | app/news/ | Noticias internacionales y videos; enfrenta personas |
| Match | app/ | Centro de partidos y adaptadores lib/; enfrenta personas |
| Community | planned | Foro, cuentas y moderación aún retenidos; enfrenta personas |
| Content | app/teams/ | Clubes, jugadores, estadísticas y personalización; enfrenta personas |
| Operations | scripts/autopilot/ | Descubrimiento, cola y tablero; headless, sin pantallas públicas |

## Stories

| Id | Part | Story | Tag |
| --- | --- | --- | --- |
| H1 | Experience | Como aficionado quiero entender hoy, resultados y próximos partidos en una portada moderna y legible para elegir qué seguir. | CORE |
| N1 | Editorial | Como lector internacional quiero encontrar primero noticias relevantes con fuente e idioma, en una vista editorial fácil de recorrer. | CORE |
| M1 | Match | Como espectador quiero contexto comprobado de un encuentro, sin confundir datos ausentes con hechos confirmados. | LATER |
| C1 | Community | Como participante quiero conversar y denunciar abuso en comunidades con privacidad y moderación claras. | LATER |
| D1 | Content | Como aficionado quiero seguir clubes y explorar estadísticas con temporada y cobertura explícitas. | LATER |

## Journeys

| Id | Journey | Stories |
| --- | --- | --- |
| J1 | Entrar → elegir día/competición → abrir partido → consultar contexto/TV | H1, M1 |
| J2 | Entrar a Noticias → filtrar → reconocer fuente/idioma → abrir original | N1 |
| J3 | Cuenta aprobada → comunidad → publicar → denunciar/moderar | C1 |
| J4 | Seguir club → consultar próximos partidos y forma | H1, D1 |

## Questions

| Id | Question | Recommendation | Example | Answer |
| --- | --- | --- | --- | --- |
| CQ1 | Qué proveedor y permisos exactos tendrá Community | Reutilizar infraestructura autorizada y revisar el contrato antes de activar | Sesión revocable y perfil público mínimo | |
| CQ2 | Retención y operación de moderación de contenido público | Minimización y capacidad de moderación comprobada antes de abrir UGC | Estados pendiente/visible/oculto con denuncia | |

## Rules to check

| Id | Owner | Rule | Verified By |
| --- | --- | --- | --- |
| DATA | Match | No inferir minuto, estado, formación o transmisión de una ausencia | Tests de identidad, ceros y cobertura; fixtures rotulados |
| RELEASE | Operations | Observe, revisión humana antes de main y activación sensible | Configuración guardada y PR/HEAD revisados |
| VISUAL | Experience | Cambio significativo con recorrido móvil/escritorio y antes/después | Playwright y capturas por entrega |
