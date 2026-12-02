# RugbyNOW: plan

Through: code

## Boundaries

Este roadmap no activa operaciones nuevas entre partes. E01/E02 reutilizan las lecturas existentes; una operación futura solo se adopta cuando existan su prompt consumidor, implementación y recorrido real.

## Proposed future boundaries

| From | To | What crosses | Contract |
| --- | --- | --- | --- |
| Experience | Match | match_summary.read | contracts/product-surfaces.md#match_summary |
| Editorial | Content | editorial_item.read | contracts/product-surfaces.md#editorial_item |
| Community | Match | moderated_discussion.read | contracts/product-surfaces.md#community_gate |

## Runs

| Run | Part | Slice | Stories | Needs | Shared surfaces |
| --- | --- | --- | --- | --- | --- |
| E01 | Experience | 1 | H1 | | |
| E02 | Editorial | 1 | N1 | | |
| M01 | Match | 2 | M1 | E01 | |
| C01 | Community | 3 | C1 | | |
| D03 | Content | 2 | D1 | E01 | |

## Prompts

Los prompts existentes siguen siendo responsables de sus módulos actuales. Cada issue de implementación debe definir o actualizar el prompt propietario completo, la Story y sus escenarios antes de escribir código; E01/E02 añaden prompt de pantalla y dibujo .ui.svg. No se declara que esos contratos o Stories futuros ya estén implementados. Los límites nativos se especifican con kind: native-only cuando corresponde.

## Integration and activation

Slice 1 entrega recorridos de portada y Noticias sobre los datos actuales, no maquetas desconectadas. Mantiene verify.paths y pruebas reales de navegador. Community comparte una sola identidad/persistencia y autoridad de moderación, aún por decidir en C01; no se crean bases aisladas por módulo. C03 exige proveedor/autorización aprobados, sesiones/revocación, autorización por recurso, CSRF/origen y bootstrap local verificable. La receta de recorrido integrado y transporte real se añade antes de habilitar cualquier escritura pública. Sin migraciones, credenciales ni proveedores pagos por inferencia.

## UX3: usabilidad antes que filtros

Entrega compartida de tres historias: `automatic-home-fixtures`, `team-upcoming-fixtures` y `competition-fixture-hub`. Contratos implementados: `fixture-timeline` (agrupación pura sin corte), `fixture-overview` (lista de días y progreso), `rugby-ball` (decoración). Adaptadores brownfield acotados a portada, equipos y `CompactLeagueClient`. No modifica contratos de comunidad, autenticación, proveedores o escrituras. Reutiliza #85/#88/#63 con #107/#108 y conserva E02 y todas las fases posteriores.
