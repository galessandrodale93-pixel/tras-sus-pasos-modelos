// Widget «Devocional de hoy»: el mismo devocional que muestra la web ese día.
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
}

struct Entrada: TimelineEntry {
    let date: Date
    let devo: Devo
}

enum Fuente {
    static let base = "https://www.habitat-cfm.org"
    static let ejemplo = Devo(t: "Una sola cosa", r: "Salmos 27:4", v: "Lo único que le pido al SEÑOR —lo que más anhelo— es vivir en la casa del SEÑOR todos los días de mi vida.", k: "Devocional de hoy")
    static let cache = "habitat.widget.devo"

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
        let f = hoy()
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
              return JSON.stringify({ t: d.t || '', r: d.r || '', v: d.v || '', k: k });
            })()
            """
            if let s = ctx.evaluateScript(elegir)?.toString(), let data = s.data(using: .utf8), let d = try? JSONDecoder().decode(Devo.self, from: data), !d.t.isEmpty {
                UserDefaults.standard.set(data, forKey: cache)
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

extension Color {
    static let verde = Color(red: 0.063, green: 0.145, blue: 0.114)
    static let oro = Color(red: 0.851, green: 0.722, blue: 0.471)
    static let crema = Color(red: 0.984, green: 0.973, blue: 0.949)
}

struct Fondo: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 17.0, *) {
            content.containerBackground(for: .widget) { LinearGradient(colors: [Color(red: 0.11, green: 0.227, blue: 0.18), .verde], startPoint: .top, endPoint: .bottom) }
        } else {
            content.padding().background(LinearGradient(colors: [Color(red: 0.11, green: 0.227, blue: 0.18), .verde], startPoint: .top, endPoint: .bottom))
        }
    }
}

struct Vista: View {
    @Environment(\.widgetFamily) var familia
    let e: Entrada

    var body: some View {
        switch familia {
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                Text("Devocional de hoy").font(.system(size: 11, weight: .semibold)).textCase(.uppercase)
                Text(e.devo.t).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                Text(e.devo.r).font(.system(size: 13)).lineLimit(1)
            }
            .widgetURL(URL(string: "habitat://devocional"))
            .modifier(FondoAccesorio())
        case .systemSmall:
            VStack(alignment: .leading, spacing: 6) {
                Text("HOY").font(.system(size: 11, weight: .bold)).tracking(1.6).foregroundColor(.oro)
                Text(e.devo.t).font(.custom("Georgia", size: 18)).foregroundColor(.crema).lineLimit(3).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                Text(e.devo.r).font(.system(size: 12, weight: .semibold)).foregroundColor(.oro).lineLimit(1)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .widgetURL(URL(string: "habitat://devocional"))
            .modifier(Fondo())
        default:
            VStack(alignment: .leading, spacing: 7) {
                HStack {
                    Text("DEVOCIONAL DE HOY").font(.system(size: 11, weight: .bold)).tracking(1.6).foregroundColor(.oro)
                    Spacer()
                    Text(e.devo.k).font(.system(size: 11)).foregroundColor(.crema.opacity(0.65)).lineLimit(1)
                }
                Text(e.devo.t).font(.custom("Georgia", size: 20)).foregroundColor(.crema).lineLimit(1).minimumScaleFactor(0.8)
                Text("«" + e.devo.v + "»").font(.custom("Georgia-Italic", size: 14)).foregroundColor(.crema.opacity(0.9)).lineLimit(familia == .systemLarge ? 10 : 3)
                Spacer(minLength: 0)
                Text(e.devo.r).font(.system(size: 12, weight: .semibold)).foregroundColor(.oro)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .widgetURL(URL(string: "habitat://devocional"))
            .modifier(Fondo())
        }
    }
}

struct FondoAccesorio: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 17.0, *) { content.containerBackground(for: .widget) { Color.clear } } else { content }
    }
}

struct DevocionalWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "devocional", provider: Proveedor()) { e in Vista(e: e) }
            .configurationDisplayName("Devocional de hoy")
            .description("El devocional del día de Habitat, para empezar con Dios.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
    }
}

@main
struct Widgets: WidgetBundle {
    var body: some Widget { DevocionalWidget() }
}
