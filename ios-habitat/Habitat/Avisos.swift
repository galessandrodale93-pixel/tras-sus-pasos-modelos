// Avisos del iPhone, programados en el mismo teléfono (llegan aunque no haya internet):
// la hora de estar con Dios en los días elegidos y, a la noche, la meta del día si todavía falta.
import Foundation
import UserNotifications

enum Avisos {
    static let centro = UNUserNotificationCenter.current()
    static let clave = "habitat.avisos.prefs"

    static func estado(_ listo: @escaping (Any?) -> Void) {
        centro.getNotificationSettings { s in
            let e: String
            switch s.authorizationStatus {
            case .authorized, .provisional, .ephemeral: e = "granted"
            case .denied: e = "denied"
            default: e = "default"
            }
            listo(["permiso": e])
        }
    }

    static func pedirPermiso(_ listo: @escaping (Any?) -> Void) {
        centro.requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
            listo(["permiso": ok ? "granted" : "denied"])
            if ok, let d = UserDefaults.standard.data(forKey: clave), let p = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] { programar(p) { _ in } }
        }
    }

    private static func horaMin(_ h: Any?, _ def: (Int, Int)) -> (Int, Int) {
        guard let s = h as? String else { return def }
        let p = s.split(separator: ":").compactMap { Int($0) }
        return p.count >= 2 ? (p[0], p[1]) : def
    }

    private static func contenido(_ titulo: String, _ texto: String, _ link: String) -> UNMutableNotificationContent {
        let c = UNMutableNotificationContent()
        c.title = titulo
        c.body = texto
        c.sound = .default
        c.userInfo = ["link": link]
        return c
    }

    static func programar(_ prefs: [String: Any], _ listo: @escaping (Any?) -> Void) {
        if JSONSerialization.isValidJSONObject(prefs), let d = try? JSONSerialization.data(withJSONObject: prefs) { UserDefaults.standard.set(d, forKey: clave) }
        centro.getPendingNotificationRequests { pend in
            centro.removePendingNotificationRequests(withIdentifiers: pend.map(\.identifier).filter { $0.hasPrefix("orar-") || $0.hasPrefix("meta-") })
            var n = 0
            // Hora de estar con Dios: se repite cada semana en los días elegidos (0 = domingo).
            if let o = prefs["orar"] as? [String: Any], o["on"] as? Bool ?? true {
                let (h, m) = horaMin(o["h"], (7, 0))
                let dias = (o["d"] as? [Int]) ?? [0, 1, 2, 3, 4, 5, 6]
                for d in dias {
                    var dc = DateComponents(); dc.weekday = d + 1; dc.hour = h; dc.minute = m
                    let r = UNNotificationRequest(identifier: "orar-\(d)", content: contenido("Es tu tiempo con Dios 🙏", "Él te espera. Abrí el devocional de hoy y quedate un rato en Su presencia.", "habitat://devocional"), trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: true))
                    centro.add(r); n += 1
                }
            }
            // Meta del día: uno por día para la próxima semana; si la cumplís, se borra el de hoy.
            if let mt = prefs["meta"] as? [String: Any], mt["on"] as? Bool ?? true {
                let (h, m) = horaMin(mt["h"], (21, 0))
                let cal = Calendar.current
                let hechos = UserDefaults.standard.string(forKey: "habitat.avisos.metaHoy")
                for i in 0..<8 {
                    guard let dia = cal.date(byAdding: .day, value: i, to: Date()) else { continue }
                    let k = fecha(dia)
                    if k == hechos { continue }
                    var dc = cal.dateComponents([.year, .month, .day], from: dia); dc.hour = h; dc.minute = m
                    guard let cuando = cal.date(from: dc), cuando > Date() else { continue }
                    let r = UNNotificationRequest(identifier: "meta-" + k, content: contenido("Todavía te falta para tu meta", "Un rato con Dios antes de terminar el día. ¿Empezamos?", "habitat://orar"), trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: false))
                    centro.add(r); n += 1
                }
            }
            listo(["programados": n])
        }
    }

    static func fecha(_ d: Date) -> String {
        let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: d)
    }

    static func metaCumplida() {
        let k = fecha(Date())
        UserDefaults.standard.set(k, forKey: "habitat.avisos.metaHoy")
        centro.removePendingNotificationRequests(withIdentifiers: ["meta-" + k])
    }

    static func prueba(_ listo: @escaping (Any?) -> Void) {
        let r = UNNotificationRequest(identifier: "prueba", content: contenido("Así te van a llegar los avisos 🙌🏽", "Habitat te recuerda tu tiempo con Dios.", "habitat://orar"), trigger: UNTimeIntervalNotificationTrigger(timeInterval: 3, repeats: false))
        centro.add(r) { e in listo(e == nil) }
    }
}
