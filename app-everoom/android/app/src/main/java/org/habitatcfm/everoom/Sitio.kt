package org.habitatcfm.everoom

import android.content.Context
import android.net.Uri
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.IOException

/** Qué páginas viven adentro de la app y cómo se contesta sin internet con lo que la app trae guardado. */
object Sitio {
  const val WEB = "https://www.habitat-cfm.org"
  const val INICIO = "$WEB/biblioteca.html"
  private val MIA = setOf("www.habitat-cfm.org", "habitat-cfm.org")
  private val ADENTRO = Regex("/(biblioteca|ingresar|mi-anio|privacidad|borrar-cuenta)(\\.html)?")
  // el ingreso de Wix pasa por sus propias direcciones antes de volver a Habitat
  private val INGRESO = listOf("wix.com", "wixapis.com")

  fun esMia(u: Uri) = u.scheme == "https" && u.host?.lowercase() in MIA
  fun esPortada(u: Uri) = esMia(u) && (u.path.orEmpty().let { it.isEmpty() || it == "/" || it == "/index.html" || it == "/index" })

  fun vaAdentro(u: Uri): Boolean {
    if (u.scheme != "https") return false
    val h = u.host?.lowercase() ?: return false
    if (h in MIA) return ADENTRO.matches(u.path.orEmpty()) || u.path.orEmpty().startsWith("/_")
    return INGRESO.any { h == it || h.endsWith(".$it") }
  }

  private val TIPOS = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "json" to "application/json", "webp" to "image/webp", "png" to "image/png", "jpg" to "image/jpeg", "woff2" to "font/woff2")
  private val DATOS = Regex("/biblioteca/(datos|b|g)/.+\\.json")

  /** null = que lo traiga internet. */
  fun contestar(c: Context, r: WebResourceRequest, hayRed: Boolean, prueba: Boolean): WebResourceResponse? {
    val u = r.url
    if (!esMia(u)) return null
    val p = u.path.orEmpty()
    if ((!hayRed || prueba) && p.startsWith("/api/")) return respuesta(503, "application/json", "{\"motivo\":\"red\"}".toByteArray())
    if (r.method != "GET" || p.contains("..")) return null
    // los datos que son los mismos que trae la app no se vuelven a bajar
    val mismos = DATOS.matches(p) && u.getQueryParameter("v") == BuildConfig.DATOS
    if (hayRed && !mismos && !prueba) return null
    val f = if (p == "/biblioteca") "/biblioteca.html" else p
    return try {
      WebResourceResponse(TIPOS[f.substringAfterLast('.')] ?: "application/octet-stream", if (f.endsWith("woff2") || f.endsWith("webp") || f.endsWith("jpg") || f.endsWith("png")) null else "utf-8", 200, "OK", mapOf("Cache-Control" to "no-store"), c.assets.open("web$f"))
    } catch (e: IOException) { null }
  }

  private fun respuesta(n: Int, tipo: String, b: ByteArray) = WebResourceResponse(tipo, "utf-8", n, "Sin conexion", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(b))
}
