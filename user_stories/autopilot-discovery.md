# Mantener RugbyNOW al día con Autopilot

As the RugbyNOW owner, I want Autopilot to recover interrupted work and prioritize verified coverage gaps, so that upcoming rugby stays visible while I retain control of publication.

## Acceptance criteria

1. La auditoría del catálogo muestra competiciones o ediciones próximas ausentes y discrepancias identificables de fechas y cobertura, usando la identidad de edición y el respaldo versionado.
2. Una fuente manual no dispara solicitudes. Un fallo parcial en una fuente habilitada produce un resultado de error y cero propuestas de issues en esa ejecución.
3. Los hallazgos crean como máximo dos issues diarios por el canal existente, reutilizan una huella estable y se ordenan por cercanía. Repetir la auditoría no recrea una incidencia ya registrada.
4. El dispatcher selecciona primero P0 y luego eventos verificados dentro de 14 días. Excluye trabajo cubierto, dependencias abiertas, aprobaciones y cooldown vigente. Un fallo transitorio no retiene indefinidamente la cola.
5. Si una ejecución se interrumpe, el dispatcher conserva los cambios y usa la misma copia verificada tras la recuperación de la reserva por PDD. El trabajo activo o sin checkpoint verificable queda retenido con explicación.
6. El monitoreo determinista usa cero turnos de IA. La investigación compleja respeta la cadencia, una sola tarea de IA, la cuota incluida y observe.
