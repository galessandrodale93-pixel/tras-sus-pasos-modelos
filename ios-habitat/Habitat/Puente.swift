// Puente entre la web y el iPhone. La web llama window.HabitatNativo.llamar('accion', datos) y recibe una promesa.
import UIKit
import UserNotifications
import WidgetKit

final class Puente {
    /// Se inyecta en cada página antes que sus scripts.
    static let script = """
    (function () {
      if (window.HabitatNativo) return;
      var n = 0, esperan = {};
      window.HabitatNativo = {
        ios: true, version: 1,
        llamar: function (accion, datos) {
          return new Promise(function (ok, mal) {
            var id = ++n; esperan[id] = { ok: ok, mal: mal };
            try { window.webkit.messageHandlers.habitat.postMessage({ id: id, accion: accion, datos: datos || {} }); }
            catch (e) { delete esperan[id]; mal(e); }
          });
        },
        _r: function (id, r, error) { var e = esperan[id]; if (!e) return; delete esperan[id]; if (error) e.mal(new Error(error)); else e.ok(r); }
      };
      // La vibración de la web pasa a la del iPhone.
      try { navigator.vibrate = function (p) { window.HabitatNativo.llamar('vibrar', { ms: Array.isArray(p) ? p[0] : p }); return true; }; } catch (e) {}
    })();
    """

    let responder: (String) -> Void
    init(responder: @escaping (String) -> Void) { self.responder = responder }

    func recibir(_ cuerpo: Any, desde web: UIView?) {
        guard let m = cuerpo as? [String: Any], let id = m["id"] as? Int, let accion = m["accion"] as? String else { return }
        let datos = m["datos"] as? [String: Any] ?? [:]
        let listo: (Any?) -> Void = { [weak self] r in self?.devolver(id, r, nil) }
        let error: (String) -> Void = { [weak self] e in self?.devolver(id, nil, e) }
        switch accion {
        case "estadoAvisos": Avisos.estado(listo)
        case "permisoAvisos": Avisos.pedirPermiso(listo)
        case "programarAvisos": Avisos.programar(datos["prefs"] as? [String: Any] ?? [:], listo)
        case "metaCumplida": Avisos.metaCumplida(); listo(true)
        case "probarAviso": Avisos.prueba(listo)
        case "vibrar":
            let ms = datos["ms"] as? Double ?? 10
            let g = UIImpactFeedbackGenerator(style: ms > 30 ? .medium : .light)
            g.impactOccurred(); listo(true)
        case "compartir":
            var cosas: [Any] = []
            if let t = datos["texto"] as? String, !t.isEmpty { cosas.append(t) }
            if let u = datos["url"] as? String, let url = URL(string: u) { cosas.append(url) }
            guard !cosas.isEmpty else { return error("Nada para compartir") }
            DispatchQueue.main.async {
                let vc = UIActivityViewController(activityItems: cosas, applicationActivities: nil)
                guard let raiz = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first?.rootViewController else { return error("Sin ventana") }
                var top = raiz
                while let p = top.presentedViewController { top = p }
                vc.popoverPresentationController?.sourceView = web
                vc.completionWithItemsHandler = { _, hecho, _, _ in listo(hecho) }
                top.present(vc, animated: true)
            }
        case "widget":
            WidgetCenter.shared.reloadAllTimelines(); listo(true)
        default:
            error("Acción desconocida: " + accion)
        }
    }

    private func devolver(_ id: Int, _ r: Any?, _ e: String?) {
        var json = "null"
        if let r = r {
            if JSONSerialization.isValidJSONObject(r), let d = try? JSONSerialization.data(withJSONObject: r), let s = String(data: d, encoding: .utf8) { json = s }
            else if let b = r as? Bool { json = b ? "true" : "false" }
            else if let s = r as? String, let d = try? JSONSerialization.data(withJSONObject: [s]), let a = String(data: d, encoding: .utf8) { json = String(a.dropFirst().dropLast()) }
        }
        let err = e.map { "'" + $0.replacingOccurrences(of: "'", with: "\\'") + "'" } ?? "null"
        DispatchQueue.main.async { self.responder("window.HabitatNativo && window.HabitatNativo._r(\(id), \(json), \(err));") }
    }
}
