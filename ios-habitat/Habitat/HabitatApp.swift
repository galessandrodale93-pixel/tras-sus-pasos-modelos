// App de Habitat para iPhone: la web habitat-cfm.org con la barra de la app, más funciones del teléfono
// (avisos a la hora de orar, vibración, compartir y el widget del devocional del día).
import SwiftUI
import UserNotifications
import WidgetKit

@main
struct HabitatApp: App {
    @UIApplicationDelegateAdaptor(Delegado.self) var delegado
    @StateObject private var nav = Navegacion.shared

    @ViewBuilder private var raiz: some View {
        #if DEBUG
        if UserDefaults.standard.integer(forKey: "widgets") > 0 { Muestra(g: UserDefaults.standard.integer(forKey: "widgets")) } else { Pantalla() }
        #else
        Pantalla()
        #endif
    }

    var body: some Scene {
        WindowGroup {
            raiz
                .environmentObject(nav)
                .onOpenURL { url in nav.abrir(url) }
        }
    }
}

#if DEBUG
/// «-widgets 1» a 3: los widgets dentro de la app, para revisarlos sin ponerlos a mano.
private struct Muestra: View {
    let g: Int
    var body: some View {
        let d = Date(), e = Entrada(date: d, devo: Fuente.ejemplo); Grupo.caja.set(g - 1, forKey: "devo.ver"); Grupo.caja.set(Dias.hoy(), forKey: "devo.dia")
        (g == 1 ? Reloj() : Reloj(es: g == 2 ? 1 : 3, a: "orar", ini: d.timeIntervalSince1970 - 754, desde: d.timeIntervalSince1970 - 754, ac: g == 2 ? 0 : 754)).guarda()
        return VStack(spacing: 14) {
            PiezaDevocional(fam: .systemMedium, e: e).frame(width: 364, height: 170)
            PiezaTiempo(fam: .systemMedium, dia: d).frame(width: 364, height: 170)
            HStack(spacing: 24) { PiezaDevocional(fam: .systemSmall, e: e).frame(width: 170, height: 170); PiezaTiempo(fam: .systemSmall, dia: d).frame(width: 170, height: 170) }
            PiezaAccesos(fam: .systemMedium, dia: d).frame(width: 364, height: 170)
        }.environment(\.enMuestra, true).frame(maxWidth: .infinity, maxHeight: .infinity).background(LinearGradient(colors: [Color(red: 0.91, green: 0.87, blue: 0.79), Color(red: 0.30, green: 0.44, blue: 0.41)], startPoint: .topLeading, endPoint: .bottomTrailing)).ignoresSafeArea()
    }
}
#endif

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
            case "intercesion", "diario": destino = URL(string: "/intimidad.html?app=1#" + host, relativeTo: Navegacion.base)?.absoluteURL
            case "tiempo":
                // Un tiempo contado desde el widget: orar.inicio.segundos. La web lo suma a «Mi tiempo».
                let t = url.lastPathComponent
                guard t.range(of: #"^(orar|adorar|leer|escribir)\.\d{13}\.\d{1,6}$"#, options: .regularExpression) != nil else { return }
                destino = URL(string: "/intimidad.html?app=1&tiempo=\(t)#tiempo", relativeTo: Navegacion.base)?.absoluteURL
                if Reloj.hoy.es == 3 { Reloj().guarda(); WidgetCenter.shared.reloadTimelines(ofKind: "tiempo") }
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
