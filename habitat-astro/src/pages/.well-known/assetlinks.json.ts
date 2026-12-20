// Vínculo de confianza entre la web y las apps de Android (Kids & Hero y Habitat): con esto abren a pantalla completa.
// Va como ruta porque Wix no publica los archivos de carpetas que empiezan con punto.
// Al subir cada app a Google Play hay que sumar acá la huella de la clave de Google.
import type { APIRoute } from "astro";

const ENLACES = [
  {
    "relation": [
      "delegate_permission/common.handle_all_urls"
    ],
    "target": {
      "namespace": "android_app",
      "package_name": "org.habitatcfm.kidshero",
      "sha256_cert_fingerprints": [
        "10:1F:98:E8:08:2A:DA:78:6B:A9:5B:78:53:A1:58:BB:17:E2:C3:54:B4:5A:76:21:45:78:18:7B:EE:E8:8A:F9"
      ]
    }
  },
  {
    "relation": [
      "delegate_permission/common.handle_all_urls"
    ],
    "target": {
      "namespace": "android_app",
      "package_name": "org.habitatcfm.app",
      "sha256_cert_fingerprints": [
        "F5:19:B3:94:F1:CD:7C:E5:14:FD:BC:AB:98:06:66:D3:F5:5F:E5:7F:6E:1D:1E:CE:0E:3C:06:C0:B5:7D:5F:6B"
      ]
    }
  }
];

export const GET: APIRoute = () => new Response(JSON.stringify(ENLACES), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
