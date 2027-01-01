# Cambios chicos en la web que necesita la app (sin publicar)
1. `esdras-aviso.ts` → `habitat-astro/src/pages/api/esdras-aviso.ts`. Sin esto, «Avisar de un problema con esta respuesta» contesta que no se pudo enviar. Google Play lo pide.
2. `privacidad.html`: sumar la app Everoom (qué guarda en el celular, avisos locales, y que las preguntas a Esdras las procesa Anthropic). El enlace va en las dos fichas.
3. Más adelante, para entrar con Google en Android y abrir los enlaces de everoom.habitat-cfm.org en la app: sumar `org.habitatcfm.everoom` con la huella de Google Play a `/.well-known/assetlinks.json` (hoy está en `habitat-astro/src/pages/.well-known/assetlinks.json.ts`).
4. Borrar la cuenta: hoy se pide por mail (`borrar-cuenta.html`). Apple pide poder empezarlo dentro de la app sin mandar un mail. Vale también para la app de Habitat.
5. `tiempo.js` → `habitat-web/assets/app/tiempo.js` (traer antes lo último de main: el agregado es el bloque final, «un tiempo contado desde el widget»). Sin esto, «Guardar en Mi tiempo» del widget de Habitat abre la página y no suma los minutos. Va publicado antes de sumar los widgets a la app de Habitat. Prueba: `prueba/tiempo.mjs`.
