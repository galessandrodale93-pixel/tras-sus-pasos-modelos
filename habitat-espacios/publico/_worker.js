// Heaven Rooms: cada subdominio muestra su espacio, siempre con lo último publicado en www.habitat-cfm.org.
const W = "https://www.habitat-cfm.org", R = { deeperoom: "/intimidad.html", everoom: "/biblioteca.html", preacheroom: "/preacheroom.html" };
const casa = (p) => Object.keys(R).find((k) => R[k] === p || R[k].replace(".html", "") === p);

export default {
  async fetch(req) {
    const u = new URL(req.url), q = u.searchParams.get("espacio"), yo = R[u.hostname.split(".")[0]] ? u.hostname.split(".")[0] : u.hostname.endsWith(".pages.dev") && R[q] ? q : "";
    if (!yo) return Response.redirect(W + "/index.html#heaven-rooms", 302);
    const otro = casa(u.pathname);
    if (otro === yo && u.pathname !== "/") return Response.redirect(u.origin + "/" + u.search, 302);
    if (otro) return Response.redirect("https://" + otro + ".habitat-cfm.org/" + u.search, 302);
    if (!["GET", "HEAD"].includes(req.method)) return new Response("", { status: 405 });
    const inicio = u.pathname === "/", pag = /\.html$/.test(u.pathname) || !/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !/^\/d\//.test(u.pathname);
    // las demás páginas (ingresar, campus, privacidad…) siguen en la web de Habitat
    if (!inicio && pag) return Response.redirect(W + u.pathname + u.search, 302);
    if (/^\/_?api\//.test(u.pathname)) return new Response("", { status: 404 });
    const h = new Headers(); for (const k of ["accept", "accept-language", "range", "if-none-match", "if-modified-since", "user-agent"]) { const v = req.headers.get(k); if (v) h.set(k, v); }
    // las fotos, letras y audios pueden quedar en la copia de Cloudflare; páginas, código y textos se piden siempre a la web, para mostrar lo último
    const foto = /\.(webp|jpe?g|png|gif|svg|ico|woff2?|mp3|mp4|m4a)$/i.test(u.pathname);
    const r = await fetch(W + (inicio ? R[yo] : u.pathname) + (inicio ? "" : u.search), { method: req.method, headers: h, redirect: "follow", ...(foto ? {} : { cache: "no-store" }) });
    const s = new Headers(r.headers); s.delete("set-cookie"); s.delete("x-frame-options");
    if (inicio) { s.set("cache-control", "no-cache"); s.set("content-security-policy", "frame-ancestors 'self' https://*.habitat-cfm.org"); }
    return new Response(r.body, { status: r.status, headers: s });
  },
};
