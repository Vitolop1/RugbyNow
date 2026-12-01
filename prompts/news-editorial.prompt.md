# Portada editorial de Noticias

Posee la pantalla `app/news/NewsClient.tsx` sus estilos `app/news/news.module.css` y el formato de titulares y antigüedad en `app/news/articleText.ts`.

## Dependencies

- [Registro de medios y mercados](news-sources.prompt.md)
- [Reconciliación, orden, fechas, imágenes permitidas y estados](news-reconciliation.prompt.md)

## Contrato de pantalla

La ruta `/news` monta la pantalla cliente `NewsClient({data, viewedAt})` en el portal común. Conserva cabecera, navegación, publicidad existente, pie y acceso a movimientos de jugadores. `data: NewsData` es la edición reconciliada, con titulares `NewsItem[]` ordenados del más al menos reciente y estados `NewsFeedState[]`; no solicita ni muta datos. `viewedAt: string` es el instante ISO UTC en el que el servidor abre la edición. Preferencias comunes: idioma es, en, fr o it, zona horaria, tema y escala tipográfica. Los enlaces de artículos y medios van al original HTTPS en una pestaña nueva con aislamiento.

Entrada inicial: mercado, medio y búsqueda vacíos. El mercado de la fuente limita titulares, medios seleccionables y directorio; al cambiarlo, el medio vuelve a todas las fuentes. La búsqueda compara el título completo sin tildes o distinción de mayúsculas y descarta espacios exteriores. Los filtros se combinan y se conservan al cambiar idioma o tema. El primer resultado de la edición filtrada ocupa el lugar principal; los demás se muestran una vez, en su orden. Si no hay resultados, distinguir edición sin titulares de filtros sin coincidencias. Ambos estados conservan controles y acceso a las fuentes.

Cada tarjeta, principal o secundaria, usa el mismo contrato. Las referencias numéricas decimales o hexadecimales válidas se muestran como caracteres Unicode y se buscan como texto. Las referencias inválidas quedan literales y nunca se insertan como HTML. El título conserva el texto original y declara su propio atributo `lang`, incluido en el nombre accesible del enlace. Mostrar nombre del medio, código visible del idioma original y el instante real de publicación en la zona elegida. La antigüedad compara ese instante con la apertura de la edición y muestra minutos, horas o días completos mediante el formato relativo local, con un mensaje específico para menos de un minuto; una publicación posterior al reloj de apertura solo muestra la fecha absoluta. La hora de consulta de una fuente nunca sustituye la de publicación. La foto es decorativa y proviene de la vista previa admitida en la edición reconciliada. Ante ausencia o fallo de carga, mostrar un bloque de imagen sobrio con el isotipo local; el titular y el destino permanecen disponibles.

`headlineText(title: string): string` decodifica una sola capa de referencias numéricas terminadas en punto y coma; valores fuera de los escalares Unicode distintos de cero se conservan. `relativeAge(format: Intl.RelativeTimeFormat, publishedAt: string, viewedAt: string, justNow: string): string | null` devuelve el mensaje localizado por el llamador cuando pasaron menos de 60 segundos, luego la unidad entera mayor entre minutos, horas y días de 24 horas. Devuelve `null` si un instante es inválido o la publicación es posterior a la apertura.

## Appearance

![Diseño editorial de escritorio con portada, búsqueda y estado compacto](views/news-editorial__desktop.ui.svg)
![Diseño editorial móvil con búsqueda en su propia fila](views/news-editorial__mobile.ui.svg)

Dibujos ilustrativos de fidelidad relacional. Reutilizar los tokens de texto, superficie, borde y acento del portal en ambos temas. Dar jerarquía al artículo principal con foto apaisada y titular fuerte; en pantallas amplias foto y texto comparten una fila, y en angostas se apilan. Titulares restantes en grilla de dos o tres columnas según el ancho del contenido y en listado de imagen lateral en móvil. A 390 px la búsqueda usa una fila con al menos 300 px útiles. A 320 px los textos y controles se ajustan sin desplazamiento horizontal. La composición escala con la preferencia tipográfica. El estilo vive dentro de Noticias y responde al ancho local. Todos los enlaces, desplegables y controles tienen foco visible, se operan con teclado y no requieren animaciones.

## Cobertura

Tras los controles, un control compacto al estado distingue si hubo fuentes sin actualizar. Los filtros no cambian este estado general. El botón abre, desplaza la vista y enfoca el detalle, que vive después de los titulares, junto al directorio internacional y el acceso a movimientos de jugadores. El diagnóstico por medio comienza cerrado incluso ante fallos. Conservar distinción entre consultada, consultada sin novedades, titulares conservados y fuente sin titulares. Mostrar último éxito conocido, usando el último intento solo si fue exitoso y se trata del formato anterior sin campo de éxito. Un valor desconocido se presenta como tal. El directorio comienza cerrado y diferencia los accesos al original sin feed comprobado.

## Comprobación

El navegador local recorre la edición con un fallo de consulta reproducible y titulares reales del respaldo. Ejercita el orden, estados, destinos, fotos y fallback, filtros combinados, cuatro idiomas, teclado y anchuras angostas con claro y oscuro. La prueba bloquea publicidad y terceros.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "c8c9d99b2f5a987d0582701272ac5e45ecf758177b9806ac5037e9017a1ae33f",
  "limits": { "max_steps": 1, "max_model_calls": 1 },
  "entries": [
    {
      "operation": "main",
      "input_schema": {
        "type": "object",
        "properties": { "argv": { "type": "array", "items": { "type": "string" } } },
        "required": ["argv"],
        "additionalProperties": false
      },
      "result_schema": {
        "type": "object",
        "properties": {
          "exit_code": { "type": "integer" },
          "stdout": { "type": "string" },
          "stderr": { "type": "string" }
        },
        "required": ["exit_code", "stdout", "stderr"],
        "additionalProperties": false
      },
      "errors": [],
      "implementation": {
        "kind": "cli",
        "command": "node --import tsx --test --test-reporter=dot"
      }
    }
  ],
  "conventions": [
    { "path": "/entries/0/input_schema", "convention": "cli" },
    { "path": "/entries/0/result_schema", "convention": "cli" }
  ],
  "resources": []
}
```
</details>
