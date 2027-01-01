package org.habitatcfm.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.widget.RemoteViews

/** Tamaño del widget en la pantalla, en dp. */
data class Tam(val w: Int, val h: Int)

/** Lo común de los widgets: se dibujan según su tamaño y responden a los toques sin abrir la app. */
abstract class Tocable : AppWidgetProvider() {
  abstract fun vista(c: Context, t: Tam): RemoteViews
  open fun toca(c: Context, que: String, dato: String) {}
  open fun programar(c: Context) {}
  open val base = Tam(340, 190)

  override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { ids.forEach { pinta(c, m, it) }; programar(c) }
  override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, o: Bundle) = pinta(c, m, id)
  override fun onReceive(c: Context, i: Intent) {
    if (i.action != TOCA) return super.onReceive(c, i)
    val p = i.data?.pathSegments ?: return
    toca(c, p[0], p.getOrElse(1) { "" }); refrescar(c); programar(c)
  }

  private fun pinta(c: Context, m: AppWidgetManager, id: Int) {
    val o = m.getAppWidgetOptions(id); val v = c.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
    val w = o.getInt(if (v) AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH else AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH)
    val h = o.getInt(if (v) AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
    m.updateAppWidget(id, vista(c, if (w > 60 && h > 60) Tam(w, h) else base))
  }

  fun puestos(c: Context): IntArray = AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c, javaClass))
  fun refrescar(c: Context) { val m = AppWidgetManager.getInstance(c); puestos(c).forEach { pinta(c, m, it) } }
  fun pedir(c: Context) { if (puede(c)) AppWidgetManager.getInstance(c).requestPinAppWidget(ComponentName(c, javaClass), null, null) }

  /** Un toque que resuelve el propio widget. */
  fun boton(c: Context, que: String, dato: String = ""): PendingIntent = PendingIntent.getBroadcast(c, 0,
    Intent(c, javaClass).setAction(TOCA).setData(Uri.Builder().scheme("widget").authority(javaClass.simpleName).appendPath(que).appendPath(dato).build()), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

  companion object {
    const val TOCA = "org.habitatcfm.widgets.TOCA"
    fun puede(c: Context) = Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported
  }
}

/** Un texto con su letra. Las letras propias no se pueden usar sueltas en un widget, así que se dibujan; quien usa lector de pantalla escucha el mismo texto. */
class Parte(val t: String, val letra: String, val sp: Float, val color: Int, val aire: Float = 0f, val junto: Float = 1f)

object Dibujo {
  const val TITULO = "EverCormorant-SemiBold"; const val TEXTO = "EverCormorant-Medium"; const val CURSIVA = "EverCormorant-Italic"; const val CHICA = "EverRaleway-Medium"; const val FIRME = "EverRaleway-SemiBold"; const val ORIGINAL = "serif"
  private val tipos = HashMap<String, Typeface>()
  @Synchronized private fun tipo(c: Context, n: String) = tipos.getOrPut(n) { if (n == ORIGINAL) Typeface.SERIF else Typeface.createFromAsset(c.assets, "letras/$n.ttf") }

  /** Acomoda las partes una debajo de otra en una caja de ancho × alto (dp) y las achica juntas hasta que entren. */
  fun texto(c: Context, v: RemoteViews, id: Int, ancho: Int, alto: Int, partes: List<Parte>, medio: Boolean = false, abajo: Boolean = false, alCentro: Boolean = true) {
    val d = c.resources.displayMetrics.density; val esc = d * c.resources.configuration.fontScale.coerceIn(0.9f, 1.25f)
    val w = (ancho.coerceAtLeast(40) * d).toInt(); val h = (alto.coerceAtLeast(16) * d).toInt()
    var k = 1f; var L: List<StaticLayout>; var aire: List<Float>
    while (true) {
      L = partes.map { p ->
        val t = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { typeface = tipo(c, p.letra); textSize = p.sp * esc * k; color = p.color }
        StaticLayout.Builder.obtain(p.t, 0, p.t.length, t, w).setAlignment(if (medio) Layout.Alignment.ALIGN_CENTER else Layout.Alignment.ALIGN_NORMAL).setLineSpacing(0f, p.junto).setIncludePad(false).build()
      }
      aire = partes.map { it.aire * d * k }
      if (L.sumOf { it.height } + aire.sum() <= h || k < 0.42f) break
      k -= 0.04f
    }
    val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); b.density = c.resources.displayMetrics.densityDpi
    val lienzo = Canvas(b); val libre = h - L.sumOf { it.height } - aire.sum()
    lienzo.translate(0f, if (abajo) libre.coerceAtLeast(0f) else if (alCentro) (libre / 2).coerceAtLeast(0f) else 0f)
    L.forEachIndexed { i, l -> l.draw(lienzo); lienzo.translate(0f, l.height + aire[i]) }
    v.setImageViewBitmap(id, b); v.setContentDescription(id, partes.joinToString(". ") { it.t })
  }

  /** Los siete días: 0 sin hacer, 1 hecho, 2 cubierto por la reserva. */
  fun semana(c: Context, v: RemoteViews, id: Int, dias: List<Int>, hoy: Int, alto: Int, letras: Boolean, dice: String) {
    val d = c.resources.displayMetrics.density; val r = if (letras) 7.5f * d else 4.5f * d; val paso = if (letras) 22f * d else 14f * d; val h = alto * d
    val b = Bitmap.createBitmap((paso * 7).toInt(), h.toInt(), Bitmap.Config.ARGB_8888); b.density = c.resources.displayMetrics.densityDpi; val l = Canvas(b)
    val p = Paint(Paint.ANTI_ALIAS_FLAG); val t = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { typeface = tipo(c, FIRME); textSize = 10.5f * d; textAlign = Paint.Align.CENTER }
    for (i in 0..6) {
      val x = paso * i + paso / 2; val y = if (letras) r + 1.5f * d else h / 2
      p.style = Paint.Style.FILL; p.color = when (dias[i]) { 1 -> 0xFFE2C283.toInt(); 2 -> 0x77E2C283; else -> 0x33F6F0E4 }; l.drawCircle(x, y, r, p)
      if (i == hoy) { p.style = Paint.Style.STROKE; p.strokeWidth = 1.5f * d; p.color = 0xFFF6F0E4.toInt(); l.drawCircle(x, y, r + (if (letras) 0f else 1.5f * d), p) }
      if (letras) { t.color = if (i == hoy) 0xFFF6F0E4.toInt() else 0xB3F6F0E4.toInt(); l.drawText("LMMJVSD"[i].toString(), x, h - 2f * d, t) }
    }
    v.setImageViewBitmap(id, b); v.setContentDescription(id, dice)
  }

  /** Antes de Android 12 el sistema no recorta las puntas: la foto ya va recortada. */
  fun foto(c: Context, v: RemoteViews, id: Int, res: Int, t: Tam) {
    if (Build.VERSION.SDK_INT >= 31) { v.setImageViewResource(id, res); return }
    val k = c.resources.displayMetrics.density.coerceAtMost(2f); val w = (t.w * k).toInt(); val h = (t.h * k).toInt()
    val o = BitmapFactory.decodeResource(c.resources, res, BitmapFactory.Options().apply { inScaled = false }); val e = maxOf(w / o.width.toFloat(), h / o.height.toFloat())
    val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    p.shader = android.graphics.BitmapShader(o, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP).apply { setLocalMatrix(android.graphics.Matrix().apply { setScale(e, e); postTranslate((w - o.width * e) / 2, (h - o.height * e) / 2) }) }
    Canvas(b).drawRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), 24 * k, 24 * k, p); v.setImageViewBitmap(id, b)
  }
}

/** Los días como números, para contar sin depender del huso horario. El lunes es 0. */
object Dias {
  private const val DIA = 86_400_000L
  fun hoy(ahora: Long = System.currentTimeMillis()): Long = Math.floorDiv(ahora + java.util.TimeZone.getDefault().getOffset(ahora), DIA)
  fun semana(d: Long): Int = Math.floorMod(d + 3, 7L).toInt()
  private fun formato() = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.ROOT).apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }
  fun texto(d: Long): String = formato().format(java.util.Date(d * DIA))
  fun numero(t: String): Long? = try { formato().parse(t)?.let { Math.floorDiv(it.time, DIA) } } catch (_: Exception) { null }
  fun medianoche(ahora: Long = System.currentTimeMillis()): Long = java.util.Calendar.getInstance().apply { timeInMillis = ahora; add(java.util.Calendar.DAY_OF_YEAR, 1); set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0); set(java.util.Calendar.SECOND, 5) }.timeInMillis
}
