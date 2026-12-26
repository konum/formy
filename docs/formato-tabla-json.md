# Campo Tabla: formato JSON del formulario rellenado

Este documento describe cómo guarda formy un campo de tipo **Tabla** (`controlType: "table"`) en el JSON de un formulario rellenado, para poder volcarlo a una tabla en un documento `.docx`.

## 1. Dónde está la tabla

Un formulario rellenado es un **array JSON de preguntas**: el mismo array que diseña el editor, con el campo `value` de cada pregunta completado. Una tabla es una pregunta más dentro de ese array:

```json
[
  { "key": "solicitante", "controlType": "textbox", "label": "Solicitante", "value": "Pedro Soto", ... },
  { "key": "integrantes", "controlType": "table",   "label": "Integrantes", "value": [ ... ], ... }
]
```

Para localizar una tabla, se busca la pregunta por `key` o se recorren las que tienen `controlType === "table"`.

## 2. Estructura de una pregunta de tipo tabla

```json
{
  "key": "integrantes",
  "label": "Integrantes del grupo familiar",
  "controlType": "table",
  "order": 3,
  "required": true,
  "min": 1,
  "max": 10,
  "visible": true,
  "columns": [
    { "key": "nombre",     "label": "Nombre",     "controlType": "textbox",  "required": true },
    { "key": "parentesco", "label": "Parentesco", "controlType": "dropdown",
      "options": [ { "key": "Hijo", "value": "Hijo" }, { "key": "Cónyuge", "value": "Cónyuge" } ] },
    { "key": "nacimiento", "label": "Nacimiento", "controlType": "date" },
    { "key": "edad",       "label": "Edad",       "controlType": "number" },
    { "key": "vive",       "label": "Vive con el solicitante", "controlType": "checkbox" }
  ],
  "value": [
    { "nombre": "Ana Soto",  "parentesco": "Hijo",    "nacimiento": "2015-03-21", "edad": 10,   "vive": true },
    { "nombre": "Luis Soto", "parentesco": "Cónyuge", "nacimiento": "",           "edad": null, "vive": false }
  ]
}
```

| Campo | Tipo | Significado |
|---|---|---|
| `key` | string | Identificador único de la tabla en el formulario. Sirve como nombre de la variable en la plantilla. |
| `label` | string | Título visible de la tabla. |
| `controlType` | `"table"` | Indica que la pregunta es una tabla. |
| `columns` | array | Definición de las columnas, **en el orden en que se muestran**. |
| `value` | array de objetos | Filas introducidas por el usuario (ver §3). |
| `min` / `max` | number, opcional | Mínimo y máximo de filas permitidos al rellenar. |
| `required` | boolean | Si es `true`, la tabla debe tener al menos una fila. |
| `visible` | boolean | `false` si una condición del formulario ocultó la tabla (ver §5). |

### Definición de columna

| Campo | Tipo | Significado |
|---|---|---|
| `key` | string | Clave de la columna, única dentro de la tabla. Es la propiedad de cada fila en `value`. |
| `label` | string | Texto de la cabecera de la columna. |
| `controlType` | string | Tipo de dato de la celda: `textbox`, `number`, `date`, `time`, `dropdown` o `checkbox`. |
| `required` | boolean, opcional | La celda es obligatoria al rellenar (no aplica a `checkbox`). |
| `options` | array, opcional | Solo en `dropdown`: opciones disponibles, `{ "key": texto, "value": texto }`. |

## 3. Valores: `value`

`value` es un **array con un objeto por fila**, en el orden en que el usuario las añadió.

- Cada objeto tiene como propiedades las `key` de las columnas que tenía la tabla cuando se rellenó.
- Para mostrar una celda: `fila[columna.key]`.
- El orden de las columnas se toma **siempre de `columns`**, nunca del orden de las propiedades del objeto.

### Valor de cada celda según el tipo de columna

| `controlType` de la columna | Tipo JSON | Ejemplo | Celda vacía |
|---|---|---|---|
| `textbox` | string | `"Ana Soto"` | `""` |
| `number` | number | `10`, `3.5` | `""` o `null` |
| `date` | string `YYYY-MM-DD` | `"2015-03-21"` | `""` |
| `time` | string `HH:mm` | `"14:30"` | `""` |
| `dropdown` | string (la `key` de la opción elegida) | `"Hijo"` | `""` |
| `checkbox` | boolean | `true` / `false` | `false` (nunca vacío) |

Las fechas y horas se guardan sin formato regional. Formatearlas para el documento (por ejemplo `21-03-2015` o `Sí`/`No` en checkbox) corresponde a quien genera el `.docx`.

## 4. Lectura recomendada

Pseudocódigo, independiente del lenguaje:

```
para cada pregunta q del formulario:
  si q.controlType != "table": continuar
  si q.visible == false: la tabla no aplica, se omite o se deja vacía
  columnas = q.columns (o [] si no existe)
  filas    = q.value si es un array, si no []
  cabecera = [c.label para c en columnas]
  matriz   = para cada fila f en filas:
               [ valor(f[c.key]) para c en columnas ]   // ausente o null → ""
```

### Ejemplo con docxtemplater (plantilla Word con bucles)

Los datos se pasan tal cual, usando la `key` de la tabla como nombre del bucle y las `key` de las columnas como variables:

```js
doc.render({ integrantes: pregunta.value });
```

Fila de la tabla en la plantilla Word (la fila completa se repite por cada elemento):

| Nombre | Parentesco | Edad |
|---|---|---|
| `{#integrantes}{nombre}` | `{parentesco}` | `{edad}{/integrantes}` |

### Desde código TypeScript/JavaScript

La librería exporta funciones que ya aplican las reglas de §3 y §4:

```ts
import { formyValues, tableToMatrix } from '@konum/formy';

// Mapa clave → valor de todo el formulario, listo para docxtemplater.
// Las tablas salen como array de filas con todas las columnas presentes ("" si falta).
const datos = formyValues(preguntas);
// { solicitante: "Pedro Soto", integrantes: [ { nombre: "Ana Soto", ... }, ... ] }

// Una tabla como cabeceras + matriz, para construirla por código (p.ej. librería docx).
const { headers, keys, rows } = tableToMatrix(preguntaTabla);
// headers: ["Nombre", "Parentesco", ...]   rows: [["Ana Soto", "Hijo", ...], ...]
```

## 5. Casos a tener en cuenta

- **Tabla sin filas.** `value` puede ser `[]`, o no existir si el formulario nunca se modificó. Ambos casos deben tratarse como una tabla vacía.
- **Tabla oculta por condición.** Si `visible` es `false`, la tabla no aplicaba al usuario. `value` puede conservar filas de antes de que se ocultara, así que conviene ignorarlas.
- **Valor del último estado válido.** formy copia los valores al JSON solo cuando todo el formulario es válido. El JSON guardado refleja siempre el último estado válido.
- **Celdas ausentes.** Si las columnas de la plantilla del formulario cambiaron después de rellenarlo, una fila puede no tener alguna `key` o tener claves de más. Hay que leer siempre a través de `columns` y tratar lo ausente como `""`.
- **Nombres de clave en plantillas.** El editor propone claves de columna como `col-0`. Algunos parsers de plantillas (por ejemplo docxtemplater con `angular-expressions`) interpretan `-` como una resta. Para evitarlo, conviene usar claves alfanuméricas sin espacios ni guiones (`nombre`, `fechaNacimiento`).
