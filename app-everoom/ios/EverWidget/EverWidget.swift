// Widget «Versículo del día»: en la pantalla de inicio (tres tamaños) y en la de bloqueo. No necesita internet.
import WidgetKit
import SwiftUI

struct Proveedor: TimelineProvider {
    func placeholder(in c: Context) -> Entrada { Entrada(date: Date(), v: Versiculo.de()) }
    func getSnapshot(in c: Context, completion h: @escaping (Entrada) -> Void) { h(placeholder(in: c)) }
    func getTimeline(in c: Context, completion h: @escaping (Timeline<Entrada>) -> Void) {
        let a = Date(), L = [Entrada(date: a, v: Versiculo.de(a))] + (1...7).map { i in let f = Versiculo.cambio(a, i); return Entrada(date: f, v: Versiculo.de(f.addingTimeInterval(60))) }
        h(Timeline(entries: L, policy: .atEnd))
    }
}

struct Vista: View {
    @Environment(\.widgetFamily) var fam
    let e: Entrada
    var body: some View {
        Cuerpo(fam: fam, v: e.v).widgetURL(e.v.enlace).modifier(Fondo(casa: ![.accessoryInline, .accessoryRectangular].contains(fam)))
    }
}

struct Fondo: ViewModifier {
    let casa: Bool
    func body(content: Content) -> some View {
        if #available(iOS 17.0, *) { content.containerBackground(for: .widget) { if casa { verdeWidget } } }
        else if casa { content.padding(16).background(verdeWidget) } else { content }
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
