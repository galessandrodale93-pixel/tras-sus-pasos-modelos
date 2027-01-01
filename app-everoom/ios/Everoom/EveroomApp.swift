// Everoom para iPhone: la página en vivo cuando hay internet y la misma página, guardada en la app, cuando no.
// Lo propio del teléfono: leer sin conexión, el widget, el versículo del día a la hora elegida y la Biblia en audio con la pantalla apagada.
import SwiftUI
import AVFoundation
import UserNotifications

@main
struct EveroomApp: App {
    @UIApplicationDelegateAdaptor(Delegado.self) var delegado
    @StateObject private var nav = Navegacion.shared
    @Environment(\.scenePhase) private var fase

    var body: some Scene {
        WindowGroup {
            Pantalla().environmentObject(nav).onOpenURL { nav.abrir($0) }.preferredColorScheme(.dark)
        }
        .onChange(of: fase) { f in if f == .active { Avisos.programar() } }
    }
}

/// Recibe los toques en los widgets y en el aviso: everoom://abrir/18.23.1 (versículo), c42.3 (capítulo), l0.1 (lección), e4 (pregunta para Esdras)
final class Navegacion: ObservableObject {
    static let shared = Navegacion()
    @Published var versiculo: String?

    init() { if let q = UserDefaults.standard.string(forKey: "abrir") { versiculo = Navegacion.valido(q) } } // para las capturas automáticas

    static func valido(_ q: String) -> String? { q.range(of: #"^(\d{1,2}\.\d{1,3}\.\d{1,3}|l(\d{1,2}\.\d)?|c\d{1,2}\.\d{1,3}|e\d{0,2})$"#, options: .regularExpression) != nil ? q : nil }
    func abrir(_ url: URL) {
        guard url.scheme == "everoom", url.host == "abrir", let q = Navegacion.valido(url.lastPathComponent) else { return }
        versiculo = q
    }
}

final class Delegado: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        return true
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler h: @escaping (UNNotificationPresentationOptions) -> Void) { h([.banner, .sound, .list]) }
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler h: @escaping () -> Void) {
        if let l = response.notification.request.content.userInfo["link"] as? String, let u = URL(string: l) { Navegacion.shared.abrir(u) }
        h()
    }
}
