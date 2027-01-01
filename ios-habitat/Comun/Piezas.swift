// Los tres widgets de Habitat: devocional de hoy, tiempo con Dios y accesos.
import SwiftUI
import WidgetKit

enum Grupo { static let id = "group.org.habitatcfm.app"; static let caja = UserDefaults(suiteName: id) ?? .standard }
func ruta(_ r: String) -> URL { URL(string: "habitat://" + r)! }

enum Toques {
    static func hacer(_ que: String, _ dato: String) {
        switch que {
        case "ver": Grupo.caja.set(Int(dato) ?? 0, forKey: "devo.ver"); Grupo.caja.set(Dias.hoy(), forKey: "devo.dia")
        default: Reloj.hacer(que, dato)
        }
    }
}

/// El tiempo con Dios que se cuenta desde el widget. es: 0 libre, 1 corre, 2 en pausa, 3 terminado.
struct Reloj: Codable {
    var es = 0, a = "orar", ini = 0.0, desde = 0.0, ac = 0.0
    static let ACT: [(String, String, String, String)] = [("orar", "Orar", "Orando", "hands.and.sparkles"), ("adorar", "Adorar", "Adorando", "music.note"), ("leer", "Leer", "Leyendo", "book"), ("escribir", "Escribir", "Escribiendo", "pencil")]
    static var hoy: Reloj { Grupo.caja.data(forKey: "reloj").flatMap { try? JSONDecoder().decode(Reloj.self, from: $0) } ?? Reloj() }
    func guarda() { Grupo.caja.set(try? JSONEncoder().encode(self), forKey: "reloj") }
    var lleva: Double { ac + (es == 1 ? Date().timeIntervalSince1970 - desde : 0) }
    var nombre: String { Reloj.ACT.first { $0.0 == a }?.2 ?? "Con Él" }
    static func hacer(_ que: String, _ dato: String) {
        var r = hoy; let ya = Date().timeIntervalSince1970
        switch que {
        case "empezar" where r.es == 0 && ACT.contains { $0.0 == dato }: r = Reloj(es: 1, a: dato, ini: ya, desde: ya, ac: 0)
        case "pausa" where r.es == 1: r.ac = r.lleva; r.es = 2
        case "pausa" where r.es == 2: r.desde = ya; r.es = 1
        case "fin" where r.es == 1 || r.es == 2: r.ac = r.lleva; r.es = r.ac < 20 ? 0 : 3
        case "borrar": r = Reloj()
        default: return
        }
        r.guarda()
    }
    /// Lo que se abre al guardar: la web lo suma a «Mi tiempo».
    var paraGuardar: String { "\(a).\(Int(ini * 1000)).\(Int(ac))" }
}

struct PiezaDevocional: View {
    let fam: WidgetFamily, e: Entrada
    private var ver: Int { Grupo.caja.integer(forKey: "devo.dia") == Dias.hoy(e.date) ? Grupo.caja.integer(forKey: "devo.ver") : 0 }
    var body: some View {
        let d = e.devo, grande = fam == .systemLarge, v = ver
        switch fam {
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) { Text("Devocional de hoy").font(.system(size: 11, weight: .semibold)).textCase(.uppercase); Text(d.t).font(.system(size: 15, weight: .semibold)).lineLimit(1); Text(d.r).font(.system(size: 13)).lineLimit(1) }.widgetURL(ruta("devocional")).marcoVacio()
        case .systemSmall:
            VStack(alignment: .leading, spacing: 5) { Rotulo("HOY"); Text(d.t).font(Letra.titulo(25)).foregroundColor(Tono.crema).lineSpacing(-3).minimumScaleFactor(0.6).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading); Text(d.r).font(Letra.firme(13)).foregroundColor(Tono.oro).lineLimit(1) }.widgetURL(ruta("devocional")).marco { Foto("fondo_mar") }
        default:
            VStack(alignment: .leading, spacing: grande ? 10 : 4) {
                HStack { Rotulo("DEVOCIONAL DE HOY"); Spacer(); if grande { Link(destination: ruta("devocional")) { Pildora("Leer") } } }
                Text(d.t).font(Letra.titulo(grande ? 38 : 23)).foregroundColor(Tono.crema).lineLimit(grande ? 2 : 1).minimumScaleFactor(0.65)
                Group {
                    if v == 1 { Text(d.q).font(Letra.texto(grande ? 27 : 18)) } else if v == 2 { Text(d.o).font(Letra.cursiva(grande ? 27 : 17)) }
                    else { Text("“" + d.v + "” ").font(Letra.texto(grande ? 26 : 16.5)) + Text(d.r).font(Letra.firme(grande ? 14 : 12)).foregroundColor(Tono.oro) }
                }.foregroundColor(Tono.crema).minimumScaleFactor(0.6).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                HStack(spacing: 2) { ForEach(Array(["Versículo", "Pregunta", "Oración"].enumerated()), id: \.offset) { i, t in
                    Boton("ver", "\(i)", si: ruta("devocional")) { Text(t).font(Letra.firme(13)).foregroundColor(i == v ? Tono.verde : Tono.crema).frame(maxWidth: .infinity).frame(height: grande ? 36 : 28).background(Capsule().fill(i == v ? Tono.crema : .clear)).contentShape(Capsule()) }
                } }.padding(2).background(Capsule().fill(Color.white.opacity(0.14))).overlay(Capsule().strokeBorder(Tono.crema.opacity(0.3)))
            }.widgetURL(ruta("devocional")).marco { Foto("fondo_mar") }
        }
    }
}

struct PiezaTiempo: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let r = Reloj.hoy, chico = fam == .systemSmall, url = ruta("orar")
        VStack(alignment: .leading, spacing: chico ? 6 : 8) {
            if r.es == 0 || !chico { Rotulo("TIEMPO CON DIOS") }
            if r.es == 0 {
                if chico {
                    LazyVGrid(columns: [GridItem(spacing: 7), GridItem(spacing: 7)], spacing: 7) { ForEach(Reloj.ACT, id: \.0) { a in Boton("empezar", a.0, si: url, dice: "Empezar a " + a.1.lowercased()) { ficha(a, 50, 11) } } }.frame(maxHeight: .infinity)
                } else {
                    Text("¿Qué vas a hacer con Él?").font(Letra.titulo(25)).foregroundColor(Tono.crema).lineLimit(1).minimumScaleFactor(0.7).frame(maxHeight: .infinity)
                    HStack(spacing: 8) { ForEach(Reloj.ACT, id: \.0) { a in Boton("empezar", a.0, si: url, dice: "Empezar a " + a.1.lowercased()) { ficha(a, 64, 13) } } }
                }
            } else if r.es == 3 {
                let m = Int((r.ac / 60).rounded())
                VStack(alignment: .leading, spacing: 2) {
                    Text(m < 1 ? "Un momento con Él" : m == 1 ? "1 minuto con Él" : m < 60 ? "\(m) minutos con Él" : "\(m / 60) h \(m % 60) min con Él").font(Letra.titulo(chico ? 23 : 29)).foregroundColor(Tono.crema).minimumScaleFactor(0.6)
                    if !chico { Text("Guardalo para que sume a tu meta de hoy.").font(Letra.chica(13)).foregroundColor(Tono.suave).lineLimit(1).minimumScaleFactor(0.8) }
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                if chico { Pildora("Guardar") } else { HStack(spacing: 8) { Link(destination: ruta("tiempo/" + r.paraGuardar)) { Pildora("Guardar en Mi tiempo") }; Boton("borrar", si: url) { Pildora("Descartar", .linea) } } }
            } else {
                Text(r.es == 2 ? "En pausa" : r.nombre).font(Letra.titulo(chico ? 21 : 25)).foregroundColor(Tono.crema).lineLimit(1)
                Group { if r.es == 1 { let i = Date().addingTimeInterval(-r.lleva); Text(timerInterval: i...i.addingTimeInterval(86_400), countsDown: false) } else { Text(Self.texto(r.ac)) } }
                    .font(.system(size: chico ? 32 : 42, weight: .light)).monospacedDigit().foregroundColor(Tono.crema).lineLimit(1).minimumScaleFactor(0.6).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                HStack(spacing: 8) {
                    if chico { Boton("pausa", si: url, dice: r.es == 2 ? "Seguir" : "Pausar") { Redondo(r.es == 2 ? "play.fill" : "pause.fill") }; Boton("fin", si: url) { Pildora("Terminar") } }
                    else { Boton(r.es == 2 ? "pausa" : "fin", si: url) { Pildora(r.es == 2 ? "Seguir" : "Terminar") }; Boton(r.es == 2 ? "fin" : "pausa", si: url) { Pildora(r.es == 2 ? "Terminar" : "Pausar", .linea) } }
                }
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).widgetURL(r.es == 3 ? ruta("tiempo/" + r.paraGuardar) : url).marco { Foto("fondo_alba") }
    }
    private static func texto(_ s: Double) -> String { let n = Int(s); return n >= 3600 ? String(format: "%d:%02d:%02d", n / 3600, n % 3600 / 60, n % 60) : String(format: "%d:%02d", n / 60, n % 60) }
    private func ficha(_ a: (String, String, String, String), _ alto: CGFloat, _ n: CGFloat) -> some View { Ficha(icono: a.3, t: a.1, n: n).frame(height: alto) }
}
struct Ficha: View {
    let icono: String, t: String, n: CGFloat
    var body: some View {
        VStack(spacing: 5) { Image(systemName: icono).font(.system(size: n + 5)).frame(height: n + 8); Text(t).font(Letra.firme(n)).lineLimit(1).minimumScaleFactor(0.7) }.foregroundColor(Tono.crema).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 15, style: .continuous).fill(Color.white.opacity(0.13))).overlay(RoundedRectangle(cornerRadius: 15, style: .continuous).strokeBorder(Tono.crema.opacity(0.2))).contentShape(Rectangle())
    }
}

struct PiezaAccesos: View {
    let fam: WidgetFamily, dia: Date
    private static let L = [("sun.max", "Devocional", "devocional"), ("timer", "Tiempo", "orar"), ("person.2", "Intercesión", "intercesion"), ("text.book.closed", "Mi diario", "diario"), ("book", "Everoom", "ruta/biblioteca.html"), ("graduationcap", "Campus", "ruta/campus.html")]
    private var fecha: String { let f = DateFormatter(); f.locale = Locale(identifier: "es_AR"); f.dateFormat = "EEEE d 'de' MMMM"; let t = f.string(from: dia); return t.prefix(1).uppercased() + t.dropFirst() }
    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(fecha).font(Letra.titulo(20)).foregroundColor(Tono.crema).lineLimit(1)
            ForEach([0, 3], id: \.self) { f in HStack(spacing: 7) { ForEach(f..<f + 3, id: \.self) { i in Link(destination: ruta(Self.L[i].2)) { Ficha(icono: Self.L[i].0, t: Self.L[i].1, n: 12) } } } }
        }.marco { Foto("fondo_mar") }
    }
}

extension View {
    /// La pantalla de bloqueo pone su propio fondo.
    @ViewBuilder func marcoVacio() -> some View { if #available(iOS 17.0, *) { containerBackground(for: .widget) { Color.clear } } else { self } }
}
