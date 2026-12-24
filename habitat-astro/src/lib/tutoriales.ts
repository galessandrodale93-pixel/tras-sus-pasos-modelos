// Tutoriales del equipo: se abren solo con una cuenta del equipo. Cada PDF está en src/tutoriales/<nombre>.ts, en base64, y nunca viaja a la carpeta pública.
// Siguen públicos a propósito: kids-hero-familias (lo enlaza la página del juego) y kids-hero-testers.
import type { APIRoute } from "astro";

export const TUTORIALES: Record<string, () => Promise<{ default: string }>> = {
  "0-como-se-usan-los-paneles": () => import("../tutoriales/0-como-se-usan-los-paneles"),
  "1-la-web-y-el-campus": () => import("../tutoriales/1-la-web-y-el-campus"),
  "10-edicion-de-videos": () => import("../tutoriales/10-edicion-de-videos"),
  "2-panel-de-tutores": () => import("../tutoriales/2-panel-de-tutores"),
  "3-mi-servicio-voluntarios": () => import("../tutoriales/3-mi-servicio-voluntarios"),
  "4-herramientas-de-direccion": () => import("../tutoriales/4-herramientas-de-direccion"),
  "5-panel-de-profesores": () => import("../tutoriales/5-panel-de-profesores"),
  "6-intercesion-y-ayuno": () => import("../tutoriales/6-intercesion-y-ayuno"),
  "7-testimonios-en-video": () => import("../tutoriales/7-testimonios-en-video"),
  "8-panel-de-sembradores": () => import("../tutoriales/8-panel-de-sembradores"),
  "9-finanzas-ingresos-salidas-debi": () => import("../tutoriales/9-finanzas-ingresos-salidas-debi"),
  "kids-hero-guia-completa": () => import("../tutoriales/kids-hero-guia-completa"),
};

// Los links de siempre (/materiales/<tutorial>.pdf) siguen andando: cada uno tiene su archivo en pages/materiales y lleva a la página que pide ingresar.
export const GET: APIRoute = async ({ url }) =>
  new Response(null, { status: 302, headers: { Location: "/guia.html?t=1&f=" + (url.pathname.split("/").pop() || "").replace(/\.pdf$/i, ""), "Cache-Control": "no-store" } });
