# RugbyNow — Global Rugby Coverage & Continuous Intelligence

Dirección permanente incorporada el2/12/2026. Complementa Product Evolution2.0 y Usabilidad3.0; no reemplaza tareas visuales ni interrumpe Noticias#86. Una IA simultánea,CodexMedium,observe,cuota incluida,pausa95%,sin compras,créditos extra,APIkeys facturables o intérpretePDDCloud.

## Cobertura y evidencia

Descubrir progresivamente ligas nacionales/segundas divisiones,regional,copas,XV,Sevens,femenino,juvenil/M20,olímpico,universitario/amateur relevante,emergentes y cambios de nombre/formato. Considerar Europa,Sudamérica,Norteamérica,África,Asia y Oceanía. Una fuente o noticia general de rugby no certifica cobertura de cada modalidad.

[Inventario inicial de catálogo](coverage/catalog-snapshot.csv):19identidades registradas en el snapshot,con ediciones,filas y URLs de origen contadas; alcance solo snapshot,no overlays/DBactual ni universo internacional. Todas requieren comprobación de cobertura. Un torneo no encontrado en esta lista no se declara inexistente. #78 extiende el inventario determinista con estado existente/parcial/faltante/pendiente,IDs,disciplina,categoría,temporada,fuente,licencia/condiciones,fecha de comprobación y campos disponibles. Faltante exige un catálogo primario externo fechado y ausencia contrastada; cero resultados de red nunca equivale a cero partidos. No importar ni publicar automáticamente torneos sin datos fiables.

## Primeras entregas y dependencias

- #78(R24):inventario y contraste de fuentes de solo lectura; base para expansión. Reutilizado,sin issue duplicado.
- #110(S01):primera ediciónSevens con próximos/resultados/fases y categorías separadas. Después deR24 y Noticias; no aplicar reglas deXV a grupos/eliminatorias de7s.
- #111(I01):tarjeta de campeón de una edición con confirmación oficial explícita,fuente y fecha; estados pendientes/contradictorios no celebran. Después deR24.
- #100(D01):históricos,palmarés,récords,rankings,comparadores,anotadores,efemérides e historia de competición con cobertura y reglas explícitas. Conservar dependencias actuales y primera edición acotada.
- #56(R22):noticias vinculadas a la identidad y acontecimiento correctos,sin duplicar la portada editorial activa.

## Inteligencia deportiva sin inferencias inventadas

Campeón,clasificación/eliminación,playoffs,ascenso/descenso,récord,racha,sorpresa,final/clásico,clasificación internacional y retiro requieren regla específica y evidencia verificada para su edición/categoría. Nunca declarar campeón por liderar una tabla o un marcador aislado. Guardar origen,fecha y correcciones. Una estimación o cálculo se diferencia de una proclamación oficial. Vincular noticias disponibles sin copiar cuerpos protegidos.

Después de las primeras entregas,evaluar calendario de grandes eventos,resumen semanal,radar editorial,escenarios matemáticos,comparadores,mapas,línea temporal de campeones,alertas históricas,fichajes y nuevas ligas. Encuestas,predicciones gratuitas,personalización y notificaciones reutilizan #99/#102/#103 y las puertas de privacidad,moderación,seguridad y consentimiento; no habilitar escritura pública ni permisos de notificación por inferencia.

## Descubrimiento periódico integrado

El mecanismo existente conserva probes/tablero deterministas y análisisIA como máximo cada14días,2candidatos por día y deduplicación contra trabajo abierto/cerrado. El PR incorpora ocho [directorios primarios](coverage/source-observations.md) al probe quincenal existente, con las mismas cotas de lectura/timeout por URL. El prompt de investigación ahora debe leer esta misión junto a Usabilidad3.0,el inventario y las tareas actuales. No aumenta frecuencias,slots,cuotas o reintentos. Usar scripts para conteos,diferencias,fuentes desactualizadas y cruces; reservarIA para hipótesis fundamentadas,diseño y código. Candidatos sin prueba quedan pendientes de verificación; no pasan a datos productivos.

Próximas oportunidades deben aportar valor visible sin ruido:tarjetas moderadas,insignias,gráficos,mapas o tablas cuando ayuden,con cuatro idiomas,claro/oscuro,móvil/escritorio y movimiento reducido. No copiar código,contenido o composiciones de competidores.

## Calidad y estado de adopción

PDD antes de implementación:prompt propietario e historia observable,criterios1a1,pruebas de límites/identidad y recorridos reales; capturas antes/después cuando cambiaUI. Una entrega pequeña útil porPR,aprobación humana antes de main/publicar. El registro de progreso depende de issues+PRintegrados; merge y publicación son estados distintos. Esta misión y el cambio del prompt periódico se proponen en unPR; las tareas GitHub ya existen,pero el scheduler no adopta el cambio versionado antes de su integración aprobada.
