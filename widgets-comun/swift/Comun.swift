// Lo común de los widgets de Habitat y Everoom en iPhone: colores, letras, fotos y botones que contestan sin abrir la app (iOS 17; antes, el toque abre la app).
// Cada app pone su `Toques` (qué hace cada botón) y su `Grupo` (dónde se guarda lo que comparten la app y los widgets).
import SwiftUI
import WidgetKit
import AppIntents

enum Tono {
    static let crema = Color(red: 0.965, green: 0.941, blue: 0.894), oro = Color(red: 0.886, green: 0.761, blue: 0.514), suave = Color(red: 0.863, green: 0.910, blue: 0.878)
    static let hondo = Color(red: 0.043, green: 0.118, blue: 0.094), verde = Color(red: 0.063, green: 0.145, blue: 0.114), papel = Color(red: 0.984, green: 0.965, blue: 0.918), tinta = Color(red: 0.106, green: 0.184, blue: 0.153), cobre = Color(red: 0.541, green: 0.396, blue: 0.157)
}
enum Letra {
    static func titulo(_ n: CGFloat) -> Font { .custom("EverCormorant-SemiBold", size: n) }
    static func texto(_ n: CGFloat) -> Font { .custom("EverCormorant-Medium", size: n) }
    static func cursiva(_ n: CGFloat) -> Font { .custom("EverCormorant-Italic", size: n) }
    static func chica(_ n: CGFloat) -> Font { .custom("EverRaleway-Medium", size: n) }
    static func firme(_ n: CGFloat) -> Font { .custom("EverRaleway-SemiBold", size: n) }
}

struct Foto: View {
    let n: String
    init(_ n: String) { self.n = n }
    static func imagen(_ n: String) -> UIImage? { Bundle.main.path(forResource: n, ofType: "webp").flatMap { UIImage(contentsOfFile: $0) } }
    var body: some View {
        if let i = Foto.imagen(n) { GeometryReader { g in Image(uiImage: i).resizable().scaledToFill().frame(width: g.size.width, height: g.size.height).clipped() } }
        else { LinearGradient(colors: [Tono.verde, Tono.hondo], startPoint: .topLeading, endPoint: .bottomTrailing) }
    }
}
struct Dibujo: View {
    let n: String
    init(_ n: String) { self.n = n }
    var body: some View { if let i = Foto.imagen(n) { Image(uiImage: i).resizable().scaledToFit() } }
}

/// Un ícono del sistema, o uno propio si el nombre empieza con «propio-».
struct Icono: View {
    let n: String, t: CGFloat
    var body: some View {
        if n.hasPrefix("propio-"), let i = Foto.imagen(n.replacingOccurrences(of: "-", with: "_")) { Image(uiImage: i.withRenderingMode(.alwaysTemplate)).resizable().scaledToFit().frame(width: t + 7, height: t + 7) } else { Image(systemName: n).font(.system(size: t)) }
    }
}

// MARK: botones
@available(iOS 17.0, *)
struct Toque: AppIntent {
    static var title: LocalizedStringResource = "Tocar el widget"
    static var isDiscoverable = false
    @Parameter(title: "Qué") var que: String
    @Parameter(title: "Dato") var dato: String
    init() { que = ""; dato = "" }
    init(_ q: String, _ d: String) { que = q; dato = d }
    func perform() async throws -> some IntentResult { Toques.hacer(que, dato); return .result() }
}
struct Boton<L: View>: View {
    let que: String, dato: String, url: URL, dice: String; @ViewBuilder let cara: () -> L
    init(_ que: String, _ dato: String = "", si url: URL, dice: String = "", @ViewBuilder cara: @escaping () -> L) { self.que = que; self.dato = dato; self.url = url; self.dice = dice; self.cara = cara }
    var body: some View {
        if #available(iOS 17.0, *) { if dice.isEmpty { Button(intent: Toque(que, dato), label: cara).buttonStyle(.plain) } else { Button(intent: Toque(que, dato), label: cara).buttonStyle(.plain).accessibilityLabel(dice) } }
        else { Link(destination: url, label: cara) }
    }
}
struct Pildora: View {
    enum Estilo { case oro, linea, papel, tinta }
    let t: String, e: Estilo; var ancha = false, alto: CGFloat = 34
    init(_ t: String, _ e: Estilo = .oro, ancha: Bool = false, alto: CGFloat = 34) { self.t = t; self.e = e; self.ancha = ancha; self.alto = alto }
    private var tinta: Color { e == .oro ? Tono.hondo : e == .papel ? Tono.tinta : Tono.crema }
    var body: some View {
        Text(t).font(Letra.firme(13)).lineLimit(1).minimumScaleFactor(0.75).foregroundColor(tinta).padding(.horizontal, 14).frame(maxWidth: ancha ? .infinity : nil).frame(height: alto)
            .background(Capsule().fill(e == .oro ? Tono.oro : e == .tinta ? Tono.tinta : e == .linea ? Color.white.opacity(0.14) : .clear)).overlay(Capsule().strokeBorder(e == .linea ? Tono.crema.opacity(0.35) : e == .papel ? Tono.tinta.opacity(0.35) : .clear))
            .contentShape(Capsule())
    }
}
struct Redondo: View {
    let icono: String
    init(_ i: String) { icono = i }
    var body: some View { Image(systemName: icono).font(.system(size: 13, weight: .semibold)).foregroundColor(Tono.crema).frame(width: 34, height: 34).background(Circle().fill(Color.white.opacity(0.14))).overlay(Circle().strokeBorder(Tono.crema.opacity(0.22))).contentShape(Circle()) }
}
struct Rotulo: View {
    let t: String, c: Color
    init(_ t: String, _ c: Color = Tono.oro) { self.t = t; self.c = c }
    var body: some View { Text(t).font(Letra.firme(11)).tracking(1.3).foregroundColor(c).lineLimit(1).minimumScaleFactor(0.8) }
}
/// Los siete días de la semana: 0 sin hacer, 1 hecho, 2 cubierto por la reserva.
struct Semana: View {
    let dias: [Int], hoy: Int, letras: Bool
    var body: some View {
        HStack(spacing: letras ? 7 : 5) {
            ForEach(0..<7, id: \.self) { i in
                VStack(spacing: 3) {
                    Circle().fill(dias[i] == 1 ? Tono.oro : dias[i] == 2 ? Tono.oro.opacity(0.45) : Tono.crema.opacity(0.2)).frame(width: letras ? 14 : 8, height: letras ? 14 : 8).overlay(Circle().strokeBorder(i == hoy ? Tono.crema : .clear, lineWidth: 1.5))
                    if letras { Text(String(Array("LMMJVSD")[i])).font(Letra.firme(10)).foregroundColor(Tono.crema.opacity(i == hoy ? 1 : 0.7)) }
                }
            }
        }.accessibilityElement().accessibilityLabel("Esta semana, \(dias.filter { $0 == 1 }.count) de 7 días")
    }
}

// MARK: marco: en la pantalla de inicio el fondo lo pone el sistema; en la muestra de la app, lo pone esta vista
private struct EnMuestra: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues { var enMuestra: Bool { get { self[EnMuestra.self] } set { self[EnMuestra.self] = newValue } } }
private struct Marco<F: View>: ViewModifier {
    @Environment(\.enMuestra) var muestra
    let fondo: F
    func body(content: Content) -> some View {
        if muestra { content.padding(16).frame(maxWidth: .infinity, maxHeight: .infinity).background(fondo).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)) }
        else if #available(iOS 17.0, *) { content.containerBackground(for: .widget) { fondo } }
        else { content.padding(16).frame(maxWidth: .infinity, maxHeight: .infinity).background(fondo) }
    }
}
extension View { func marco<F: View>(@ViewBuilder _ f: () -> F) -> some View { modifier(Marco(fondo: f())) } }

/// Los días como números, para contar sin depender del huso horario. El lunes es 0.
enum Dias {
    private static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }
    private static let f: DateFormatter = { let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = TimeZone(secondsFromGMT: 0); f.dateFormat = "yyyy-MM-dd"; return f }()
    static func hoy(_ d: Date = Date()) -> Int { Int((d.timeIntervalSince1970 + Double(TimeZone.current.secondsFromGMT(for: d))) / 86_400) }
    static func semana(_ n: Int) -> Int { ((n + 3) % 7 + 7) % 7 }
    static func texto(_ n: Int) -> String { f.string(from: Date(timeIntervalSince1970: Double(n) * 86_400)) }
    static func numero(_ t: String) -> Int? { f.date(from: t).map { Int($0.timeIntervalSince1970 / 86_400) } }
    static func medianoche(_ mas: Int = 1, _ d: Date = Date()) -> Date { cal.date(byAdding: .day, value: mas, to: cal.startOfDay(for: d))! }
}
func gira(_ n: Int, _ largo: Int) -> Int { ((n % largo) + largo) % largo }
/// Cuánto se adelantó la persona hoy con «otra»: al día siguiente vuelve a cero.
enum Corrido {
    static func de(_ k: String, _ d: Date = Date()) -> Int { Grupo.caja.integer(forKey: k + ".dia") == Dias.hoy(d) ? Grupo.caja.integer(forKey: k + ".mas") : 0 }
    static func mas(_ k: String, _ n: Int) { let v = de(k) + n; Grupo.caja.set(Dias.hoy(), forKey: k + ".dia"); Grupo.caja.set(v, forKey: k + ".mas") }
}
/// Una entrada por día durante una semana; la app y los toques las renuevan antes.
struct Dia: TimelineEntry { let date: Date }
struct PorDia: TimelineProvider {
    func placeholder(in c: Context) -> Dia { Dia(date: Date()) }
    func getSnapshot(in c: Context, completion h: @escaping (Dia) -> Void) { h(Dia(date: Date())) }
    func getTimeline(in c: Context, completion h: @escaping (Timeline<Dia>) -> Void) { h(Timeline(entries: [Dia(date: Date())] + (1...6).map { Dia(date: Dias.medianoche($0).addingTimeInterval(5)) }, policy: .atEnd)) }
}
