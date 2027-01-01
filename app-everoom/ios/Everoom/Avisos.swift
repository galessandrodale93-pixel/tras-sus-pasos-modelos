// El versículo del día como aviso. Lo programa el propio teléfono, así llega aunque no haya internet.
import Foundation
import UserNotifications

enum Avisos {
    private static let centro = UNUserNotificationCenter.current(), dias = 60 // el iPhone guarda hasta 64 avisos pendientes; se renuevan cada vez que se abre la app
    static var prendido: Bool { UserDefaults.standard.bool(forKey: "avisos.on") }
    static var hora: String { UserDefaults.standard.string(forKey: "avisos.hora") ?? "08:00" }

    static func permiso() async -> String {
        switch await centro.notificationSettings().authorizationStatus {
        case .authorized, .provisional, .ephemeral: return "si"
        case .denied: return "no"
        default: return "sin"
        }
    }

    static func elegir(_ on: Bool, _ h: String) async {
        UserDefaults.standard.set(on, forKey: "avisos.on")
        UserDefaults.standard.set(h.range(of: #"^([01]\d|2[0-3]):[0-5]\d$"#, options: .regularExpression) != nil ? h : "08:00", forKey: "avisos.hora")
        if on { _ = try? await centro.requestAuthorization(options: [.alert, .sound]) }
        programar()
    }

    static func programar() {
        let on = prendido, p = hora.split(separator: ":").compactMap { Int($0) }, cal = Calendar.current
        centro.getPendingNotificationRequests { pend in
            centro.removePendingNotificationRequests(withIdentifiers: pend.map(\.identifier).filter { $0.hasPrefix("versiculo-") })
            guard on, p.count == 2 else { return }
            for i in 0..<dias {
                guard let d = cal.date(byAdding: .day, value: i, to: Date()), let f = cal.date(bySettingHour: p[0], minute: p[1], second: 0, of: d), f > Date() else { continue }
                let v = Versiculo.de(f), c = UNMutableNotificationContent()
                c.title = v.r; c.body = v.t; c.sound = .default; c.userInfo = ["link": v.enlace.absoluteString]
                centro.add(UNNotificationRequest(identifier: "versiculo-\(i)", content: c, trigger: UNCalendarNotificationTrigger(dateMatching: cal.dateComponents([.year, .month, .day, .hour, .minute], from: f), repeats: false)))
            }
        }
    }
}
