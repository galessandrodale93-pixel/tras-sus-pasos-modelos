// Guías del alumno que se abren solo con cuenta. Cada PDF está en src/guias/<nombre>.ts, en base64, y nunca viaja a la carpeta pública.
export const GUIAS: Record<string, () => Promise<{ default: string }>> = {
  "madurez-emocional-i-guia-del-alumno-adoracion": () => import("../guias/madurez-emocional-i-guia-del-alumno-adoracion"),
  "nuestro-pasado-guia-del-alumno-liderazgo": () => import("../guias/nuestro-pasado-guia-del-alumno-liderazgo"),
  "nuestro-pasado-guia-del-alumno": () => import("../guias/nuestro-pasado-guia-del-alumno"),
  "vivir-y-ensenar-maranata-guia-del-alumno": () => import("../guias/vivir-y-ensenar-maranata-guia-del-alumno"),
};
