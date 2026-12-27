# Tras Sus Pasos – modelos 3D

Modelos y animaciones de los personajes de Hero en el juego *Tras Sus Pasos* (Habitat CFM).

- Personajes, ropa, pelo y animaciones: [Quaternius](https://quaternius.com) — licencia CC0 (dominio público).
  - Universal Base Characters, Modular Character Outfits – Fantasy, Universal Animation Library.
- Optimizados para la web (texturas WebP, geometría cuantizada).
- `hero/gltf.js`: cargador glTF de three.js (MIT).

## Juego (carpeta `app/`)

Desde noviembre de 2026 la lógica del juego vive acá y el sitio de Wix solo la carga:

- `app/game.js`: lógica principal (perfiles, historia de cada etapa, minijuegos, exámenes).
- `app/walk3d.js` y `app/walk3d.css`: el mundo 3D, la música y los estilos.
- `index.html` del sitio tiene una sola línea con `<script type="module" src="https://cdn.jsdelivr.net/gh/galessandrodale93-pixel/tras-sus-pasos-modelos@COMMIT/app/game.js">` (y un respaldo en rawcdn.githack.com).

Para publicar una versión nueva: subir los cambios a `main`, copiar el hash del commit y reemplazarlo en esa línea del `index.html` del sitio.
La música de fondo está en la rama `musica` y se importó al Media Manager de Wix.

## Publicar la web de Habitat

**Siempre con el workflow «Publicar web Habitat» de GitHub Actions desde `main`** (`gh workflow run habitat-publicar.yml --ref main`): arma la web completa (habitat-web, módulos js/wix y variables de Wix). Un build armado a mano desde una copia local vieja borra lo que otras sesiones publicaron.

El sitio del dominio habitat-cfm.org es el de Wix "Habitat" (metaSiteId `1a595c6b-303a-4413-b8cb-9146149fad06`). El build (`habitat-build.zip`) se sube ahí con UploadHeadlessWebsiteFiles (prepare + PUT + release). `habitat-astro/wix.config.json` apunta a ese sitio (appId `2f3ac74c-c10a-465d-b015-521a2e267af8`); para compilar hace falta `WIX_CLIENT_ID` con ese mismo appId.

## Capturas del juego para la web

Las de `app/lobby` y `promo` son viejas. Para sacar nuevas: abrir el juego en el Chrome de Gui con el link de tester, esperar 1–2 min a que cargue, ocultar la interfaz dejando visibles solo `#c3d` y `#fx`, y ubicar al personaje con `W3.tp(x, z)` (los lugares salen de `W3.pois()`). La cámara se controla con `W3.S().yaw / camDist / camPitch`. Al terminar, devolver al personaje a donde estaba.


## Pase Kids & Hero

Gratis hasta 5 horas de juego o hasta aprobar la etapa 5 (Milagros), lo que llegue primero; una hora antes (o al llegar a la etapa 5) se avisa una sola vez. Después el juego se cierra hasta activar el pase: el avance y los puntos quedan guardados y se acreditan al activar. Pases por mes con suscripción de Mercado Pago (cuenta 1 de Habitat): Individual $7.000 (1 jugador) y Familia $12.000 (hasta 3). Cada personaje ocupa un lugar al entrar con el pase activo; si la cuenta tiene más de un pase, los lugares se suman. Iglesias: consulta por WhatsApp. En Kids los precios van detrás de una pregunta para grandes, y en la app de Google Play no se muestran. El estado lo da `https://www.habitat-cfm.org/api/kh-pase` (colección KhPases del sitio Habitat). En Finanzas entra como tipo "Kids & Hero".

## Amigos del camino, regalos y desafío en equipo

`app/walk3d.js` (sección AMIGOS) + `habitat-astro/src/pages/api/kh-amigos.ts`, colecciones KhAmigos, KhRegalos y KhEquipos (solo administrador).
Una amistad nace solo en una sala, cuando los dos aceptan. Entre amigos: un regalo por día a cada uno (hasta 5 por día) que llega al buzón,
con frases de una lista fija (sin texto libre). Equipos de hasta 5 amigos con un desafío por semana (cambia los lunes, el mismo para todos);
cuenta desde 2 integrantes y cada uno suma como mucho el doble de su parte. Premio semanal, extra si todos aportaron, y a las 4 semanas el
Turbante de los compañeros de camino. Igual en Kids y en Hero. Prueba: `python3 tools/e2e/prueba.py amigos amigoskids`.
