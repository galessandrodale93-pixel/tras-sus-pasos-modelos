// El versículo del día: la misma lista y la misma cuenta que la portada de Everoom, guardadas en la app.
import Foundation

struct Versiculo: Codable {
    let q: String   // libro.capítulo.versículo, como los nombra la página
    let r: String
    let t: String
    var enlace: URL { URL(string: "everoom://abrir/" + q)! }

    private struct Datos: Codable { let desfase: Double; let lista: [Versiculo] }
    private static let datos: Datos = {
        if let u = Bundle.main.url(forResource: "versiculos", withExtension: "json"), let d = try? Data(contentsOf: u), let x = try? JSONDecoder().decode(Datos.self, from: d), !x.lista.isEmpty { return x }
        return Datos(desfase: 10_800_000, lista: [Versiculo(q: "18.23.1", r: "Salmos 23:1", t: "El Señor es mi pastor, nada me falta.")])
    }()

    static func dia(_ f: Date = Date()) -> Int { Int((f.timeIntervalSince1970 * 1000 - datos.desfase) / 86_400_000) }
    static func de(_ f: Date = Date(), mas: Int = 0) -> Versiculo { datos.lista[gira(dia(f) + mas, datos.lista.count)] }
    /// Cuándo empieza el versículo que sigue: la medianoche de Argentina, igual que en la web.
    static func cambio(_ f: Date = Date(), _ n: Int = 1) -> Date { Date(timeIntervalSince1970: (Double(dia(f) + n) * 86_400_000 + datos.desfase) / 1000) }
}
