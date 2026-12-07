# Cómo decidir la edición de una clase de Habitat (decision.json)

Esto lo usa Claude en la tarea programada "Edición automática de clases". El programa de la PC ya preparó la
clase y dejó en `Trabajo\<clase>\` estos archivos:

- `analisis.json`: los videos uno atrás del otro (`partes`, con `inicio` y `dur`), qué audio se usa en cada tramo,
  la transcripción con el tiempo de cada palabra (`transcripcion[].w = [inicio, fin, palabra]`), las diapositivas
  (`diapositivas[].n`) y en qué momento se vio cada una en la tele (`en_la_tele`, solo como dato de apoyo).
- `transcripcion.txt`: la misma transcripción en renglones de 30 segundos, para leerla rápido.
- `diapositivas.jpg`: todas las diapositivas numeradas.

Todos los tiempos están en segundos de la **línea de tiempo de origen** (los videos pegados uno atrás del otro).
El programa se encarga de pasarlos al video final.

## Qué se corta

Se corta todo lo que no es clase, cortando siempre **entre frases** (usar los tiempos de las palabras: cortar en el
silencio entre el final de una palabra y el comienzo de la siguiente, nunca en el medio de una palabra).

- **Antes de que empiece:** pruebas de sonido, gente acomodándose, charla antes del saludo o de la oración inicial.
  La clase empieza con el saludo, la bienvenida o la oración (lo que venga primero).
- **El break:** el anuncio ("vamos 10 minutos", "hacemos un break"), el break en sí y la vuelta hasta que se retoma.
  El agradecimiento al profe antes del break **se queda**.
- **El final:** avisos de logística ("nos vemos el jueves", horarios, rifas, pagos), charla suelta y despedidas
  después de la oración final.
- **Interrupciones:** problemas técnicos (micrófono, Zoom, proyector), alguien que entra o pregunta algo que no tiene
  que ver con la clase, celulares, pedidos de silencio. Avisos administrativos en el medio de la clase.
- **Desvíos largos del tema** (más de ~1 minuto) que no aportan a la enseñanza.
- **Silencios** largos, de más de 15 segundos: se acortan a ~1 segundo. Los silencios más cortos se dejan: cada corte
  en medio de la cámara se nota (la imagen salta), así que se corta solo lo que vale la pena.

## Qué NO se corta nunca

- **Oraciones** (al principio, en el medio, al final, oración por alguien, ministración).
- **Testimonios** (del profe o de alumnos), aunque sean largos o fuertes.
- **Palabras proféticas** o ministración a un alumno en particular.
- Preguntas de los alumnos y respuestas del profe sobre el tema de la clase.
- Lecturas de la Biblia.

Ante la duda, **no cortar**. Es preferible un video un poco más largo que perder algo de la clase.

## Diapositivas

- Cada diapositiva aparece **en pantalla completa unos segundos** cuando el profe empieza a hablar de ella:
  8 segundos en general, 10 si tiene mucho texto.
- **La guía es lo que dice el profe, nunca la tele.** Leer cada diapositiva en `diapositivas.jpg` y buscar en la
  transcripción el momento en que el profe **entra en ese tema o lo nombra** (por ejemplo, dice el título o la
  palabra clave de la diapositiva, lee el versículo, o anuncia "el segundo punto es…"). Ahí va la diapositiva, en el
  arranque de esa frase.
- Muchas veces el profe pasa las diapositivas en la tele antes o después de hablar del tema: por eso `en_la_tele`
  no sirve para ubicarlas. Usarlo solo para confirmar el orden o para desempatar si el profe nunca nombra el tema.
- Si una diapositiva es una lista (por ejemplo, varios puntos) y el profe vuelve a ella para cada punto, mostrarla
  de nuevo (8 s) cada vez que arranca un punto nuevo.
- Si el profe cita algo que está en una diapositiva anterior (una definición, un versículo), se puede volver a mostrar.
- No mostrar diapositivas que el profe no llegó a dar.
- Nunca superponer dos diapositivas: dejar al menos 2 segundos entre una y otra.
- Los cortes en medio de la cámara no tienen que notarse: el programa hace un fundido muy corto en cada corte, y si
  una diapositiva cae en los 4 segundos después de un corte, la adelanta para que tape el corte (es automático).
- Todas entran y salen con fundido (es automático; no hace falta pedirlo).

## Cuando no hay cámara (tramos "solo audio")

- Si la cámara dejó de grabar (o arrancó tarde) pero el grabador siguió, esos tramos aparecen en `analisis.json`
  como partes con `"solo_audio": true`, y están en la transcripción como cualquier otro tramo.
- **Nunca se corta contenido de la clase porque falte la imagen.** El tema se tiene que escuchar completo: el video
  muestra de fondo la diapositiva del tema (aunque quede 20 minutos o más) con el audio del grabador.
- Se aplican los mismos criterios de siempre: en un tramo solo audio también se cortan el break, la charla de antes
  de empezar y la logística del final.
- La diapositiva de fondo es automática: la última que se mostró antes de ese momento (o la de título). Si conviene
  otra, indicarla en `fondo`: `[{"desde": <tiempo de origen>, "n": <diapositiva>}]`. Las diapositivas que el profe
  va nombrando en ese tramo se pueden poner igual en `diapositivas`, y quedan encima.

## Cámara torcida

- Si la cámara quedó torcida, el programa la endereza solo (mide la inclinación con los bordes de la tele).
  No hace falta pedirlo en decision.json.

## Títulos

- El nombre de los archivos y el título del video llevan solo el nombre de la clase y la parte (por ejemplo
  "Bajo la superficie - Parte 1"), **nunca la carrera**: hay clases que se comparten entre carreras. Es automático.

## Partes y break

- Si la clase tiene break, el video se divide en **dos partes**: la parte 2 arranca donde se retoma después del break.
- En el break va la **diapositiva de título** (la que tiene el nombre de la clase, casi siempre la 1) durante
  **20 segundos**: 10 segundos encima del final de la parte 1 (mientras termina de hablar o agradecer) y 10 segundos
  más, quieta y en silencio, al final de la parte 1.
- Si no hay break y la clase dura más de 75 minutos, dividirla en una pausa natural (cambio de tema).
- Cada parte tiene que pesar menos de 3 GB: que dure menos de ~60 minutos (ideal entre 45 y 60). Si la clase
  da para más, dividila en 3 partes en pausas naturales (cambio de tema, fin de una oración, el break).

## Formato de decision.json

```json
{
  "version": 1,
  "tramos": [
    {"desde": 95.2, "hasta": 1790.36},
    {"imagen": 1, "dur": 10},
    {"desde": 2405.0, "hasta": 4630.5}
  ],
  "nueva_parte_en": [2405.0],
  "titulos": ["Parte 1", "Parte 2"],
  "diapositivas": [
    {"n": 2, "en": 130.5, "dur": 8},
    {"n": 1, "en": 1780.36, "dur": 10, "fundido_salida": false}
  ],
  "informe": [
    "Saqué los primeros 1:35 (pruebas de sonido antes de la oración).",
    "Saqué el break (10 min) y el anuncio.",
    "Dejé completa la oración final y el testimonio de la parte 2.",
    "Puse 14 diapositivas, cada una unos segundos cuando el profe arranca el tema."
  ]
}
```

- `tramos`: en orden. Cada uno es un pedazo de la línea de tiempo de origen que se queda, o una imagen fija
  (`imagen` = número de diapositiva, `dur` en segundos, sale con fundido al final).
- `nueva_parte_en`: tiempos de origen donde arranca una parte nueva (tienen que ser el `desde` de un tramo).
- `diapositivas`: `en` en tiempo de origen (dentro de un tramo que se queda). `fundido_salida: false` para la
  diapositiva de título que sigue con la imagen fija del break.
- `informe`: 3 a 8 renglones cortos en castellano para el mail de Cris: qué se cortó (con duración aproximada),
  qué se dejó a propósito (oraciones, testimonios) y cuántas diapositivas se pusieron. Si algo quedó dudoso,
  decir en qué minuto aproximado del video final está, para que lo mire.
