# Product Evolution 2.0: entregas y dependencias

Dirección autorizada el 1/12/2026. E01/#85 y E04/#88 quedaron integradas porPR109 (publicación bloqueada por credencialCloudflare); E02/#86 está activa. #32 y PR84 quedaron resueltos. Los demás pendientes se retienen, no se borran. Los PR de cada entrega esperan aprobación humana.

| ID | Entrega | Seguimiento | Dependencias |
| --- | --- | --- | --- |
| E01 | Transformar la primera pantalla de la portada con una identidad deportiva moderna | [#85](https://github.com/Vitolop1/RugbyNow/issues/85) | Ninguna |
| E02 | Convertir Noticias en una portada editorial internacional visualmente atractiva | [#86](https://github.com/Vitolop1/RugbyNow/issues/86) | Ninguna |
| E03 | Rediseñar la lectura de filas de resultados y estados en vivo | [#87](https://github.com/Vitolop1/RugbyNow/issues/87) | E01 |
| E04 | Modernizar la ficha de competición como hub de calendario, tabla y equipos | [#88](https://github.com/Vitolop1/RugbyNow/issues/88) | E01 |
| E05 | Integrar publicidad y patrocinio en el nuevo diseño sin desplazar el contenido principal | [#89](https://github.com/Vitolop1/RugbyNow/issues/89) | E01, E02 |
| M01 | Crear una primera ficha de partido moderna con resumen, forma reciente y TV verificados | [#90](https://github.com/Vitolop1/RugbyNow/issues/90) | E01, E03 |
| M02 | Mostrar formaciones verificadas y distinguir plantel de convocatoria de partido | [#91](https://github.com/Vitolop1/RugbyNow/issues/91) | M01 |
| M03 | Añadir una cronología de partido y estadísticas con cobertura explícita | [#92](https://github.com/Vitolop1/RugbyNow/issues/92) | M01, M02 |
| M04 | Especificar cuotas informativas con fuentes autorizadas y separación comercial | [#93](https://github.com/Vitolop1/RugbyNow/issues/93) | M01 |
| C01 | Definir el perímetro de autenticación, privacidad y moderación de RugbyNow Community | [#94](https://github.com/Vitolop1/RugbyNow/issues/94) | Ninguna |
| C02 | Prototipar el foro y comunidades por equipo o competición sin publicar contenido de usuarios | [#95](https://github.com/Vitolop1/RugbyNow/issues/95) | C01, E01 |
| C03 | Implementar cuentas y perfiles mínimos en entorno de prueba tras aprobar el contrato | [#96](https://github.com/Vitolop1/RugbyNow/issues/96) | C01 |
| C04 | Preparar publicación moderada y denuncias para foros internacionales | [#97](https://github.com/Vitolop1/RugbyNow/issues/97) | C01, C03 |
| C05 | Añadir discusiones vinculadas al partido y a la noticia con moderación compartida | [#98](https://github.com/Vitolop1/RugbyNow/issues/98) | M01, C04 |
| C06 | Diseñar encuestas, predicciones gratuitas y reputación sin apuestas | [#99](https://github.com/Vitolop1/RugbyNow/issues/99) | C01, M01 |
| D01 | Ofrecer estadísticas históricas y rankings con temporada, muestra y reglas explícitas | [#100](https://github.com/Vitolop1/RugbyNow/issues/100) | M01 |
| D02 | Presentar videos oficiales y highlights con procedencia y derechos conocidos | [#101](https://github.com/Vitolop1/RugbyNow/issues/101) | E02 |
| D03 | Integrar un panel visible de clubes seguidos sin exigir cuenta | [#102](https://github.com/Vitolop1/RugbyNow/issues/102) | E01 |
| D04 | Diseñar notificaciones opt-in con controles y sin permisos anticipados | [#103](https://github.com/Vitolop1/RugbyNow/issues/103) | D03, C01 |
| G01 | Definir una medición de calidad visual y utilidad con datos y límites honestos | [#104](https://github.com/Vitolop1/RugbyNow/issues/104) | E01, E02 |

Reutilizar tareas existentes en la fase visual: [R31 teclado/foco](https://github.com/Vitolop1/RugbyNow/issues/62), [R32 estados vacíos](https://github.com/Vitolop1/RugbyNow/issues/63), [R33 búsqueda](https://github.com/Vitolop1/RugbyNow/issues/64), [R34 filtros compartibles](https://github.com/Vitolop1/RugbyNow/issues/65), [R37 móvil](https://github.com/Vitolop1/RugbyNow/issues/67) y [idioma de titulares](https://github.com/Vitolop1/RugbyNow/issues/82). No se crean duplicados.

## Ampliación global sin duplicados

| ID | Entrega | Seguimiento | Dependencias |
|---|---|---|---|
| R24 | Inventario y contraste global de fuentes | #78 | E01,E02 antes de promoción |
| S01 | Primera edición Sevens diferenciada | #110 | R24,E01,E02 |
| I01 | Campeón confirmado con fuente oficial | #111 | R24,E01,E02 |

Reutilizar #100 para históricos y #56 para noticias relacionadas. Nuevas tareas retenidas con pdd:later; el mecanismo existente solo las promueve al cerrar e integrar sus dependencias. Ningún estado declara publicación sin comprobación.
