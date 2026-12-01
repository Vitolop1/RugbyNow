# Reconocer la actualidad de las noticias

As a rugby reader, I want to know which news sources were updated and which headlines were retained, so that I can judge their freshness.

## Acceptance criteria

1. En `/news`, cuando ESPN no responde, se identifica ESPN como fuente no actualizada y se mantienen sus titulares válidos con la fecha de publicación original.
2. Una respuesta válida sin titulares se presenta como fuente consultada sin novedades, sin recuperar noticias anteriores de esa fuente.
3. Una falla sin éxito anterior conocido muestra esa ausencia y no inventa una fecha de recuperación.
4. Enlaces al mismo artículo que solo difieren por seguimiento aparecen una vez, conservando la atribución del artículo elegido.
5. Los titulares de más de 30 días y las fechas inválidas no se publican aunque provengan del respaldo.

## What must not change

- Se conserva el acceso al artículo original, su idioma y su fecha; no se republica el cuerpo completo.
- Una actualización parcial no inventa novedades de otras fuentes.
