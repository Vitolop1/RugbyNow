# Medir el recorrido de un marcador en vivo

Como responsable de RugbyNOW, quiero observar partidos identificados desde su
fuente hasta la ficha pública para detectar retrasos y saber qué pude comprobar.

## Acceptance criteria

1. El informe separa latido, lecturas y cambios deportivos. En LIVE o HT, una recepción de más de 120 segundos genera un hallazgo aunque el scheduler esté activo.
2. Dos ejecuciones fallidas consecutivas del mismo proveedor y competición generan un hallazgo. Una lectura válida cierra la racha y leer dos veces el mismo informe cuenta una vez.
3. La medición sigue sólo el partido y edición indicados. Acepta correcciones más recientes, señala respuestas antiguas y conserva el último marcador hasta un final explícito si la fuente deja de listar el encuentro.
4. Puedo limitar horarios, frecuencias y solicitudes para un máximo de tres partidos. El informe muestra la cadencia observada y deja las etapas sin evidencia como no disponibles.
5. La observación real queda pendiente si faltan cambios comprobados de tres competiciones distintas o alguna etapa del recorrido. Un replay local queda identificado en el informe.
