// De dónde sale el devocional del widget: el mismo que muestra la web ese día.
// Lee los devocionales de la web (/assets/app/devocionales.js y los del equipo en /api/devocional)
// y elige el del día con la misma regla que la web, así nunca quedan distintos.
import WidgetKit
import SwiftUI
import JavaScriptCore

struct Devo: Codable {
    var t: String
    var r: String
    var v: String
    var k: String
    var q = ""
    var o = ""
}

struct Entrada: TimelineEntry {
    let date: Date
    let devo: Devo
}

enum Fuente {
    static let base = "https://www.habitat-cfm.org"
    static let ejemplo = Devo(t: "Una sola cosa", r: "Salmos 27:4", v: "Lo único que le pido al SEÑOR —lo que más anhelo— es vivir en la casa del SEÑOR todos los días de mi vida.", k: "Devocional de hoy", q: "¿Qué ocupa hoy el primer lugar entre mis pedidos?", o: "Señor, quiero estar contigo, mirarte y quedarme en Tu presencia. Amén.")
    static let cache = "habitat.widget.devo2"

    static func hoy() -> String {
        let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.timeZone = .current; f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }

    static func bajar(_ ruta: String) async -> String? {
        guard let url = URL(string: base + ruta) else { return nil }
        var req = URLRequest(url: url); req.timeoutInterval = 15; req.cachePolicy = .reloadIgnoringLocalCacheData
        guard let (d, r) = try? await URLSession.shared.data(for: req), (r as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return String(data: d, encoding: .utf8)
    }

    static func delDia() async -> Devo {
        let f = hoy(), g = UserDefaults.standard
        // un toque en las pestañas redibuja el widget: dentro de las 6 horas alcanza con lo que ya se trajo hoy
        if g.string(forKey: cache + ".dia") == f, Date().timeIntervalSince1970 - g.double(forKey: cache + ".hora") < 6 * 3600, let x = g.data(forKey: cache), let d = try? JSONDecoder().decode(Devo.self, from: x) { return d }
        if let js = await bajar("/assets/app/devocionales.js") {
            let equipo = await bajar("/api/devocional") ?? "{}"
            let ctx = JSContext()!
            ctx.evaluateScript("var window = this;")
            ctx.evaluateScript(js)
            ctx.setObject(equipo, forKeyedSubscript: "EQUIPO" as NSString)
            ctx.setObject(f, forKeyedSubscript: "F" as NSString)
            let elegir = """
            (function () {
              var D = window.HabitatDevocionales, eq = {};
              try { eq = (JSON.parse(EQUIPO) || {}).dias || {}; } catch (e) {}
              var num = function (x) { return Math.floor(Date.parse(x + 'T12:00:00Z') / 864e5); };
              var d, k = 'Devocional de hoy';
              if (eq[F]) d = eq[F];
              else if (D.f && D.f[F.slice(5)]) d = D.f[F.slice(5)];
              else { var n = num(F) - num(D.inicio), i = (n % D.c.length + D.c.length) % D.c.length; d = D.c[i]; k = D.semanas[Math.floor(i / 7)] || k; }
              return JSON.stringify({ t: d.t || '', r: d.r || '', v: d.v || '', k: k, q: d.q || '', o: d.o || '' });
            })()
            """
            if let s = ctx.evaluateScript(elegir)?.toString(), let data = s.data(using: .utf8), let d = try? JSONDecoder().decode(Devo.self, from: data), !d.t.isEmpty {
                g.set(data, forKey: cache); g.set(f, forKey: cache + ".dia"); g.set(Date().timeIntervalSince1970, forKey: cache + ".hora")
                return d
            }
        }
        if let data = UserDefaults.standard.data(forKey: cache), let d = try? JSONDecoder().decode(Devo.self, from: data) { return d }
        return ejemplo
    }
}

struct Proveedor: TimelineProvider {
    func placeholder(in context: Context) -> Entrada { Entrada(date: Date(), devo: Fuente.ejemplo) }

    func getSnapshot(in context: Context, completion: @escaping (Entrada) -> Void) {
        if context.isPreview { return completion(placeholder(in: context)) }
        Task { completion(Entrada(date: Date(), devo: await Fuente.delDia())) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entrada>) -> Void) {
        Task {
            let e = Entrada(date: Date(), devo: await Fuente.delDia())
            // Se renueva apenas pasa la medianoche (y cada 6 horas por si el equipo publica uno nuevo).
            let cal = Calendar.current
            let manana = cal.date(byAdding: .minute, value: 5, to: cal.startOfDay(for: cal.date(byAdding: .day, value: 1, to: Date())!))!
            let prox = min(manana, Date().addingTimeInterval(6 * 3600))
            completion(Timeline(entries: [e], policy: .after(prox)))
        }
    }
}
