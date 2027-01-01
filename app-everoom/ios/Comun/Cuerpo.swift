// Cómo se ve el versículo del día en cada tamaño de widget.
import SwiftUI
import WidgetKit

private let crema = Color(red: 0.965, green: 0.941, blue: 0.894), oro = Color(red: 0.851, green: 0.722, blue: 0.471)
let verdeWidget = LinearGradient(colors: [Color(red: 0.122, green: 0.251, blue: 0.208), Color(red: 0.063, green: 0.145, blue: 0.114)], startPoint: .topLeading, endPoint: .bottomTrailing)

struct Entrada: TimelineEntry { let date: Date; let v: Versiculo }

struct Cuerpo: View {
    let fam: WidgetFamily, v: Versiculo
    private var n: CGFloat { fam == .systemLarge ? 36 : fam == .systemSmall ? 20 : 24 }
    var body: some View {
        switch fam {
        case .accessoryInline: Text("\(v.r) · Everoom")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) { Text(v.r).font(.system(size: 13, weight: .semibold)); Text(v.t).font(.system(size: 13)).lineLimit(3).minimumScaleFactor(0.85) }.frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(alignment: .leading, spacing: 6) {
                if fam != .systemSmall { Text("VERSÍCULO DEL DÍA").font(.system(size: 11, weight: .semibold)).tracking(1.6).foregroundColor(oro) }
                Text(v.t).font(.custom("CormorantGaramond-Regular", size: n)).foregroundColor(crema).minimumScaleFactor(0.5).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                Text(v.r).font(.system(size: 13, weight: .semibold)).foregroundColor(oro).lineLimit(1)
            }
        }
    }
}
