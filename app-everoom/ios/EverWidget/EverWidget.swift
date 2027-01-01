// Widget «Versículo del día»: en la pantalla de inicio (tres tamaños) y en la de bloqueo. No necesita internet.
import WidgetKit
import SwiftUI

struct Entrada: TimelineEntry { let date: Date; let v: Versiculo }

struct Proveedor: TimelineProvider {
    func placeholder(in c: Context) -> Entrada { Entrada(date: Date(), v: Versiculo.de()) }
    func getSnapshot(in c: Context, completion h: @escaping (Entrada) -> Void) { h(placeholder(in: c)) }
    func getTimeline(in c: Context, completion h: @escaping (Timeline<Entrada>) -> Void) {
        let a = Date(), L = [Entrada(date: a, v: Versiculo.de(a))] + (1...7).map { i in let f = Versiculo.cambio(a, i); return Entrada(date: f, v: Versiculo.de(f.addingTimeInterval(60))) }
        h(Timeline(entries: L, policy: .atEnd))
    }
}

private let crema = Color(red: 0.965, green: 0.941, blue: 0.894), oro = Color(red: 0.851, green: 0.722, blue: 0.471)
private let verde = LinearGradient(colors: [Color(red: 0.122, green: 0.251, blue: 0.208), Color(red: 0.063, green: 0.145, blue: 0.114)], startPoint: .topLeading, endPoint: .bottomTrailing)
private func letra(_ n: CGFloat) -> Font { .custom("CormorantGaramond-Regular", size: n) }

struct Vista: View {
    @Environment(\.widgetFamily) var fam
    let e: Entrada
    var body: some View {
        Group {
            switch fam {
            case .accessoryInline: Text("\(e.v.r) · Everoom")
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) { Text(e.v.r).font(.system(size: 13, weight: .semibold)); Text(e.v.t).font(.system(size: 13)).lineLimit(3).minimumScaleFactor(0.85) }.frame(maxWidth: .infinity, alignment: .leading)
            default:
                VStack(alignment: .leading, spacing: 6) {
                    if fam != .systemSmall { Text("VERSÍCULO DEL DÍA").font(.system(size: 11, weight: .semibold)).tracking(1.6).foregroundColor(oro) }
                    Text(e.v.t).font(letra(fam == .systemLarge ? 34 : fam == .systemSmall ? 19 : 23)).foregroundColor(crema).minimumScaleFactor(0.55).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                    Text(e.v.r).font(.system(size: 13, weight: .semibold)).foregroundColor(oro).lineLimit(1)
                }
            }
        }
        .widgetURL(e.v.enlace).modifier(Fondo(casa: ![.accessoryInline, .accessoryRectangular].contains(fam)))
    }
}

struct Fondo: ViewModifier {
    let casa: Bool
    func body(content: Content) -> some View {
        if #available(iOS 17.0, *) { content.containerBackground(for: .widget) { if casa { verde } } }
        else if casa { content.padding(16).background(verde) } else { content }
    }
}

@main
struct EverWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "versiculo", provider: Proveedor()) { Vista(e: $0) }
            .configurationDisplayName("Versículo del día").description("Un versículo nuevo cada día. Tocalo para estudiarlo en Everoom.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}
