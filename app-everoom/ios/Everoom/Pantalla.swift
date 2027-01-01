import SwiftUI
import WebKit
import Network
import WidgetKit

struct Pantalla: View {
    @EnvironmentObject var nav: Navegacion
    @State private var lista = false

    var body: some View {
        #if DEBUG
        if UserDefaults.standard.integer(forKey: "widgets") > 0 { muestra } else { app } // «-widgets 1» a 5: para revisarlos sin ponerlos a mano
        #else
        app
        #endif
    }

    #if DEBUG
    private var muestra: some View {
        let d = Date(), g = UserDefaults.standard.integer(forKey: "widgets"), c = Grupo.caja
        if g == 1 { ["pregunta.clave", "palabra.vista", "versiculo.dia", "pregunta.dia", "palabra.dia"].forEach { c.removeObject(forKey: $0) } }
        if g == 3 { let b = Datos.todo.preguntas[gira(Versiculo.dia(d), Datos.todo.preguntas.count)].b; c.removeObject(forKey: "pregunta.clave"); Toques.hacer("elige", "\(b)"); Toques.hacer("ver", ""); Toques.hacer("versiculo", "1") }
        if g >= 2 { let h = Dias.hoy(); Datos.guardar(["dias": [h, h - 1, h - 2, h - 4, h - 5].map(Dias.texto), "leccion": "0.1", "cap": "44.8", "libro": "Romanos 8"]) }
        return VStack(spacing: 14) {
            switch g {
            case 1: caja(364, 170) { PiezaVersiculo(fam: .systemMedium, dia: d) }; caja(364, 170) { PiezaPregunta(fam: .systemMedium, dia: d) }; HStack(spacing: 24) { caja(170, 170) { PiezaVersiculo(fam: .systemSmall, dia: d) }; caja(170, 170) { PiezaPalabra(fam: .systemSmall, dia: d) } }; caja(364, 170) { PiezaPalabra(fam: .systemMedium, dia: d) }
            case 2: caja(364, 170) { PiezaLampara(fam: .systemMedium, dia: d) }; caja(364, 170) { PiezaEsdras(fam: .systemMedium, dia: d) }; HStack(spacing: 24) { caja(170, 170) { PiezaLampara(fam: .systemSmall, dia: d) }; caja(170, 170) { PiezaVersiculo(fam: .systemSmall, dia: d) } }
            case 3: caja(364, 170) { PiezaVersiculo(fam: .systemMedium, dia: d) }; caja(364, 170) { PiezaPregunta(fam: .systemMedium, dia: d) }; HStack(spacing: 24) { caja(170, 170) { PiezaPalabra(fam: .systemSmall, dia: d) }; caja(170, 170) { PiezaLampara(fam: .systemSmall, dia: d) } }; caja(364, 170) { PiezaPalabra(fam: .systemMedium, dia: d) }
            case 4: caja(364, 382) { PiezaPregunta(fam: .systemLarge, dia: d) }; caja(364, 382) { PiezaEsdras(fam: .systemLarge, dia: d) }
            default: caja(364, 382) { PiezaVersiculo(fam: .systemLarge, dia: d) }
            }
        }.environment(\.enMuestra, true).frame(maxWidth: .infinity, maxHeight: .infinity).background(LinearGradient(colors: [Color(red: 0.91, green: 0.87, blue: 0.79), Color(red: 0.30, green: 0.44, blue: 0.41)], startPoint: .topLeading, endPoint: .bottomTrailing)).ignoresSafeArea()
    }
    private func caja<V: View>(_ w: CGFloat, _ h: CGFloat, @ViewBuilder _ v: () -> V) -> some View { v().frame(width: w, height: h) }
    #endif

    private var app: some View {
        ZStack {
            Color("Fondo").ignoresSafeArea()
            Web(lista: $lista).ignoresSafeArea(.container, edges: [.bottom, .horizontal]) // empieza debajo de la hora y llega hasta abajo
            if !lista { ZStack { Color("Fondo"); Image("Marca").resizable().frame(width: 190, height: 190) }.ignoresSafeArea().transition(.opacity) }
        }
        .animation(.easeOut(duration: 0.3), value: lista)
        .task { try? await Task.sleep(nanoseconds: 6_000_000_000); lista = true } // nunca más de 6 segundos con la pantalla de entrada
    }
}

struct Web: UIViewRepresentable {
    @EnvironmentObject var nav: Navegacion
    @Binding var lista: Bool

    func makeCoordinator() -> Coordinador { Coordinador { lista = true } }
    func makeUIView(context: Context) -> WKWebView {
        let q = nav.versiculo; DispatchQueue.main.async { nav.versiculo = nil }
        return context.coordinator.armar(q)
    }
    func updateUIView(_ w: WKWebView, context: Context) {
        guard let q = nav.versiculo else { return }
        DispatchQueue.main.async { nav.versiculo = nil }
        context.coordinator.abrir(q)
    }
}

final class Coordinador: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    private var web: WKWebView!
    private let alListo: () -> Void, pase = Pase(), monitor = NWPathMonitor()
    private var red = true, versiculo: String?, llevadas: [String] = []
    private let capa: String = { let u = Bundle.main.bundleURL.appendingPathComponent("web/app.js"); return (try? String(contentsOf: u, encoding: .utf8)) ?? "" }()

    init(_ f: @escaping () -> Void) { alListo = f }
    deinit { monitor.cancel() }

    func armar(_ q: String?) -> WKWebView {
        versiculo = q
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []
        c.applicationNameForUserAgent = "Mobile/15E148 Safari/604.1 HabitatApp/1 EveroomApp/1"
        c.setURLSchemeHandler(Guardada(), forURLScheme: Sitio.esquema)
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "everoom")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self; web.uiDelegate = self; web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false; web.backgroundColor = UIColor(named: "Fondo"); web.scrollView.backgroundColor = UIColor(named: "Fondo"); web.scrollView.contentInsetAdjustmentBehavior = .never
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        monitor.pathUpdateHandler = { [weak self] p in DispatchQueue.main.async { self?.cambio(p.status == .satisfied) } }
        monitor.start(queue: .global(qos: .utility))
        carga(local: UserDefaults.standard.bool(forKey: "local")) // «-local 1» para las capturas automáticas
        return web
    }

    func abrir(_ q: String) {
        if let u = web.url, u.path == "/biblioteca.html" { web.evaluateJavaScript("window.EveroomApp&&EveroomApp.abrir('\(q)')") } else { versiculo = q; carga(local: !red) }
    }

    private func carga(local: Bool, _ hash: String = "") { web.load(URLRequest(url: Sitio.inicio(local: local, hash))) }
    private func cambio(_ si: Bool) { guard si != red else { return }; red = si; web.evaluateJavaScript("window.EveroomApp&&EveroomApp.red(\(si))") }

    /// La capa de la app entra antes que cada página, con lo que esa página todavía no recibió de la otra.
    private func prepara(local: Bool) {
        let t = pase.para(local: local); llevadas = Array(t.keys)
        let x: [String: Any] = ["so": "ios", "local": local, "red": red, "abrir": versiculo ?? "", "trae": t]
        let j = (try? JSONSerialization.data(withJSONObject: x)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let u = web.configuration.userContentController; u.removeAllUserScripts()
        u.addUserScript(WKUserScript(source: "if(location.protocol==='\(local ? Sitio.esquema : "https"):'&&/^(www\\.habitat-cfm\\.org|app)$/.test(location.hostname)){window.__EVEROOM=\(j);\(capa)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // MARK: navegación
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url, let e = u.scheme?.lowercased() else { return decisionHandler(.cancel) }
        guard a.targetFrame?.isMainFrame ?? true else { return decisionHandler(.allow) }
        if Sitio.esLocal(u) {
            if u.path == "/biblioteca.html" { if !mismaPagina(u) { prepara(local: true) }; return decisionHandler(.allow) }
            decisionHandler(.cancel); if red, let n = URL(string: Sitio.web + u.path + (u.query.map { "?" + $0 } ?? "")) { ir(n) }; return
        }
        if Sitio.vaAdentro(u) { if Sitio.esMia(u), !mismaPagina(u) { prepara(local: false) }; return decisionHandler(.allow) }
        decisionHandler(.cancel); if e == "https" || e == "http" || e == "mailto" || e == "tel" { ir(u) }
    }
    private func mismaPagina(_ u: URL) -> Bool { u.fragment != nil && u.absoluteString.components(separatedBy: "#")[0] == web.url?.absoluteString.components(separatedBy: "#")[0] }
    private func ir(_ u: URL) {
        if Sitio.esPortada(u) { carga(local: false) } // al cerrar sesión, Wix vuelve a la portada de Habitat
        else if Sitio.vaAdentro(u) { web.load(URLRequest(url: u)) } else { UIApplication.shared.open(u) }
    }
    func webView(_ w: WKWebView, didCommit n: WKNavigation!) {
        guard let u = w.url, Sitio.esLocal(u) || Sitio.esMia(u) else { return }
        pase.entregado(local: Sitio.esLocal(u), llevadas); llevadas = []
        if u.path == "/biblioteca.html" { versiculo = nil }
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { alListo() }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let x = e as NSError; if x.domain != NSURLErrorDomain || x.code == NSURLErrorCancelled { return }
        red = false; carga(local: true) // no hay señal, o hay pero la página no abre: se usa la guardada
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? { if let u = a.request.url { ir(u) }; return nil }

    // MARK: puente
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping (Any?, String?) -> Void) {
        let o = m.frameInfo.securityOrigin, local = o.protocol == Sitio.esquema
        guard m.frameInfo.isMainFrame, local || (o.protocol == "https" && o.host == "www.habitat-cfm.org"), let b = m.body as? [String: Any], let a = b["accion"] as? String else { return r(nil, "no") }
        let d = b["datos"] as? [String: Any] ?? [:]
        switch a {
        case "guardar": if let k = d["k"] as? String { pase.anota(k, d["v"] as? String ?? NSNull(), desdeLocal: local) }; r(true, nil)
        case "estado": Task { @MainActor in r(await estado(), nil) }
        case "avisos": Task { @MainActor in await Avisos.elegir(d["on"] as? Bool ?? false, d["hora"] as? String ?? ""); r(await estado(), nil) }
        case "ajustes": if let u = URL(string: UIApplication.openNotificationSettingsURLString) { UIApplication.shared.open(u) }; r(true, nil)
        case "cambiar":
            let h = d["hash"] as? String ?? ""; r(true, nil)
            carga(local: d["local"] as? Bool ?? false, h.range(of: #"^#[a-z]{1,20}$"#, options: .regularExpression) != nil ? h : "")
        case "progreso": Datos.guardar(d); r(true, nil)
        case "vibrar": UIImpactFeedbackGenerator(style: (d["ms"] as? Double ?? 10) > 30 ? .medium : .light).impactOccurred(); r(true, nil)
        default: r(nil, "desconocida")
        }
    }
    @MainActor private func estado() async -> [String: Any] {
        let w = await withCheckedContinuation { c in WidgetCenter.shared.getCurrentConfigurations { c.resume(returning: (try? $0.get())?.isEmpty == false) } }
        return ["avisos": ["on": Avisos.prendido, "hora": Avisos.hora] as [String: Any], "permiso": await Avisos.permiso(), "widget": ["puesto": w, "puede": false]]
    }

    // MARK: diálogos de la página
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping () -> Void) { pregunta(m, false) { _ in h() } }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping (Bool) -> Void) { pregunta(m, true, h) }
    private func pregunta(_ m: String, _ dos: Bool, _ h: @escaping (Bool) -> Void) {
        guard var top = web.window?.rootViewController else { return h(false) }
        while let p = top.presentedViewController { top = p }
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        if dos { a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in h(false) }) }
        a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in h(true) }); top.present(a, animated: true)
    }
}
