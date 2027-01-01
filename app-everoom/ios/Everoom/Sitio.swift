// Qué páginas viven adentro de la app y cómo se sirve Everoom sin internet con lo que la app trae guardado.
import Foundation
import WebKit

enum Sitio {
    static let web = "https://www.habitat-cfm.org", esquema = "everoom-local"
    static func inicio(local: Bool, _ hash: String = "") -> URL { URL(string: (local ? esquema + "://app" : web) + "/biblioteca.html" + hash) ?? URL(string: web + "/biblioteca.html")! }
    static func esMia(_ u: URL) -> Bool { u.scheme == "https" && ["www.habitat-cfm.org", "habitat-cfm.org"].contains(u.host?.lowercased() ?? "") }
    static func esLocal(_ u: URL) -> Bool { u.scheme == esquema }
    static func esPortada(_ u: URL) -> Bool { esMia(u) && ["", "/", "/index.html", "/index"].contains(u.path) }
    // el ingreso de Wix pasa por sus propias direcciones antes de volver a Habitat
    static func vaAdentro(_ u: URL) -> Bool {
        guard u.scheme == "https", let h = u.host?.lowercased() else { return false }
        if esMia(u) { return u.path.range(of: #"^/(biblioteca|ingresar|mi-anio|privacidad|borrar-cuenta)(\.html)?$"#, options: .regularExpression) != nil || u.path.hasPrefix("/_") }
        return ["wix.com", "wixapis.com"].contains { h == $0 || h.hasSuffix("." + $0) }
    }
}

/// Sirve la carpeta web/ de la app en everoom-local://app/…
final class Guardada: NSObject, WKURLSchemeHandler {
    private static let tipos = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "woff2": "font/woff2"]
    private let base = Bundle.main.bundleURL.appendingPathComponent("web"), cola = DispatchQueue(label: "guardada", qos: .userInitiated, attributes: .concurrent)
    private var vivas = Set<ObjectIdentifier>()

    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let id = ObjectIdentifier(t), u = t.request.url!; vivas.insert(id)
        cola.async { [base] in
            let p = u.path, api = p.hasPrefix("/api/"), f = base.appendingPathComponent(p).standardizedFileURL
            let d = api || !f.path.hasPrefix(base.standardizedFileURL.path + "/") ? nil : try? Data(contentsOf: f, options: .mappedIfSafe)
            let tipo = api ? "application/json" : Guardada.tipos[f.pathExtension] ?? "application/octet-stream", c = api ? Data(#"{"motivo":"red"}"#.utf8) : d ?? Data()
            let r = HTTPURLResponse(url: u, statusCode: api ? 503 : d == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": tipo, "Content-Length": String(c.count), "Access-Control-Allow-Origin": "*"])!
            DispatchQueue.main.async { [weak self] in
                guard let self, self.vivas.remove(id) != nil else { return } // si la página ya no la espera, contestarle cierra la app
                t.didReceive(r); t.didReceive(c); t.didFinish()
            }
        }
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { vivas.remove(ObjectIdentifier(t)) }
}

/// Notas, colores, lugar de lectura y cuenta: lo que cambia en la página en vivo pasa a la guardada, y al revés.
final class Pase {
    private var p: [String: [String: Any]] // "local" y "web": lo que esa página todavía no recibió
    private let f: URL
    init() {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true); f = d.appendingPathComponent("pase.json")
        p = (try? JSONSerialization.jsonObject(with: Data(contentsOf: f))) as? [String: [String: Any]] ?? [:]
    }
    func anota(_ k: String, _ v: Any, desdeLocal: Bool) {
        p[desdeLocal ? "web" : "local", default: [:]][k] = v
        p[desdeLocal ? "local" : "web"]?[k] = nil // quien lo cambió ya tiene lo último
        guarda()
    }
    func para(local: Bool) -> [String: Any] { p[local ? "local" : "web"] ?? [:] }
    func entregado(local: Bool, _ ks: [String]) { guard !ks.isEmpty else { return }; for k in ks { p[local ? "local" : "web"]?[k] = nil }; guarda() }
    private func guarda() { if let d = try? JSONSerialization.data(withJSONObject: p) { try? d.write(to: f, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) } }
}
