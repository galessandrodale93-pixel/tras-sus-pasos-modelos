package org.habitatcfm.everoom

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/** Everoom: la página en vivo cuando hay internet y la misma página guardada en la app cuando no. Es siempre la misma dirección, así las notas y los colores son los mismos. */
class Principal : ComponentActivity() {
  private lateinit var raiz: FrameLayout
  private var web: WebView? = null
  @Volatile private var hayRed = true
  private var fallo = false // la red figura conectada pero la página no abrió
  private var lista = false
  private var prueba = false // versión de prueba: la página sale de lo guardado aunque haya internet, sin visitar la web
  private var alPermiso: (() -> Unit)? = null
  private val capa by lazy { assets.open("web/app.js").bufferedReader().use { it.readText() } }
  private val pedir = registerForActivityResult(ActivityResultContracts.RequestPermission()) { alPermiso?.invoke(); alPermiso = null }

  private val redes = object : ConnectivityManager.NetworkCallback() {
    override fun onCapabilitiesChanged(n: Network, k: NetworkCapabilities) = red(k.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && k.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED))
    override fun onLost(n: Network) = red(false)
  }
  // al pasar de wifi a datos hay un instante sin red: recién se da por perdida después de 2 segundos
  private val sinRed = Runnable { if (hayRed) { hayRed = false; avisaRed() } }
  private fun red(si: Boolean) { runOnUiThread { raiz.removeCallbacks(sinRed); if (!si) raiz.postDelayed(sinRed, 2000) else if (!hayRed || fallo) { hayRed = true; fallo = false; avisaRed() } } }
  private fun avisaRed() { web?.setNetworkAvailable(hayRed); web?.evaluateJavascript("window.EveroomApp&&EveroomApp.red($hayRed)", null) }

  override fun onCreate(b: Bundle?) {
    installSplashScreen().setKeepOnScreenCondition { !lista }
    super.onCreate(b)
    enableEdgeToEdge(SystemBarStyle.dark(getColor(R.color.fondo)), SystemBarStyle.dark(getColor(R.color.fondo)))
    raiz = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.fondo)) }
    setContentView(raiz)
    ViewCompat.setOnApplyWindowInsetsListener(raiz) { v, i ->
      val a = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
      v.setPadding(a.left, a.top, a.right, a.bottom); WindowInsetsCompat.CONSUMED
    }
    val cm = getSystemService(ConnectivityManager::class.java)
    hayRed = cm.getNetworkCapabilities(cm.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
    cm.registerDefaultNetworkCallback(redes)
    raiz.postDelayed({ lista = true }, 6000) // nunca más de 6 segundos con la pantalla de entrada
    prueba = BuildConfig.DEBUG && intent.getBooleanExtra("prueba", false)
    armar(versiculo(intent))
    Aviso.programar(this)
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() { val w = web; if (w != null && w.canGoBack()) w.goBack() else moveTaskToBack(true) }
    })
  }

  private fun versiculo(i: Intent?) = i?.getStringExtra("q")?.takeIf { Regex("\\d{1,2}\\.\\d{1,3}\\.\\d{1,3}|l(\\d{1,2}\\.\\d)?|c\\d{1,2}\\.\\d{1,3}|e\\d{0,2}").matches(it) }.also { i?.removeExtra("q") }

  override fun onNewIntent(i: Intent) {
    super.onNewIntent(i); val q = versiculo(i) ?: return; val w = web ?: return
    if (w.url?.let { Uri.parse(it).path == "/biblioteca.html" } == true) w.evaluateJavascript("EveroomApp.abrir('$q')", null) else { raiz.removeAllViews(); w.destroy(); armar(q) }
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun armar(q: String?) {
    val w = WebView(this); web = w
    raiz.addView(w, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    w.setBackgroundColor(getColor(R.color.fondo))
    w.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; allowFileAccess = false; allowContentAccess = false; textZoom = 100; userAgentString = "$userAgentString HabitatApp/1 EveroomApp/1" }
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    w.setNetworkAvailable(hayRed)
    val mias = setOf(Sitio.WEB)
    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
      WebViewCompat.addWebMessageListener(w, "everoomNativo", mias) { _, m, _, principal, r -> if (principal) recibir(m.data, r) }
    // el versículo del widget o del aviso se abre una sola vez, en la primera página
    val antes = "window.__EVEROOM={so:'android',red:$hayRed,abrir:sessionStorage.getItem('ea-q')?'':'${q.orEmpty()}'};sessionStorage.setItem('ea-q','1');"
    if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) WebViewCompat.addDocumentStartJavaScript(w, antes + capa, mias)
    w.webViewClient = Cliente()
    w.loadUrl(Sitio.INICIO)
  }

  private inner class Cliente : WebViewClient() {
    override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? = Sitio.contestar(this@Principal, r, hayRed, prueba)

    override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
      val u = r.url
      if (!r.isForMainFrame || Sitio.vaAdentro(u)) return false
      if (Sitio.esPortada(u)) { v.loadUrl(Sitio.INICIO); return true } // al cerrar sesión, Wix vuelve a la portada de Habitat
      if (u.scheme in setOf("https", "http", "mailto", "tel")) try { startActivity(Intent(if (u.scheme == "mailto") Intent.ACTION_SENDTO else Intent.ACTION_VIEW, u)) } catch (_: ActivityNotFoundException) {}
      return true
    }

    override fun onPageStarted(v: WebView, u: String, f: Bitmap?) {
      // celulares con un WebView viejo, sin la función para entrar antes que la página
      if (Sitio.esMia(Uri.parse(u)) && !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) v.evaluateJavascript("window.__EVEROOM={so:'android',red:$hayRed};$capa", null)
    }

    override fun onPageFinished(v: WebView, u: String) { lista = true; avisaRed() }

    override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
      if (!r.isForMainFrame || fallo) return
      // hay señal pero la página no abre: se usa la guardada
      fallo = true; hayRed = false; v.loadUrl(Sitio.INICIO)
    }

    override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { raiz.removeAllViews(); v.destroy(); web = null; armar(null); return true }
  }

  private fun recibir(t: String?, r: JavaScriptReplyProxy) {
    val m = try { JSONObject(t ?: return) } catch (_: Exception) { return }
    val d = m.optJSONObject("datos") ?: JSONObject()
    fun contesta(x: Any) = r.postMessage(JSONObject().put("id", m.optInt("id")).put("valor", x).toString())
    when (m.optString("accion")) {
      "estado" -> contesta(estado())
      "avisos" -> {
        val on = d.optBoolean("on"); val sigue = { Aviso.elegir(this, on, d.optString("hora")); contesta(estado()) }
        if (on && Build.VERSION.SDK_INT >= 33 && !Aviso.tienePermiso(this)) { alPermiso = sigue; pedir.launch(Manifest.permission.POST_NOTIFICATIONS) } else sigue()
      }
      "ajustes" -> { startActivity(if (Build.VERSION.SDK_INT >= 26) Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName) else Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))); contesta(true) }
      "widget" -> { Widgets.de(d.optString("cual")).pedir(this); contesta(estado()) }
      "progreso" -> { WidgetLampara.guardar(this, d); contesta(true) }
      "compartir" -> {
        val txt = listOf(d.optString("texto"), d.optString("url")).filter { it.isNotEmpty() }.joinToString("\n")
        if (txt.isNotEmpty()) startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, txt).putExtra(Intent.EXTRA_SUBJECT, d.optString("titulo")), null))
        contesta(true)
      }
      else -> r.postMessage(JSONObject().put("id", m.optInt("id")).put("error", "desconocida").toString())
    }
  }

  private fun estado() = JSONObject()
    .put("avisos", JSONObject().put("on", Aviso.prendido(this)).put("hora", Aviso.hora(this)))
    .put("permiso", if (Aviso.tienePermiso(this)) "si" else "no")
    .put("widget", JSONObject().put("puesto", Widgets.hay(this)).put("puede", org.habitatcfm.widgets.Tocable.puede(this)))
    .put("version", BuildConfig.VERSION_NAME)

  override fun onDestroy() { getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(redes); web?.destroy(); web = null; super.onDestroy() }
}
