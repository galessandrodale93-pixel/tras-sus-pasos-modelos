// Los widgets de Everoom en la pantalla de inicio y en la de bloqueo.
import WidgetKit
import SwiftUI

private struct Familia<V: View>: View { @Environment(\.widgetFamily) var fam; let v: (WidgetFamily) -> V; var body: some View { v(fam) } }

struct WVersiculo: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "versiculo", provider: PorDia()) { e in Familia { PiezaVersiculo(fam: $0, dia: e.date) } }.configurationDisplayName("Versículo del día").description("Un versículo por día. Pasá a otro con las flechas o tocalo para estudiarlo.").supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline]) } }
struct WPregunta: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "pregunta", provider: PorDia()) { e in Familia { PiezaPregunta(fam: $0, dia: e.date) } }.configurationDisplayName("Pregunta del día").description("Contestá ahí mismo y mirá la explicación.").supportedFamilies([.systemMedium, .systemLarge]) } }
struct WPalabra: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "palabra", provider: PorDia()) { e in Familia { PiezaPalabra(fam: $0, dia: e.date) } }.configurationDisplayName("Palabra del día").description("Una palabra del hebreo o del griego. Tocala y mirá qué significa.").supportedFamilies([.systemSmall, .systemMedium]) } }
struct WLampara: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "lampara", provider: PorDia()) { e in Familia { PiezaLampara(fam: $0, dia: e.date) } }.configurationDisplayName("Tu lámpara").description("Tus días de estudio y por dónde seguir.").supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular]) } }
struct WEsdras: Widget { var body: some WidgetConfiguration {
    StaticConfiguration(kind: "esdras", provider: PorDia()) { e in Familia { PiezaEsdras(fam: $0, dia: e.date) } }.configurationDisplayName("Preguntale a Esdras").description("Tres preguntas nuevas por día para empezar a charlar.").supportedFamilies([.systemMedium, .systemLarge]) } }

@main
struct EverWidget: WidgetBundle { var body: some Widget { WVersiculo(); WPregunta(); WPalabra(); WLampara(); WEsdras() } }
