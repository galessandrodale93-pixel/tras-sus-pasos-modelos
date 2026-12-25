// App de Habitat para iPhone: la web habitat-cfm.org con la barra de la app, más funciones del teléfono
// (avisos a la hora de orar, vibración, compartir y el widget del devocional del día).
import SwiftUI
import UserNotifications

@main
struct HabitatApp: App {
    @UIApplicationDelegateAdaptor(Delegado.self) var delegado
    @StateObject private var nav = Navegacion.shared

    var body: some Scene {
        WindowGroup {
            Pantalla()
                .environmentObject(nav)
                .onOpenURL { url in nav.abrir(url) }
        }
    }
}

/// Recibe los toques en los avisos y los enlaces habitat://… (widget) y le dice a la web adónde ir.
final class Navegacion: ObservableObject {
    static let shared = Navegacion()
    static let base = URL(string: "https://www.habitat-cfm.org")!
    @Published var destino: URL?

    init() {
        // Para las capturas automáticas: la app se abre con «-ruta /biblia.html».
        if let r = UserDefaults.standard.string(forKey: "ruta"), r.hasPrefix("/") {
            destino = URL(string: r + (r.contains("?") ? "&" : "?") + "app=1", relativeTo: Navegacion.base)?.absoluteURL
        }
    }

    func abrir(_ url: URL) {
        if url.scheme == "habitat" {
            // habitat://devocional → Intimidad, devocional; habitat://ruta/campus.html → esa página
            let host = url.host ?? ""
            switch host {
            case "devocional": destino = URL(string: "/intimidad.html?app=1#devocional", relativeTo: Navegacion.base)?.absoluteURL
            case "orar": destino = URL(string: "/intimidad.html?app=1#tiempo", relativeTo: Navegacion.base)?.absoluteURL
            case "ruta":
                // Solo páginas de Habitat: una dirección con doble barra llevaría a otro sitio.
                let camino = "/" + url.path.drop(while: { $0 == "/" || $0 == "\\" })
                destino = URL(string: camino + "?app=1", relativeTo: Navegacion.base)?.absoluteURL
            default: destino = URL(string: "/index.html?app=1", relativeTo: Navegacion.base)?.absoluteURL
            }
        } else if url.scheme == "https", Web.esHabitat(url.host ?? "") {
            destino = url
        }
    }
}

final class Delegado: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    // Con la app abierta, el aviso también se ve arriba.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }

    // Al tocar un aviso se abre la página que corresponde.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        if let link = response.notification.request.content.userInfo["link"] as? String, let url = URL(string: link) {
            Navegacion.shared.abrir(url)
        }
        completionHandler()
    }
}
