// Los widgets de Habitat en la pantalla de inicio y en la de bloqueo.
import WidgetKit
import SwiftUI

private struct Familia<V: View>: View { @Environment(\.widgetFamily) var fam; let v: (WidgetFamily) -> V; var body: some View { v(fam) } }

struct WDevocional: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "devocional", provider: Proveedor()) { e in Familia { PiezaDevocional(fam: $0, e: e) } }.configurationDisplayName("Devocional de hoy").description("El versículo, la pregunta y la oración del día.").supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular]) } }
struct WTiempo: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "tiempo", provider: PorDia()) { e in Familia { PiezaTiempo(fam: $0, dia: e.date) } }.configurationDisplayName("Tiempo con Dios").description("Empezá y terminá tu tiempo desde la pantalla de inicio.").supportedFamilies([.systemSmall, .systemMedium]) } }
struct WAccesos: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "accesos", provider: PorDia()) { e in Familia { PiezaAccesos(fam: $0, dia: e.date) } }.configurationDisplayName("Habitat a mano").description("Seis accesos para entrar directo.").supportedFamilies([.systemMedium]) } }

@main
struct Widgets: WidgetBundle { var body: some Widget { WDevocional(); WTiempo(); WAccesos() } }
