# Agenda: escudos y contexto de competición

Implementación de E03/#87 para revisión humana, no publicada en producción. Rama:feat/agenda-competition-context. No cambios de datos, proveedores o autenticación.

## Qué cambia y por qué

- Escudos de equipo38px en escritorio y32px en móvil, antes26px: identificación más rápida sin cambiar activos o identidades.
- Fecha→competición/edición→partidos también en próximos encuentros. Cada bloque enlaza calendario/tabla. Si se intercalan torneos, repite el encabezado para mantener el orden horario; no combina nombres o ediciones distintas.
- Navegación por selecciones,copas internacionales,Argentina,Europa,América,Oceanía,Seven y otras categorías solo cuando contienen registros. SRA pertenece a América. Los desconocidos quedan neutrales.
- Explorador nativo desplegable en móvil, con la misma selección y favoritos que escritorio. Todo el catálogo disponible sigue accesible.
- Texto grande en francés a320px ya no desborda la cabecera. Cuatro idiomas y tres temas conservados.

## Comparación de pantallas reales

| Vista | Antes | Después |
| --- | --- | --- |
| Día registrado390/claro | [Antes](before/recorded-day-390-light.png) | [Después](after/recorded-day-390-light.png) |
| Hoy1440/oscuro | [Antes](before/today-1440-dark.png) | [Después](after/today-1440-dark.png) |
| Día registrado1440/claro | [Antes](before/recorded-day-1440-light.png) | [Después](after/recorded-day-1440-light.png) |
| Hoy320/oscuro | [Antes](before/today-320-dark.png) | [Después](after/today-320-dark.png) |

[Explorador móvil abierto](after/mobile-explorer-open-390.png).

Las capturas previas son producción real con base consultada; las posteriores son la aplicación local compilada con snapshot de respaldo del repo. Sus fechas de actualización y cantidades de días pueden diferir: la comparación demuestra presentación, no igualdad de cobertura ni frescura de datos. No se inventaron encuentros ni se escribieron datos productivos. Se bloquearon terceros publicitarios.

## Verificación

207 tests, TypeScript, lint,11 historias PDD contra código y build Cloudflare exit0. Cinco recorridos browser existentes exit0; matriz final36 combinaciones1440/390/320×ES/EN/FR/IT×claro/oscuro/rugby con texto grande/espaciado cómodo exit0. Comparación de los486 encuentros alcanzables y favoritos/TV/fechas/estados sin regresiones. [Informe independiente](fresh-verifier.md).

RED real sobre producción: AssertionError porque faltaba contexto de competición en próximos. Mutación de tamaño38→16 produjo AssertionError; fuente restaurada y pruebas verdes. Propiedades ligadas a código verificaron729 combinaciones de orden/identidad/edición.

`pdd prove --base origin/main`: **exit3, Not proved** por receta nueva y adaptador sin confianza en merge-base; Formal bounded y real-host pasaron. No se afirma PASS global ni se debilitan criterios.

La revisión solicitó reforzar AC4: el recorrido final compara IDs y fechas exactas con la API para la liga seleccionada, comprueba que Todos restaura todas las filas y ejercita seguir→abrir desde Mis equipos→dejar de seguir. Mutar el predicado de selección para aceptar todos produjo AssertionError; restaurado pasó.

Siguiente tarea:[#115](https://github.com/Vitolop1/RugbyNow/issues/115), metadatos verificados de modalidad,género y edad, vinculada a#78/#110, diferida para conservar una tarea principal.

Revisión ciega final:aprobada tras corregir la cobertura de selección/reset/favoritos; sin bloqueadores adicionales. La limitación bootstrap Not proved se conserva.

## Probar el cambio

Abrir la preview del PR cuando esté disponible, o ejecutar npm run build y npm start en esta rama. En Rugby hoy, abrir un día registrado y recorrer próximos; entrar a Calendario y tabla; en móvil abrir Explorar rugby, seleccionar Pro D2 y volver a Todos los partidos; alternar idiomas, temas y texto grande desde Configuración. No requiere credenciales nuevas.

Revisión y aprobación humana antes de integrar o publicar. Noticias#86 y su código se conservan; el ajuste operativo#114 sigue independiente.
