// La dirección corta de La Ascensión: everoom.habitat-cfm.org/ascension lleva a la lectura en Everoom.
import type { APIRoute } from "astro";

export const GET: APIRoute = () => new Response(null, { status: 302, headers: { Location: "https://everoom.habitat-cfm.org/ascension.html", "Cache-Control": "no-store" } });
