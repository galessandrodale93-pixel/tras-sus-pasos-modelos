// Los cinco widgets de Everoom. Ninguno necesita internet.
import SwiftUI
import WidgetKit

enum Grupo { static let id = "group.org.habitatcfm.everoom"; static let caja = UserDefaults(suiteName: id) ?? .standard }
func enlace(_ q: String) -> URL { URL(string: "everoom://abrir/" + (q.isEmpty ? "inicio" : q))! }

enum Toques {
    static func hacer(_ que: String, _ dato: String) {
        let c = Grupo.caja
        switch que {
        case "versiculo": Corrido.mas("versiculo", Int(dato) ?? 0)
        case "elige":
            guard c.string(forKey: "pregunta.clave") != Datos.clave("pregunta") else { return }
            c.set(Datos.clave("pregunta"), forKey: "pregunta.clave"); c.set(Int(dato) ?? 0, forKey: "pregunta.elegi")
            c.set(Array(Set((c.array(forKey: "pregunta.dias") as? [Int] ?? []) + [Dias.hoy()])).sorted().suffix(20).map { $0 }, forKey: "pregunta.dias")
        case "otrapregunta": Corrido.mas("pregunta", 1)
        case "ver": c.set(Datos.clave("palabra"), forKey: "palabra.vista")
        case "volver": c.removeObject(forKey: "palabra.vista")
        case "otrapalabra": Corrido.mas("palabra", 1)
        default: break
        }
    }
}

struct Datos: Codable {
    struct Pregunta: Codable { let q: String, o: [String], b: Int, e: String, v: String, r: String }
    struct Palabra: Codable { let h: String, t: String, s: String, q: String, r: String, n: String, g: Bool }
    let preguntas: [Pregunta], palabras: [Palabra], esdras: [String]
    static let todo: Datos = Bundle.main.url(forResource: "widgets", withExtension: "json").flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Datos.self, from: $0) }
        ?? Datos(preguntas: [Pregunta(q: "¿Qué es lo primero que Dios dice en Génesis 1?", o: ["Sea el mar", "Sea la luz", "Fructificad", "Hagamos al hombre"], b: 1, e: "La luz es lo primero que aparece por su palabra.", v: "0.1.3", r: "Génesis 1:3")], palabras: [Palabra(h: "שָׁלוֹם", t: "shalom", s: "Paz", q: "3.6.26", r: "Números 6:26", n: "Nombra una vida entera y en orden.", g: false)], esdras: ["¿Quién fue Ester?"])
    static func clave(_ k: String, _ d: Date = Date()) -> String { "\(Dias.hoy(d)).\(Corrido.de(k, d))" }
    /// Lo que la página le cuenta al widget de la lámpara.
    struct Progreso: Codable { var dias: [String] = [], leccion = "", cap = "", libro = "" }
    static var progreso: Progreso { Grupo.caja.data(forKey: "progreso").flatMap { try? JSONDecoder().decode(Progreso.self, from: $0) } ?? Progreso() }
    static func guardar(_ d: [String: Any]) {
        let p = Progreso(dias: d["dias"] as? [String] ?? [], leccion: d["leccion"] as? String ?? "", cap: d["cap"] as? String ?? "", libro: d["libro"] as? String ?? ""); let e = JSONEncoder(); e.outputFormatting = .sortedKeys
        guard let x = try? e.encode(p), x != Grupo.caja.data(forKey: "progreso") else { return }
        Grupo.caja.set(x, forKey: "progreso"); WidgetCenter.shared.reloadTimelines(ofKind: "lampara")
    }
    /// La misma cuenta que hace Everoom: una reserva de aceite por semana cubre un día perdido.
    static func racha(_ hechos: Set<Int>, _ hoy: Int) -> (Int, Set<Int>) {
        guard let primero = hechos.min() else { return (0, []) }
        var d = hechos.contains(hoy) ? hoy : hoy - 1, n = 0, falta: Int?, cubiertos = Set<Int>(), usadas = Set<Int>()
        while d >= primero { if hechos.contains(d) { n += 1; if let f = falta { cubiertos.insert(f) }; falta = nil } else { let l = d - Dias.semana(d); if usadas.contains(l) || falta != nil { break }; usadas.insert(l); falta = d }; d -= 1 }
        return (n, cubiertos)
    }
}

struct PiezaVersiculo: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let n = Corrido.de("versiculo", dia), v = Versiculo.de(dia, mas: n)
        switch fam {
        case .accessoryInline: Text("\(v.r) · Everoom").widgetURL(v.enlace)
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) { Text(v.r).font(.system(size: 13, weight: .semibold)); Text(v.t).font(.system(size: 13)).lineLimit(3).minimumScaleFactor(0.85) }.frame(maxWidth: .infinity, alignment: .leading).widgetURL(v.enlace).marcoVacio()
        default:
            VStack(alignment: .leading, spacing: 6) {
                // un versículo largo va entero: en el tamaño mediano le deja el lugar del título
                if fam == .systemLarge || (fam == .systemMedium && v.t.count < 110) {
                    HStack(spacing: 8) { Rotulo(n == 0 ? "VERSÍCULO DEL DÍA" : "OTRO VERSÍCULO"); Spacer() }
                }
                Text(v.t).font(Letra.texto(fam == .systemLarge ? 34 : fam == .systemSmall ? 20 : 24)).foregroundColor(Tono.crema).minimumScaleFactor(0.45).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                HStack(spacing: 8) {
                    Text(v.r).font(Letra.firme(14)).foregroundColor(Tono.oro).lineLimit(1).minimumScaleFactor(0.8); Spacer(minLength: 0)
                    if fam != .systemSmall {
                        Boton("versiculo", "-1", si: v.enlace, dice: "Versículo anterior") { Redondo("chevron.left") }; Boton("versiculo", "1", si: v.enlace, dice: "Otro versículo") { Redondo("chevron.right") }
                        Link(destination: v.enlace) { Pildora("Estudiar") }
                    }
                }
            }.widgetURL(v.enlace).marco { Foto("fondo_versiculo") }
        }
    }
}

struct PiezaPregunta: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let L = Datos.todo.preguntas, x = L[gira(Versiculo.dia(dia) + Corrido.de("pregunta", dia), L.count)], c = Grupo.caja, hecha = c.string(forKey: "pregunta.clave") == Datos.clave("pregunta", dia), bien = c.integer(forKey: "pregunta.elegi") == x.b
        let hoy = Dias.hoy(dia), s = Dias.semana(hoy), dias = Set(c.array(forKey: "pregunta.dias") as? [Int] ?? []), grande = fam == .systemLarge
        VStack(alignment: .leading, spacing: grande ? 12 : 5) {
            HStack { Rotulo(!hecha ? "PREGUNTA DEL DÍA" : bien ? "¡MUY BIEN!" : "CASI"); Spacer(); Semana(dias: (0..<7).map { dias.contains(hoy - s + $0) ? 1 : 0 }, hoy: s, letras: false) }
            if hecha {
                VStack(alignment: .leading, spacing: grande ? 10 : 2) {
                    Text(x.o[x.b]).font(Letra.titulo(grande ? 38 : 24)).foregroundColor(Tono.oro).minimumScaleFactor(0.6).lineLimit(2)
                    Text(x.e).font(Letra.chica(grande ? 17 : 13)).foregroundColor(Tono.crema).lineSpacing(1).minimumScaleFactor(0.7)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                HStack(spacing: 8) { Link(destination: enlace(x.v)) { Pildora("Leer \(x.r)") }; Boton("otrapregunta", si: enlace("l")) { Pildora("Otra pregunta", .linea) } }
            } else {
                Text(x.q).font(Letra.texto(grande ? 32 : 20)).foregroundColor(Tono.crema).minimumScaleFactor(0.6).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                ForEach([0, 2], id: \.self) { f in HStack(spacing: 7) { ForEach([f, f + 1], id: \.self) { i in Boton("elige", "\(i)", si: enlace("l")) { opcion(x.o[i], grande) } } } }
            }
        }.widgetURL(enlace(hecha ? x.v : "l")).marco { Foto("fondo_pregunta") }
    }
    private func opcion(_ t: String, _ g: Bool) -> some View {
        Text(t).font(Letra.firme(g ? 15 : 13)).foregroundColor(Tono.crema).multilineTextAlignment(.center).lineLimit(g ? 2 : 1).minimumScaleFactor(0.65).padding(.horizontal, 6).frame(maxWidth: .infinity).frame(height: g ? 58 : 32)
            .background(RoundedRectangle(cornerRadius: g ? 16 : 11).fill(Color.white.opacity(0.13))).overlay(RoundedRectangle(cornerRadius: g ? 16 : 11).strokeBorder(Tono.crema.opacity(0.27)))
    }
}

struct PiezaPalabra: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let L = Datos.todo.palabras, x = L[gira(Versiculo.dia(dia) + Corrido.de("palabra", dia), L.count)], dorso = Grupo.caja.string(forKey: "palabra.vista") == Datos.clave("palabra", dia), chico = fam == .systemSmall
        VStack(spacing: 4) {
            HStack { Rotulo(chico ? (x.g ? "GRIEGO" : "HEBREO") : "PALABRA DEL DÍA · " + (x.g ? "GRIEGO" : "HEBREO"), Tono.cobre); Spacer(minLength: 0) }
            if dorso {
                VStack(spacing: 1) {
                    Text(x.s).font(Letra.titulo(chico ? 25 : 32)).foregroundColor(Tono.tinta).lineLimit(2).minimumScaleFactor(0.6)
                    Text("\(x.t)  ·  \(x.h)").font(Letra.cursiva(chico ? 15 : 17)).foregroundColor(Tono.cobre).lineLimit(1)
                    Text(x.n).font(Letra.chica(chico ? 11.5 : 13)).foregroundColor(Tono.tinta).lineLimit(4).minimumScaleFactor(0.7)
                }.multilineTextAlignment(.center).frame(maxWidth: .infinity, maxHeight: .infinity)
                HStack(spacing: 8) { if !chico { Link(destination: enlace(x.q)) { Pildora(x.r, .tinta) } }; Boton("otrapalabra", si: enlace(x.q)) { Pildora("Otra palabra", .papel, alto: chico ? 30 : 34) } }
            } else {
                VStack(spacing: -2) { Text(x.h).font(.system(size: chico ? 40 : 46, design: .serif)).foregroundColor(Tono.tinta).lineLimit(1).minimumScaleFactor(0.5); Text(x.t).font(Letra.cursiva(chico ? 20 : 22)).foregroundColor(Tono.cobre) }.frame(maxWidth: .infinity, maxHeight: .infinity)
                Boton("ver", si: enlace(x.q)) { Pildora("¿Qué significa?", .tinta, alto: chico ? 30 : 34) }
            }
        }.widgetURL(enlace(x.q)).marco { Tono.papel }
    }
}

struct PiezaLampara: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let p = Datos.progreso, hoy = Dias.hoy(dia), s = Dias.semana(hoy), hechos = Set(p.dias.compactMap(Dias.numero)), r = Datos.racha(hechos, hoy), n = r.0, on = hechos.contains(hoy), lec = enlace("l" + (p.leccion.isEmpty ? "0.0" : p.leccion))
        switch fam {
        case .accessoryCircular: ZStack { AccessoryWidgetBackground(); VStack(spacing: -1) { Image(systemName: on ? "flame.fill" : "flame").font(.system(size: 17)); Text("\(n)").font(.system(size: 17, weight: .semibold)) } }.widgetURL(lec).marcoVacio()
        case .systemSmall:
            VStack(alignment: .leading, spacing: 2) { Dibujo(on ? "lampara" : "lampara_apagada").frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading); Text(titulo(n)).font(Letra.titulo(n == 0 ? 20 : 28)).foregroundColor(Tono.crema).lineLimit(1).minimumScaleFactor(0.6); Text(on ? "Encendida hoy" : "Dos minutos y se enciende").font(Letra.chica(11.5)).foregroundColor(Tono.suave).lineLimit(1).minimumScaleFactor(0.8) }
                .widgetURL(lec).marco { Foto(on || n > 0 ? "fondo_lampara" : "fondo_lampara_apagada") }
        default:
            VStack(spacing: 8) {
                HStack(spacing: 14) {
                    Dibujo(on ? "lampara" : "lampara_apagada").frame(width: 104).accessibilityLabel(on ? "Lámpara encendida" : "Lámpara apagada")
                    VStack(alignment: .leading, spacing: 1) {
                        Text(titulo(n)).font(Letra.titulo(n == 0 ? 24 : 31)).foregroundColor(Tono.crema).lineLimit(2).minimumScaleFactor(0.6)
                        Text(on ? "La meta de hoy está viva." : n > 0 ? "Hacé una lección y sigue encendida." : "Dos minutos por día alcanzan.").font(Letra.chica(12.5)).foregroundColor(Tono.suave).lineLimit(2).minimumScaleFactor(0.8)
                        Spacer(minLength: 2); Semana(dias: (0..<7).map { let d = hoy - s + $0; return hechos.contains(d) ? 1 : r.1.contains(d) ? 2 : 0 }, hoy: s, letras: true)
                    }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                }
                HStack(spacing: 8) { Link(destination: lec) { Pildora(on ? "Otra lección" : "Hacer una lección", ancha: true) }; Link(destination: enlace("c" + (p.cap.isEmpty ? "42.1" : p.cap))) { Pildora(p.libro.isEmpty ? "Leer Juan 1" : "Seguir en \(p.libro)", .linea, ancha: true) } }
            }.widgetURL(enlace("l")).marco { Foto(on || n > 0 ? "fondo_lampara" : "fondo_lampara_apagada") }
        }
    }
    private func titulo(_ n: Int) -> String { n == 0 ? "Encendé tu lámpara" : n == 1 ? "1 día" : "\(n) días" }
}

struct PiezaEsdras: View {
    let fam: WidgetFamily, dia: Date
    var body: some View {
        let L = Datos.todo.esdras, b = Versiculo.dia(dia) * 3, grande = fam == .systemLarge
        VStack(alignment: .leading, spacing: grande ? 12 : 6) {
            Text("Preguntale a Esdras").font(Letra.titulo(grande ? 38 : 24)).foregroundColor(Tono.crema).lineLimit(grande ? 3 : 1).minimumScaleFactor(0.7).frame(maxWidth: grande ? 190 : .infinity, maxHeight: .infinity, alignment: .leading)
            ForEach(0..<3, id: \.self) { i in let n = gira(b + i, L.count); Link(destination: enlace("e\(n)")) { Pildora(L[n], .linea, alto: grande ? 42 : 30).background(Capsule().fill(Tono.hondo.opacity(grande ? 0.72 : 0))) } }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).widgetURL(enlace("e"))
            .marco { ZStack(alignment: .bottomTrailing) { Foto("fondo_esdras"); Dibujo("esdras").padding(.top, grande ? 70 : 12).offset(x: grande ? 44 : 0) } }
    }
}

extension View {
    /// La pantalla de bloqueo pone su propio fondo.
    @ViewBuilder func marcoVacio() -> some View { if #available(iOS 17.0, *) { containerBackground(for: .widget) { Color.clear } } else { self } }
}
