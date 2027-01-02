# Ronda nocturna de la web: memoria

La lee cada ronda antes de empezar. Lo más nuevo va arriba. Repositorio público: acá no van claves, datos de personas ni capturas con datos reales.

## Sábado 2/1/2027 · a fondo: web pública e inscripción

Recorrido: 39 secciones en 360x740, 390x844 y 1366x768 (0 graves, 0 medias), 116 vistas de páginas, campus y paneles por rol (0 fallas). A fondo: portada, Formación, curso, inscripción, libro, ingresar, Armá tu devocional, Mi año, Sembradores, voluntarios, ubicación.

### Corregido y publicado (confirmado por los dos, probado a ciegas en los tres tamaños; «Publicar web Habitat» terminó bien)
1. `b0a83726` Armá tu devocional, con un pasaje: al bajar la cantidad de días se borraba lo escrito en los últimos. Ahora se guarda y vuelve al sumarlos.
2. `92ee2894` Inscripción: al terminar sin horarios libres quedaba a la vista el pie de página. Ahora se ve «¡Listo!».
3. `846df29f` Inscripción: si falta un dato, la página lleva hasta ese lugar y lo dice ahí.
4. `26250822` Inscripción, pedido del libro y reportar: sin conexión salía «Failed to fetch». Ahora sale en el idioma elegido.
5. `c3206917` Armá tu devocional: sumar el logo camino al QR cortaba el camino.

### Qué corrigió un agente del otro
- Código a Visitante: llevar al campo que falta dejaba el mensaje fuera de la pantalla; el mensaje tiene que ir al lado del campo.
- Código a Visitante: en `curso.html`, ocultar «Qué vas a ver» siempre borraría contenido bueno; va solo con `if(!p)`.
- Visitante a Código: la falla de conexión se detecta en el `fetch`, sin comparar el texto (Safari usa otro).
- Visitante a Código: en libros de un capítulo, «Judas 1» sigue siendo el capítulo entero y los rangos también cuentan.

### Descartado (no volver a reportar)
- Preguntame con «Salmos 23» en el código: sin confirmar en pantalla; `cf713eea` dice que la tarjeta ya toma el pasaje de la mesa.
- Logo y fotos rotas en las capturas: las fotos externas no cargan en el ensayo.

### Propuestas: Gui dijo que sí a todo (2/1) y quedaron publicadas
- P1 `23d9762a` y `ca33ce8f`. «¿Olvidaste tu contraseña?» pide el mail antes de prometer el envío; desde Mi año, Preacheroom y Armá tu devocional, Ingresar cuenta qué queda guardado. «Crear cuenta» traducido.
- P2 `86674d41` y `f356061c`. Mi año e insignias en inglés y portugués, con el versículo en la Biblia de ese idioma. El aviso de idioma se va solo a los 7 segundos y no vuelve en esa pestaña.
- P3 `c4774077`. «Comprar libro» lleva a `/libro.html#pedir`.
- Visitante frenó la primera versión: las palabras nuevas del diccionario («Listo», «Sí») traducían lo que escribía la persona en Deeperoom. Ahora Mi año e insignias tienen diccionario propio (`assets/i18n/anio-en.json` y `anio-pt.json`), que vale solo en los contenedores de `ANIO` (`i18n-web.js`). Regla que deja: una palabra corta nueva nunca va al diccionario general.
- Queda: la tarjeta de Mi año en Mi perfil en español; «Crear cuenta» entrando directo sigue hablando de «tus cursos»; comprobar en un teléfono real. La Biblia en inglés dice «Yahweh» y la portuguesa «SENHOR»: Gui decidió dejarlas así.

### Traducción a inglés y portugués (pedido de Gui del 2/1, publicada, `f2341549` a `d20a7ce3`)
- Deeperoom entero con sus 60 devocionales, Normas, Privacidad y el versículo del pie de toda la web. Cada agente revisó lo que tradujo el otro.
- Diccionarios por zona en `assets/i18n/`: `deeperoom-*`, `devocionales-*`, `legal-*`, `anio-*`. Lo que escribe la persona va con `data-notr`.
- Versículos: World English Bible y Bíblia Livre, comparados con los archivos. Algunas reflexiones se adaptaron a lo que dice el versículo de ese idioma. Si cambia el español de una página, cambiar también su diccionario.
- Conviene que alguien que hable cada idioma lea los devocionales y los textos legales.
- Sigue en español: lo que carga el equipo, audios, notificaciones y errores del servidor, los botones de Comunidad «Bloquear o denunciar» y de Everoom «Empezar de nuevo».
- Pendiente: en Comunidad, un mensaje igual a una frase del diccionario general se traduce (falta `data-notr`); sin conexión los archivos de idioma no quedan en el teléfono; en la Biblia en portugués asoma un texto que empieza con «Tocá»; Salmo 46 de Bíblia Livre tiene la numeración corrida.
- `585324a9` Gui aprobó: Privacidad nombra a Anthropic y a GIPHY, Comunidad «desde los 13 años» en las dos páginas, y solo info@habitat-cfm.org (también en Borrar cuenta).
- Espera a Gui: el asistente del panel de tutores (`api/agente.ts`) también usa Claude y recibe los pendientes sobre alumnos; Privacidad no lo dice. «Borrar cuenta» sigue en español en los otros idiomas.

### Confirmado y pendiente (para próximas noches)
- Mi año: «Judas 24», «Filemón 6», «3 Juan 2», «Abdías 4» contestan «No lo encontramos así» (`assets/app/mi-anio.js:150`). Regla probada: libro de un capítulo y número mayor que 1 o con rango.
- `curso.html`, curso inexistente: queda «Cargando el contenido…». Arreglo probado en el `catch` final: `if(!p)document.getElementById('csOut').closest('section').hidden=true;`
- Libro: con todo vacío el mensaje queda fuera de la vista y nada se ve marcado (`libro.html:139`).
- Almacenamiento lleno en Armá tu devocional: no avisa (`armar/estudio.js:11`). Lo mismo quedó pendiente en Preacheroom.
- Inscripción: «atrás» del navegador saca del formulario y se pierde lo escrito (cambio más grande, a proponer).

### Contenido (decide Gui)
- `curso.html:73` dice «Online» fijo, también en las carreras que son presenciales y por Zoom.
- Inscripción: «Eckballo» sin explicación, Maranata fuera de la lista (`habitat-astro/src/lib/ins.ts:21`), sin selector de idioma.
- Sembradores dice «Regalías» (`sembradores.html:41`). Formación dice «Ver el curso» en carreras.
- `assets/pagar.js:50` y el comprobante del libro: mismo «Failed to fetch», solo leído; es pagos.

### Pendientes viejos que ya están resueltos
- Medidos: «Cómo llegar» centrado, foto de Esdras a 360, «San Juan 3:16», «Judas 17-25» y «Cantar de los Cantares 8:6» en Preacheroom.
- Vistos en el código: citas con versículo 0 en `mapa.json`, «Aaron's Rod».
- Según commits del 1/1, sin volver a probar: tipo de los videos, «La familia», nombres en visitas, aviso del mapa, reintentos de Everoom.

### Sin ver
- La web y los subdominios en vivo desde un navegador (la red no deja; el control del flujo sí pasó), ingreso y pago reales, teléfono real con teclado, turnos reales de videollamada, formularios de Wix (voluntarios y sembradores), insignias a fondo.

## Jueves 31/12/2026 · a fondo: Preacheroom

Recorrido: 39 secciones en 360x740, 390x844 y 1366x768, 114 vistas de páginas, campus y paneles por rol (0 fallas graves). A fondo: armar un mensaje de punta a punta, «Ir más profundo», Aprender, Cuaderno, Prédicas, libros, plantilla con QR.

### Corregido y publicado (confirmado por los dos, probado a ciegas en los tres tamaños; «Publicar web Habitat» terminó bien)
1. `61fc84f9` El libro de Charles Simeon abría otro, de Wesley (`S.lb||16` tomaba el 0 como vacío).
2. `7da9649a` Al empezar o abrir otra prédica se perdían las notas que no habían entrado a los pasos. Ahora quedan en «Las que estás armando» y abren en Preparar. Con cuenta, se suben como cualquier prédica guardada.
3. `3d1926db` Cuaderno: lo escrito sin guardar sobrevive a recargas, cambios de sección, un libro que no baja y el pedido de ingreso. Vive en `sessionStorage` (`pr-cuad`), atado a la sesión; se pierde al cerrar la pestaña.
4. `003b6387` «Ir más profundo» en el celular: «Volver a la mesa» quedaba debajo de «Inicio» y tocarlo llevaba a la portada.
5. `8d52c106` Lecciones: al repetir aparece la respuesta escrita, y dejarla vacía no la borra.

### Qué corrigió un agente del otro
- Visitante a Código: guardar solo borradores con algo escrito, abrirlos en Preparar y distinguirlos por sus primeras palabras; el borrador del cuaderno, separado por cuenta.
- Visitante a Código: un campo vacío no debe pisar la respuesta de la lección.
- Código a Visitante: los títulos de las tapas de «Los libros» entran con la letra real; el pedido de datos entre Idea y Partes es a propósito.
- Código investigó la sospecha de Visitante sobre el ingreso y encontró un caso real (P3).

### Descartado (no volver a reportar)
- Títulos que se salen del marco en «Los libros»: medido con Cormorant y Raleway, entran. Sin medir: las tapas de «Para leer hoy».
- «¿Nos contás de vos?» entre Idea y Partes: a propósito, con «Ahora no, seguir».
- `/ensayo/entra` hace `localStorage.clear()`: no sirve para probar si se conserva lo del invitado.

### Propuestas: Gui dijo que sí a las tres (31/12) y quedaron publicadas
- P1 `efb893fc` y `3b8db858`. «Atrás» primero cierra lo abierto y después vuelve al lugar anterior de Preacheroom, a la misma altura. Vive en `predicar/atras.js`: toda ventana nueva se suma a `CAPAS8`. No cierra el pedido de ingreso de los 2 minutos. Recargar ahora deja en la misma sección y altura.
- P2 `026fd443`. Después de elegir el pasaje siguen las preguntas que faltan, y recién ahí la lectura.
- P3 `78f964f0`. Al ingresar se conserva y se sube la prédica recién empezada; desde una lección se vuelve a Aprender con su menú; la lección dice dónde queda guardada la respuesta. Tocar solo una opción ya no cuenta como prédica empezada.
- Visitante frenó la primera versión de P1: al recargar un libro se perdía el renglón. Se corrigió y aprobó en la segunda vuelta.
- Falta probar P1 en un teléfono real (sobre todo iPhone) y en la app instalada.

### Confirmado y pendiente (para próximas noches)
- Buscador de pasajes: «Juan 30» no responde; «San Juan 3:16», «Judas 17-25» y «Cantar de los Cantares 8:6» no se entienden; «Juan 3:99» contesta que Juan tiene 21 capítulos. `pasaje.js:15, 17, 18 y 67`. «San» solo para los evangelios.
- Foto de Esdras aplastada en «Preguntame», solo a 360: `casa.css`, `.pie .e img{flex:none}`.
- «Preguntame» ofrece Salmos 23 aunque se prepare otro pasaje: `esdras.js:3`.
- Tema «La familia»: «Efesios 5:21-6:4» abre solo 5:21-33 (`temas.js:6`); los dos prefieren 6:1-4.
- Almacenamiento lleno: dice «Guardado» y se pierde. `pon` debe avisar y no vaciar el campo.
- Libro lento: tocar la pantalla mientras dice «Abriendo el libro…» lo abre desde el principio. Un toque sin deslizar no debería cancelar la vuelta (`suelta8`).
- Preparar, «Tengo un tema»: después de escribirlo no hay señal de que sigue más abajo; lo mismo con las notas y «Todavía no sé».
- Aprender a 360: la barra de abajo tapa parte del botón principal.
- Tipo de los videos mal escrito: `abre.js:19`, `guia.js:16`, va `video/mp4`.
- `visitas.js`: faltan nombres de varias pantallas de Preacheroom (leído, sin ver en el panel).
- `ubicacion.html:35`, «Cómo llegar»: sigue descentrado, confirmado por los dos.

### Sin ver
- Web publicada y subdominios en vivo (la red de la sesión no deja abrirlos), ingreso real, teléfono real, audio, respuestas de Esdras, la página que abre el QR (404 en el ensayo).

## Miércoles 30/12/2026 · a fondo: Everoom explorar (primera ronda)

Recorrido: 39 secciones en 360x740, 390x844 y 1366x768, 112 vistas de páginas, campus y paneles por rol (0 fallas). A fondo: Explorar, Cronología, Familias, Viajes, Enciclopedia, Atlas, Conexiones, Concordancia, Padres, Nombres y Buscar.

### Corregido y publicado (confirmado por los dos, probado a ciegas en los tres tamaños; «Publicar web Habitat» terminó bien)
1. `363edf3f` Conexiones quedaba en «Cargando…» para siempre si la Biblia llegaba última.
2. `e3d69801` Cronología (8), Familias (17) y el estudio José abrían en la Enciclopedia a otra persona del mismo nombre; 8 antepasados de Lucas 3 llevaban a otra ficha de Cronología. `arbol.json` tiene un campo 9 opcional: el número del artículo (-1, sin botón). Datos: versión `2612v`.
3. `8aebcdd7` Buscar entiende «Ef 2:8», «1 Jn 4:8», «San Juan 3:16»; «Juan 3:99» ya no muestra una tarjeta vacía.
4. `287788f7` Atlas en el celular: la pestaña elegida queda a la vista.
5. `314b2821` Versículo sin conexión: pedía los archivos sin parar (unas 430 veces en 5 segundos). Ahora 3, y reintenta al tocar.

### Qué corrigió un agente del otro
- Visitante a Código: la regla «el artículo más largo» para Familias rompía Aram y Sadoc. Quedó una lista fija, leída artículo por artículo. Sumó Matán y los dos Joás.
- Visitante a Código: con el arreglo de «Atrás», el diálogo quedaba abierto encima de otra sección.
- Visitante encontró los pedidos sin parar; Código halló la causa.
- Código a Visitante: tres sospechas descartadas (abajo) y Preacheroom abierta unos segundos es a propósito.

### Descartado (no volver a reportar)
- «1 de 0 clases» en el campus y Voluntarios solo con «Enviar»: son datos del ensayo.
- Solapa de Preacheroom abierta 6 segundos la primera vez en el celular: a propósito.
- Errores 503 en la consola al buscar: estaban igual antes de los arreglos; causa sin investigar.

### Propuestas: Gui dijo que sí a las tres (30/12) y quedaron publicadas
- P1 `27c2964d` y `530b36e3`. «Atrás» primero cierra lo que está abierto y después vuelve al lugar anterior de Everoom, a la misma altura. Vive en `biblioteca.html`, bloque `cita9` / `anota9` / `popstate`: toda ventana nueva que no sea un `<dialog>` se suma a `CAPAS9`. Falta probarlo en un teléfono real y en la app instalada.
- P2 `e71730e8` y `530b36e3`. Márgenes para las solapas de 1000 a 1439 px y zoom del Atlas libre.
- P3 `a9897213`. En Conexiones, tocar un libro baja a sus versículos.
- Visitante frenó la primera versión: Atrás se salteaba el capítulo leído y las solapas seguían tapando en 1024. Se corrigió y aprobó en la segunda vuelta.
- `0b4379bc` Cronología, «Todo junto»: los nombres de las etapas entran enteros en todos los tamaños (anchos en `PE`; si se cambia un nombre, volver a medir con la letra Raleway, que se puede bajar de npm).

### «Todo junto» rehecho (30/12, pedido de Gui: «está toda apelmazada, no es intuitiva ni interactiva ni aestetic»)
- `67265675`. El diagrama con todo a la vez se reemplazó por un camino que se desliza (`pano7`, `viva7`, `va7` en `biblioteca.html`): un grupo por vez, el momento del centro contado con su escena, las 13 etapas para saltar y «Al mismo tiempo» abajo. Reemplaza a `0b4379bc`.
- Criterio que deja: mostrar una cosa por vez, con imagen, y que tocar lleve a algún lado. Nada de tablas llenas de rótulos.

- `adb2e500` Las etapas pasaron de 13 a 12 (decisión de Gui): «Nace y crece Jesús» y «El ministerio de Jesús» son «La vida de Jesús».
- Idea de Gui, sin empezar: que Esdras, con su avatar, explique cada una de las 12 etapas y qué conllevó. Guiones primero, a su aprobación, antes de gastar créditos.

### Confirmado y pendiente (para próximas noches)
- Conexiones y otras secciones sin red: el aviso queda oculto (clase `tit`) o habla de una «pestaña» que no hay; Buscar queda en «Buscando…»; si falla uno de los 5 archivos del arranque no abre nada. Falta un reintento en `rows` y un aviso visible.
- Atlas, «Buscar un lugar» no avisa cuando no encuentra; un espacio al final también falla.
- ubicacion.html:35, «Cómo llegar» descentrado: falta `justify-content:center` (probado).
- Atlas, Ziph muestra «Salmos 54:0»; hay 5 citas con versículo 0 en `mapa.json`.
- Enciclopedia, índice 2: «Aaron's Rod» → «Vara de Aarón» (sin cambiar el orden de la lista).
- Inicio en el celular: «305.624» pisa el dibujo del libro (mirarlo con las letras de Google cargadas).
- Buscar: el selector «Los más citados primero» se corta.
- Concordancia en 360: el resultado queda debajo de la pantalla.

### Ideas y contenido (decide Gui)
- «1 cor 13» debería ofrecer el capítulo completo. «fe», «sal», «mar»: primero la palabra entera. Concordancia, «amor»: primero agapē. «rapto» en la Enciclopedia: llevar a Arrebatamiento. «Recorrer la historia»: progreso y «Siguiente» a la vista.
- «SEÑOR» aparece 19 veces en los devocionales de Deeperoom; las que se miraron son citas de la Biblia. Falta decidir si la regla vale para citas.
- Everoom baja unos 5 MB sin comprimir al entrar a cualquier sección (4 MB son la Biblia).

### Sin ver
- La web publicada y los tres subdominios en vivo (la red de la sesión no los deja abrir), audio, fotos externas, el interior de Deeperoom y Preacheroom.
