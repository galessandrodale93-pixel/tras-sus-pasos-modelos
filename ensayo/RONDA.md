# Ronda nocturna de la web: memoria

La lee cada ronda antes de empezar. Lo más nuevo va arriba. Repositorio público: acá no van claves, datos de personas ni capturas con datos reales.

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
