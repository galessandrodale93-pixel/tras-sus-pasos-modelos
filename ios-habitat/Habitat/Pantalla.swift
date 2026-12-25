// La web adentro de la app: WKWebView a pantalla completa (la web ya respeta los bordes del iPhone),
// con tirar para recargar, aviso sin conexión, enlaces de afuera en Safari y permisos de cámara y micrófono para Comunidad.
import SwiftUI
import WebKit

struct Pantalla: View {
    @EnvironmentObject var nav: Navegacion
    @State private var sinConexion = false
    @State private var cargando = true
    @State private var reintentar = 0

    var body: some View {
        ZStack {
            Color("Fondo").ignoresSafeArea()
            Web(sinConexion: $sinConexion, cargando: $cargando, reintentar: $reintentar)
                .ignoresSafeArea()
            if cargando && !sinConexion {
                Image("Marca").resizable().frame(width: 120, height: 120)
                    .transition(.opacity)
            }
            if sinConexion {
                VStack(spacing: 14) {
                    Image("Marca").resizable().frame(width: 84, height: 84)
                    Text("Sin conexión").font(.custom("Georgia", size: 26))
                    Text("Revisá tu internet y volvé a intentar.").font(.system(size: 16)).foregroundColor(.secondary)
                    Button("Reintentar") { sinConexion = false; reintentar += 1 }
                        .font(.system(size: 16, weight: .bold))
                        .padding(.horizontal, 26).padding(.vertical, 13)
                        .background(Color("AccentColor")).foregroundColor(Color("Fondo")).clipShape(Capsule())
                }
                .padding(30)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color("Fondo").ignoresSafeArea())
            }
        }
        .animation(.easeOut(duration: 0.3), value: cargando)
    }
}

struct Web: UIViewRepresentable {
    @EnvironmentObject var nav: Navegacion
    @Binding var sinConexion: Bool
    @Binding var cargando: Bool
    @Binding var reintentar: Int

    static let inicio = URL(string: "https://www.habitat-cfm.org/index.html?app=1")!
    // Páginas que se abren adentro de la app (la web, su inicio de sesión y Comunidad). El resto va a Safari.
    static let adentro = ["habitat-cfm.org", "wix.com", "wixapis.com", "accounts.google.com", "appleid.apple.com", "facebook.com"]
    // Los servidores de Habitat, con su dirección completa: en workers.dev puede publicar cualquiera.
    static let servidores = ["habitat-comunidad.galessandrodale-93.workers.dev", "tsp-mundo.galessandrodale-93.workers.dev", "tsp-assets.galessandrodale-93.workers.dev"]
    // Las únicas páginas (y nunca un marco ajeno) que hablan con el teléfono (avisos, compartir) y usan cámara y micrófono sin otro cartel.
    static func esHabitat(_ host: String) -> Bool { let h = host.lowercased(); return h == "habitat-cfm.org" || h == "www.habitat-cfm.org" }

    func makeCoordinator() -> Coordinador { Coordinador(self) }

    func makeUIView(context: Context) -> WKWebView {
        let conf = WKWebViewConfiguration()
        conf.allowsInlineMediaPlayback = true
        conf.mediaTypesRequiringUserActionForPlayback = []
        conf.applicationNameForUserAgent = "HabitatApp/1 Mobile/15E148 Safari/604.1"
        conf.websiteDataStore = .default()
        let ctl = WKUserContentController()
        ctl.addUserScript(WKUserScript(source: Puente.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        ctl.add(context.coordinator, name: "habitat")
        conf.userContentController = ctl

        let w = WKWebView(frame: .zero, configuration: conf)
        w.navigationDelegate = context.coordinator
        w.uiDelegate = context.coordinator
        w.allowsBackForwardNavigationGestures = true
        w.isOpaque = false
        w.backgroundColor = UIColor(named: "Fondo")
        w.scrollView.backgroundColor = UIColor(named: "Fondo")
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.scrollView.keyboardDismissMode = .interactive
        if #available(iOS 16.4, *) { w.isInspectable = true }
        let rc = UIRefreshControl()
        rc.addTarget(context.coordinator, action: #selector(Coordinador.recargar(_:)), for: .valueChanged)
        w.scrollView.refreshControl = rc
        context.coordinator.web = w
        w.load(URLRequest(url: nav.destino ?? Web.inicio))
        nav.destino = nil
        return w
    }

    func updateUIView(_ w: WKWebView, context: Context) {
        if let d = nav.destino {
            DispatchQueue.main.async { nav.destino = nil }
            w.load(URLRequest(url: d))
        }
        if reintentar != context.coordinator.vistos {
            context.coordinator.vistos = reintentar
            if w.url == nil { w.load(URLRequest(url: Web.inicio)) } else { w.reload() }
        }
    }

    static func esAdentro(_ url: URL) -> Bool {
        guard let h = url.host?.lowercased() else { return false }
        guard url.scheme?.lowercased() == "https" else { return false }
        return servidores.contains(h) || adentro.contains { h == $0 || h.hasSuffix("." + $0) }
    }

    final class Coordinador: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        let padre: Web
        weak var web: WKWebView?
        var vistos = 0
        lazy var puente = Puente(responder: { [weak self] js in self?.web?.evaluateJavaScript(js, completionHandler: nil) })

        init(_ p: Web) { padre = p }

        @objc func recargar(_ rc: UIRefreshControl) {
            web?.reload()
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { rc.endRefreshing() }
        }

        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
            let o = m.frameInfo.securityOrigin
            guard m.frameInfo.isMainFrame, o.protocol == "https", Web.esHabitat(o.host) else { return }
            puente.recibir(m.body, desde: web)
        }

        // Navegación: la web y su inicio de sesión adentro; teléfono, mail, WhatsApp y otras páginas afuera.
        func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = a.request.url, let esq = url.scheme?.lowercased() else { return decisionHandler(.allow) }
            if esq == "about" || esq == "blob" || esq == "data" { return decisionHandler(.allow) }
            if esq != "http" && esq != "https" {
                // Teléfono, mail o WhatsApp se abren cuando los toca la persona en una página de Habitat, nunca un marco ajeno.
                if a.sourceFrame.isMainFrame, Web.esHabitat(a.sourceFrame.securityOrigin.host) { UIApplication.shared.open(url) }
                return decisionHandler(.cancel)
            }
            let principal = a.targetFrame?.isMainFrame ?? true
            if principal && !Web.esAdentro(url) {
                UIApplication.shared.open(url); return decisionHandler(.cancel)
            }
            decisionHandler(.allow)
        }

        func webView(_ w: WKWebView, didStartProvisionalNavigation n: WKNavigation!) {}

        func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
            DispatchQueue.main.async { self.padre.cargando = false; self.padre.sinConexion = false }
        }

        func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { fallo(e) }
        func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { fallo(e) }

        private func fallo(_ e: Error) {
            let c = (e as NSError).code
            if c == NSURLErrorCancelled { return }
            let red = [NSURLErrorNotConnectedToInternet, NSURLErrorNetworkConnectionLost, NSURLErrorTimedOut, NSURLErrorCannotFindHost, NSURLErrorCannotConnectToHost, NSURLErrorDataNotAllowed]
            if red.contains(c) { DispatchQueue.main.async { self.padre.sinConexion = true; self.padre.cargando = false } }
        }

        // Si la web se cierra por memoria, se vuelve a cargar.
        func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

        // target=_blank y window.open: adentro si es de Habitat, si no en Safari.
        func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
            if let url = a.request.url {
                if Web.esAdentro(url) { w.load(a.request) } else { UIApplication.shared.open(url) }
            }
            return nil
        }

        // Cámara y micrófono para llamadas y audios de Comunidad (el iPhone pregunta la primera vez).
        @available(iOS 15.0, *)
        func webView(_ w: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            decisionHandler(origin.protocol == "https" && Web.esHabitat(origin.host) && frame.isMainFrame ? .grant : .prompt)
        }

        // alert, confirm y prompt de la web como diálogos del iPhone.
        func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
            let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler() })
            mostrar(a) { completionHandler() }
        }

        func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
            a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler(true) })
            mostrar(a) { completionHandler(false) }
        }

        func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
            let a = UIAlertController(title: nil, message: p, preferredStyle: .alert)
            a.addTextField { $0.text = d }
            a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(nil) })
            a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
            mostrar(a) { completionHandler(nil) }
        }

        private func mostrar(_ a: UIAlertController, sino: () -> Void) {
            guard let raiz = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first?.rootViewController else { return sino() }
            var top = raiz
            while let p = top.presentedViewController { top = p }
            top.present(a, animated: true)
        }
    }
}
