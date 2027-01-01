package org.habitatcfm.app

import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import com.google.androidbrowserhelper.trusted.LauncherActivity
import org.habitatcfm.widgets.Dias
import org.habitatcfm.widgets.Dibujo
import org.habitatcfm.widgets.Parte
import org.habitatcfm.widgets.Tam
import org.habitatcfm.widgets.Tocable
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar

private const val CREMA = 0xFFF6F0E4.toInt()
private const val ORO = 0xFFE2C283.toInt()
private const val WEB = "https://www.habitat-cfm.org"

/** Los widgets de Habitat: devocional de hoy, tiempo con Dios y accesos. */
object Widgets {
  val todos: List<Tocable> = listOf(WidgetDevocional(), WidgetTiempo(), WidgetAccesos())
  fun de(n: String): Tocable = todos.firstOrNull { it.javaClass.simpleName.equals("Widget$n", true) } ?: todos[0]
  fun refrescar(c: Context) = todos.forEach { it.refrescar(c) }
  fun guardado(c: Context) = c.getSharedPreferences("widgets", Context.MODE_PRIVATE)
  /** Con app=1 la web sabe que está en la app: se queda acá adentro, sin pasar al subdominio de cada espacio. */
  fun ir(c: Context, ruta: String): Intent = Intent(Intent.ACTION_VIEW, Uri.parse(WEB + ruta).let { if (it.getQueryParameter("app") == null) it.buildUpon().appendQueryParameter("app", "1").build() else it }).setClass(c, LauncherActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
  fun abrir(c: Context, ruta: String): PendingIntent = PendingIntent.getActivity(c, 0, ir(c, ruta), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  fun programar(c: Context) {
    val p = PendingIntent.getBroadcast(c, 0, Intent(c, Despertador::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE); val am = c.getSystemService(AlarmManager::class.java)
    if (todos.all { it.puestos(c).isEmpty() }) am.cancel(p) else am.set(AlarmManager.RTC, Dias.medianoche(), p)
  }
}

/** A la medianoche cambia el día. */
class Despertador : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { Widgets.refrescar(c); Widgets.programar(c) } }

abstract class DeHabitat(private val layout: Int) : Tocable() {
  protected fun vistas(c: Context) = RemoteViews(c.packageName, layout)
  override fun programar(c: Context) = Widgets.programar(c)
}

/** El mismo devocional que muestra la web ese día: los que escribe el equipo pasan por encima de los del recorrido. */
object Devocional {
  private var base: JSONObject? = null
  @Synchronized private fun base(c: Context) = base ?: JSONObject(c.assets.open("devocionales.json").bufferedReader().use { it.readText() }).also { base = it }
  fun hoy(c: Context): JSONObject {
    val n = Dias.hoy(); val f = Dias.texto(n); val b = base(c)
    Widgets.guardado(c).getString("equipo", null)?.let { t -> try { JSONObject(t).optJSONObject(f)?.takeIf { it.optString("t").isNotEmpty() && it.optString("v").isNotEmpty() } } catch (_: Exception) { null } }?.let { return it }
    b.getJSONObject("f").optJSONObject(f.substring(5))?.let { return it }
    val l = b.getJSONArray("c"); return l.getJSONObject(Math.floorMod(n - (Dias.numero(b.getString("inicio")) ?: n), l.length().toLong()).toInt())
  }
  /** Trae los que cargó el equipo. Sin conexión, sigue con lo guardado. */
  fun traer(c: Context): Boolean = try {
    val u = URL("$WEB/api/devocional").openConnection() as HttpURLConnection; u.connectTimeout = 6000; u.readTimeout = 6000
    val t = if (u.responseCode == 200) u.inputStream.bufferedReader().use { it.readText() } else ""; u.disconnect()
    val d = JSONObject(t).optJSONObject("dias")?.toString() ?: return false; val g = Widgets.guardado(c); val cambio = d != g.getString("equipo", null); g.edit().putString("equipo", d).apply(); cambio
  } catch (_: Exception) { false }
}

/** Devocional de hoy: tres pestañas que cambian ahí mismo. */
class WidgetDevocional : DeHabitat(R.layout.widget_devocional) {
  override val base = Tam(340, 220)
  override fun toca(c: Context, que: String, dato: String) { if (que == "ver") Widgets.guardado(c).edit().putInt("devo.ver", dato.toIntOrNull() ?: 0).putLong("devo.dia", Dias.hoy()).apply() }
  override fun onUpdate(c: Context, m: android.appwidget.AppWidgetManager, ids: IntArray) {
    super.onUpdate(c, m, ids); val p = goAsync(); Thread { try { if (Devocional.traer(c)) refrescar(c) } finally { p?.finish() } }.start()
  }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val d = Devocional.hoy(c); val g = Widgets.guardado(c); val ver = if (g.getLong("devo.dia", 0) == Dias.hoy()) g.getInt("devo.ver", 0) else 0
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_mar, t)
    val bajo = t.h < 205; intArrayOf(R.id.rotulo, R.id.leer).forEach { setViewVisibility(it, if (bajo) View.GONE else View.VISIBLE) } // en un espacio bajo gana lugar el texto; el toque igual abre el devocional
    val alto = t.h - 32 - 40 - 14 - if (bajo) 0 else 40; val alta = t.h > 300; val a = (alto * if (alta) .26f else .36f).toInt(); val n = if (alta) 29f else 20f
    Dibujo.texto(c, this, R.id.titulo, t.w - 32, a, listOf(Parte(d.getString("t"), Dibujo.TITULO, if (alta) 42f else 28f, CREMA, junto = .9f)))
    val txt = when (ver) { 1 -> listOf(Parte(d.optString("q"), Dibujo.TEXTO, n, CREMA, junto = .95f)); 2 -> listOf(Parte(d.optString("o"), Dibujo.CURSIVA, n, CREMA, junto = .95f)); else -> listOf(Parte("“${d.getString("v").trimEnd('.', ',', ';')}”", Dibujo.TEXTO, n, CREMA, 3f, .95f), Parte(d.getString("r"), Dibujo.FIRME, if (alta) 17f else 13f, ORO)) }
    Dibujo.texto(c, this, R.id.texto, t.w - 32, alto - a, txt)
    intArrayOf(R.id.t0, R.id.t1, R.id.t2).forEachIndexed { i, id -> setInt(id, "setBackgroundResource", if (i == ver) R.drawable.w_pestana_on else 0); setTextColor(id, if (i == ver) 0xFF10251D.toInt() else CREMA); setOnClickPendingIntent(id, boton(c, "ver", "$i")) }
    Widgets.abrir(c, "/intimidad.html#devocional").let { setOnClickPendingIntent(R.id.leer, it); setOnClickPendingIntent(R.id.caja, it) }
  }
}

/** Tiempo con Dios: el reloj corre en el propio widget. Al terminar, se guarda en «Mi tiempo» con un toque. */
class WidgetTiempo : DeHabitat(R.layout.widget_tiempo) {
  companion object {
    val ACT = listOf("orar", "adorar", "leer", "escribir"); private val CON = listOf("Orando", "Adorando", "Leyendo", "Escribiendo")
    fun nombre(a: String) = CON.getOrElse(ACT.indexOf(a)) { "Con Él" }
    fun lleva(g: android.content.SharedPreferences) = g.getLong("t.ac", 0) + if (g.getInt("t.es", 0) == 1) System.currentTimeMillis() - g.getLong("t.desde", 0) else 0L
  }
  override fun toca(c: Context, que: String, dato: String) {
    val g = Widgets.guardado(c); val es = g.getInt("t.es", 0); val ya = System.currentTimeMillis(); val e = g.edit()
    when (que) {
      "empezar" -> if (es == 0 && dato in ACT) e.putInt("t.es", 1).putString("t.a", dato).putLong("t.ini", ya).putLong("t.desde", ya).putLong("t.ac", 0)
      "pausa" -> if (es == 1) e.putLong("t.ac", lleva(g)).putInt("t.es", 2) else if (es == 2) e.putLong("t.desde", ya).putInt("t.es", 1)
      "fin" -> if (es == 1 || es == 2) e.putLong("t.ac", lleva(g)).putInt("t.es", if (lleva(g) < 20_000) 0 else 3)
      "borrar" -> e.putInt("t.es", 0)
    }
    e.commit()
  }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val g = Widgets.guardado(c); val es = g.getInt("t.es", 0); val a = g.getString("t.a", "orar") ?: "orar"; val corre = es == 1 || es == 2
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_alba, t); setTextViewText(R.id.hoy, "")
    setViewVisibility(R.id.elegir, if (es == 0) View.VISIBLE else View.GONE); setViewVisibility(R.id.corre, if (es == 0) View.GONE else View.VISIBLE); setViewVisibility(R.id.reloj, if (corre) View.VISIBLE else View.GONE)
    val alto = t.h - 32 - 14 - 12 - (if (es == 0) 76 else 40) - (if (corre) 64 else 0) + (if (t.h < 175) 14 else 0); val bajo = t.h < 190
    // con poco alto, mientras corre el reloj, el rótulo dice qué se está haciendo y el reloj gana el lugar
    setViewVisibility(R.id.rotulo, if (t.h < 175 && !corre) View.GONE else View.VISIBLE); setTextViewText(R.id.rotulo, if (bajo && corre) (if (es == 2) "EN PAUSA" else nombre(a).uppercase()) else "TIEMPO CON DIOS")
    setViewVisibility(R.id.texto, if (bajo && corre) View.GONE else View.VISIBLE); setTextViewTextSize(R.id.reloj, android.util.TypedValue.COMPLEX_UNIT_SP, if (bajo) 40f else 46f)
    if (es == 0) Dibujo.texto(c, this, R.id.texto, t.w - 32, alto, listOf(Parte("¿Qué vas a hacer con Él?", Dibujo.TITULO, 28f, CREMA, junto = .9f)))
    else if (corre) {
      Dibujo.texto(c, this, R.id.texto, t.w - 32, alto, listOf(Parte(if (es == 2) "En pausa" else nombre(a), Dibujo.TITULO, 28f, CREMA, junto = .9f)), abajo = true)
      setChronometer(R.id.reloj, SystemClock.elapsedRealtime() - lleva(g), null, es == 1)
      setTextViewText(R.id.b1, if (es == 2) "Seguir" else "Terminar"); setTextViewText(R.id.b2, if (es == 2) "Terminar" else "Pausar")
      setOnClickPendingIntent(R.id.b1, boton(c, if (es == 2) "pausa" else "fin")); setOnClickPendingIntent(R.id.b2, boton(c, if (es == 2) "fin" else "pausa"))
    } else {
      val m = Math.round(lleva(g) / 60000f); Dibujo.texto(c, this, R.id.texto, t.w - 32, alto, listOf(Parte(if (m < 1) "Un momento con Él" else if (m == 1) "1 minuto con Él" else if (m < 60) "$m minutos con Él" else "${m / 60} h ${m % 60} min con Él", Dibujo.TITULO, 31f, CREMA, 3f, .9f), Parte("Guardalo para que sume a tu meta de hoy.", Dibujo.CHICA, 14f, 0xE6F6F0E4.toInt())))
      setTextViewText(R.id.b1, "Guardar en Mi tiempo"); setTextViewText(R.id.b2, "Descartar"); setOnClickPendingIntent(R.id.b2, boton(c, "borrar"))
      setOnClickPendingIntent(R.id.b1, PendingIntent.getActivity(c, 1, Intent(c, GuardarTiempo::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    }
    ACT.zip(listOf(R.id.a0, R.id.a1, R.id.a2, R.id.a3)).forEach { (x, id) -> setOnClickPendingIntent(id, boton(c, "empezar", x)) }
    setOnClickPendingIntent(R.id.caja, Widgets.abrir(c, "/intimidad.html#tiempo"))
  }
}

/** Abre «Mi tiempo» con lo que se hizo desde el widget y lo deja listo para el próximo. */
class GuardarTiempo : Activity() {
  override fun onCreate(b: Bundle?) {
    super.onCreate(b); val g = Widgets.guardado(this)
    if (g.getInt("t.es", 0) == 3) {
      startActivity(Widgets.ir(this, "/intimidad.html?tiempo=${g.getString("t.a", "orar")}.${g.getLong("t.ini", 0)}.${g.getLong("t.ac", 0) / 1000}#tiempo"))
      g.edit().putInt("t.es", 0).commit(); WidgetTiempo().refrescar(this)
    }
    finish()
  }
}

/** Accesos directos, con la fecha de hoy. */
class WidgetAccesos : DeHabitat(R.layout.widget_accesos) {
  private val RUTAS = listOf(R.id.devocional to "/intimidad.html#devocional", R.id.tiempo to "/intimidad.html#tiempo", R.id.intercesion to "/intimidad.html#intercesion", R.id.diario to "/intimidad.html#diario", R.id.everoom to "/biblioteca.html", R.id.campus to "/campus.html")
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val k = Calendar.getInstance(); val dia = listOf("Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado")[k.get(Calendar.DAY_OF_WEEK) - 1]; val mes = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ")[k.get(Calendar.MONTH)]
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_mar, t)
    setViewVisibility(R.id.texto, if (t.h < 185) View.GONE else View.VISIBLE)
    Dibujo.texto(c, this, R.id.texto, t.w - 28, 34, listOf(Parte("$dia ${k.get(Calendar.DAY_OF_MONTH)} de $mes", Dibujo.TITULO, 24f, CREMA)))
    RUTAS.forEach { (id, r) -> setOnClickPendingIntent(id, Widgets.abrir(c, r)) }; setOnClickPendingIntent(R.id.caja, Widgets.abrir(c, "/index.html?app=1"))
  }
}
