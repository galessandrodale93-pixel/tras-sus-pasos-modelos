package org.habitatcfm.everoom

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import org.habitatcfm.widgets.Dias
import org.habitatcfm.widgets.Dibujo
import org.habitatcfm.widgets.Parte
import org.habitatcfm.widgets.Tam
import org.habitatcfm.widgets.Tocable
import org.json.JSONArray
import org.json.JSONObject

private const val CREMA = 0xFFF6F0E4.toInt()
private const val ORO = 0xFFE2C283.toInt()
private const val SUAVE = 0xE6DCE8E0.toInt()
private const val TINTA = 0xFF1B2F27.toInt()
private const val COBRE = 0xFF8A6528.toInt()

/** Los cinco widgets de Everoom. Todos funcionan sin internet. */
object Widgets {
  val todos: List<Tocable> = listOf(WidgetVersiculo(), WidgetPregunta(), WidgetPalabra(), WidgetLampara(), WidgetEsdras())
  fun hay(c: Context) = todos.any { it.puestos(c).isNotEmpty() }
  fun refrescar(c: Context) = todos.forEach { it.refrescar(c) }
  fun de(n: String): Tocable = todos.firstOrNull { it.javaClass.simpleName.equals("Widget$n", true) } ?: todos[0]

  private var datos: JSONObject? = null
  @Synchronized fun datos(c: Context): JSONObject = datos ?: JSONObject(c.assets.open("web/widgets.json").bufferedReader().use { it.readText() }).also { datos = it }
  fun guardado(c: Context) = c.getSharedPreferences("widgets", Context.MODE_PRIVATE)
  /** Cuánto se adelantó la persona hoy con «otra»: al día siguiente vuelve a cero. */
  fun corrido(c: Context, k: String) = guardado(c).let { if (it.getLong("$k.dia", 0) == Dias.hoy()) it.getInt("$k.mas", 0) else 0 }
  fun correr(c: Context, k: String, n: Int) = guardado(c).edit().putLong("$k.dia", Dias.hoy()).putInt("$k.mas", corrido(c, k) + n).apply()
  fun <T> gira(n: Long, a: JSONArray, f: (Int) -> T): T = f(Math.floorMod(n, a.length().toLong()).toInt())
  fun abrir(c: Context, q: String): PendingIntent = PendingIntent.getActivity(c, q.hashCode(), Versiculo.abrir(c, q), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}

abstract class DeEveroom(private val layout: Int) : Tocable() {
  protected fun vistas(c: Context) = RemoteViews(c.packageName, layout)
  override fun programar(c: Context) = Aviso.programar(c)
}

/** Versículo del día: con las flechas se recorren otros, y «Estudiar» lo abre en Everoom. */
class WidgetVersiculo : DeEveroom(R.layout.widget_versiculo) {
  override fun toca(c: Context, que: String, dato: String) { if (que == "mas") Widgets.correr(c, "versiculo", dato.toIntOrNull() ?: 0) }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val n = Widgets.corrido(c, "versiculo"); val v = Versiculo.de(c, mas = n); val angosto = t.w < 220; val bajo = t.h < 150 || angosto
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_versiculo, t)
    setTextViewText(R.id.rotulo, if (n == 0) "VERSÍCULO DEL DÍA" else "OTRO VERSÍCULO"); setTextViewText(R.id.cita, v.cita)
    setViewVisibility(R.id.arriba, if (bajo) View.GONE else View.VISIBLE); setViewVisibility(R.id.estudiar, if (angosto) View.GONE else View.VISIBLE)
    Dibujo.texto(c, this, R.id.texto, t.w - 32, t.h - 32 - (if (bajo) 0 else 44) - 46, listOf(Parte(v.texto, Dibujo.TEXTO, 27f, CREMA, junto = .95f)))
    setOnClickPendingIntent(R.id.antes, boton(c, "mas", "-1")); setOnClickPendingIntent(R.id.sigue, boton(c, "mas", "1"))
    Widgets.abrir(c, v.q).let { setOnClickPendingIntent(R.id.estudiar, it); setOnClickPendingIntent(R.id.caja, it) }
  }
}

/** Una pregunta por día: se contesta ahí mismo y muestra la explicación. */
class WidgetPregunta : DeEveroom(R.layout.widget_pregunta) {
  override val base = Tam(340, 250)
  private fun clave(c: Context) = "${Dias.hoy()}.${Widgets.corrido(c, "pregunta")}"
  override fun toca(c: Context, que: String, dato: String) {
    val p = Widgets.guardado(c)
    if (que == "otra") { Widgets.correr(c, "pregunta", 1); return }
    if (que != "elige" || p.getString("pregunta.clave", "") == clave(c)) return
    val dias = p.getString("pregunta.dias", "").orEmpty().split(',').filter { it.isNotEmpty() }.takeLast(20) + Dias.hoy().toString()
    p.edit().putString("pregunta.clave", clave(c)).putInt("pregunta.elegi", dato.toIntOrNull() ?: 0).putString("pregunta.dias", dias.distinct().joinToString(",")).apply()
  }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val a = Widgets.datos(c).getJSONArray("preguntas"); val x = Widgets.gira(Versiculo.dia(c) + Widgets.corrido(c, "pregunta"), a) { a.getJSONObject(it) }; val o = x.getJSONArray("o"); val b = x.getInt("b")
    val g = Widgets.guardado(c); val hecha = g.getString("pregunta.clave", "") == clave(c); val elegi = g.getInt("pregunta.elegi", -1)
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_pregunta, t)
    val hoy = Dias.hoy(); val s = Dias.semana(hoy); val dias = g.getString("pregunta.dias", "").orEmpty().split(',').mapNotNull { it.toLongOrNull() }.toSet(); val L = (0..6).map { if (hoy - s + it in dias) 1 else 0 }
    Dibujo.semana(c, this, R.id.semana, L, s, 18, false, "Esta semana contestaste ${L.sum()} de 7 días")
    setTextViewText(R.id.rotulo, if (hecha) (if (elegi == b) "¡MUY BIEN!" else "CASI") else "PREGUNTA DEL DÍA")
    setViewVisibility(R.id.opciones, if (hecha) View.GONE else View.VISIBLE); setViewVisibility(R.id.despues, if (hecha) View.VISIBLE else View.GONE)
    if (hecha) {
      Dibujo.texto(c, this, R.id.texto, t.w - 32, t.h - 32 - 18 - 16 - 40, listOf(Parte(o.getString(b), Dibujo.TITULO, 30f, ORO, 6f, .9f), Parte(x.getString("e"), Dibujo.CHICA, 15f, CREMA, junto = 1.12f)))
      setTextViewText(R.id.leer, "Leer ${x.getString("r")}"); setOnClickPendingIntent(R.id.leer, Widgets.abrir(c, x.getString("v"))); setOnClickPendingIntent(R.id.otra, boton(c, "otra")); setOnClickPendingIntent(R.id.caja, null)
    } else {
      Dibujo.texto(c, this, R.id.texto, t.w - 32, t.h - 32 - 18 - 16 - 100, listOf(Parte(x.getString("q"), Dibujo.TEXTO, 25f, CREMA, junto = .95f)))
      intArrayOf(R.id.op0, R.id.op1, R.id.op2, R.id.op3).forEachIndexed { i, id -> setTextViewText(id, o.getString(i)); setOnClickPendingIntent(id, boton(c, "elige", "$i")) }
    }
  }
}

/** Una palabra del hebreo o del griego: se da vuelta y muestra qué significa. */
class WidgetPalabra : DeEveroom(R.layout.widget_palabra) {
  private fun clave(c: Context) = "${Dias.hoy()}.${Widgets.corrido(c, "palabra")}"
  override fun toca(c: Context, que: String, dato: String) { if (que == "otra") Widgets.correr(c, "palabra", 1) else Widgets.guardado(c).edit().putString("palabra.vista", if (que == "ver") clave(c) else "").apply() }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val a = Widgets.datos(c).getJSONArray("palabras"); val x = Widgets.gira(Versiculo.dia(c) + Widgets.corrido(c, "palabra"), a) { a.getJSONObject(it) }; val dorso = Widgets.guardado(c).getString("palabra.vista", "") == clave(c)
    val alto = t.h - 32 - 16 - 4 - 40
    setTextViewText(R.id.rotulo, if (t.w < 220) "PALABRA" else if (x.getBoolean("g")) "PALABRA DEL DÍA · GRIEGO" else "PALABRA DEL DÍA · HEBREO")
    setTextViewText(R.id.veces, ""); setViewVisibility(R.id.frente, if (dorso) View.GONE else View.VISIBLE); setViewVisibility(R.id.dorso, if (dorso) View.VISIBLE else View.GONE)
    if (dorso) {
      Dibujo.texto(c, this, R.id.texto, t.w - 32, alto, listOf(Parte(x.getString("s"), Dibujo.TITULO, 34f, TINTA, 2f, .9f), Parte("${x.getString("t")}  ·  ${x.getString("h")}", Dibujo.CURSIVA, 19f, COBRE, 5f), Parte(x.getString("n"), Dibujo.CHICA, 14.5f, TINTA, junto = 1.1f)), medio = true)
      setTextViewText(R.id.leer, x.getString("r")); setOnClickPendingIntent(R.id.leer, Widgets.abrir(c, x.getString("q"))); setOnClickPendingIntent(R.id.otra, boton(c, "otra")); setOnClickPendingIntent(R.id.caja, boton(c, "volver"))
    } else {
      Dibujo.texto(c, this, R.id.texto, t.w - 32, alto, listOf(Parte(x.getString("h"), Dibujo.ORIGINAL, 52f, TINTA), Parte(x.getString("t"), Dibujo.CURSIVA, 25f, COBRE)), medio = true)
      boton(c, "ver").let { setOnClickPendingIntent(R.id.ver, it); setOnClickPendingIntent(R.id.caja, it) }
    }
  }
}

/** Tu lámpara: los días seguidos que estudiaste, la semana y por dónde seguir. */
class WidgetLampara : DeEveroom(R.layout.widget_lampara) {
  companion object {
    fun guardar(c: Context, d: JSONObject) { val t = d.toString(); val g = Widgets.guardado(c); if (t != g.getString("progreso", "")) { g.edit().putString("progreso", t).apply(); WidgetLampara().refrescar(c) } }
    /** La misma cuenta que hace Everoom: una reserva de aceite por semana cubre un día perdido. */
    fun racha(hechos: Set<Long>, hoy: Long): Pair<Int, Set<Long>> {
      val primero = hechos.minOrNull() ?: return 0 to emptySet(); var d = if (hoy in hechos) hoy else hoy - 1; var n = 0; var falta: Long? = null; val cubiertos = HashSet<Long>(); val usadas = HashSet<Long>()
      while (d >= primero) { if (d in hechos) { n++; falta?.let { cubiertos.add(it) }; falta = null } else { val l = d - Dias.semana(d); if (l in usadas || falta != null) break; usadas.add(l); falta = d }; d-- }
      return n to cubiertos
    }
  }
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val p = Widgets.guardado(c).getString("progreso", null)?.let { JSONObject(it) } ?: JSONObject(); val hoy = Dias.hoy(); val s = Dias.semana(hoy)
    val hechos = p.optJSONArray("dias")?.let { a -> (0 until a.length()).mapNotNull { Dias.numero(a.getString(it)) }.toSet() } ?: emptySet(); val (n, cub) = racha(hechos, hoy); val prendida = hoy in hechos; val angosto = t.w < 220
    Dibujo.foto(c, this, R.id.foto, if (prendida || n > 0) R.drawable.fondo_lampara else R.drawable.fondo_lampara_apagada, t)
    setImageViewResource(R.id.lampara, if (prendida) R.drawable.lampara else R.drawable.lampara_apagada); setContentDescription(R.id.lampara, if (prendida) "Lámpara encendida" else "Lámpara apagada")
    val w = t.w - 32 - 118; setViewVisibility(R.id.lado, if (angosto) View.GONE else View.VISIBLE)
    Dibujo.texto(c, this, R.id.texto, w, t.h - 32 - 48 - 36, listOf(Parte(if (n == 0) "Encendé tu lámpara" else if (n == 1) "1 día" else "$n días", Dibujo.TITULO, if (n == 0) 27f else 36f, CREMA, 2f, .9f),
      Parte(if (prendida) "La meta de hoy está viva." else if (n > 0) "Hacé una lección y sigue encendida." else "Dos minutos por día alcanzan.", Dibujo.CHICA, 13.5f, SUAVE, junto = 1.08f)))
    val L = (0..6).map { val d = hoy - s + it; if (d in hechos) 1 else if (d in cub) 2 else 0 }
    Dibujo.semana(c, this, R.id.semana, L, s, 34, true, "Esta semana estudiaste ${L.count { it == 1 }} días")
    val lec = p.optString("leccion"); val cap = p.optString("cap")
    setTextViewText(R.id.leccion, if (angosto && n > 0) (if (n == 1) "1 día" else "$n días seguidos") else if (prendida) "Otra lección" else "Hacer una lección"); setOnClickPendingIntent(R.id.leccion, Widgets.abrir(c, if (lec.isEmpty()) "l0.0" else "l$lec"))
    setViewVisibility(R.id.seguir, if (angosto) View.GONE else View.VISIBLE); setTextViewText(R.id.seguir, p.optString("libro").let { if (it.isEmpty()) "Leer Juan 1" else "Seguir en $it" }); setOnClickPendingIntent(R.id.seguir, Widgets.abrir(c, "c" + cap.ifEmpty { "42.1" }))
    setOnClickPendingIntent(R.id.caja, Widgets.abrir(c, "l"))
  }
}

/** Tres preguntas nuevas por día: al tocar una, Everoom se abre con esa pregunta lista para Esdras. */
class WidgetEsdras : DeEveroom(R.layout.widget_esdras) {
  override fun vista(c: Context, t: Tam) = vistas(c).apply {
    val a = Widgets.datos(c).getJSONArray("esdras"); val cuantas = if (t.h < 130) 1 else if (t.h < 175) 2 else 3; val con = t.w >= 260
    Dibujo.foto(c, this, R.id.foto, R.drawable.fondo_esdras, t); setViewVisibility(R.id.esdras, if (con) View.VISIBLE else View.GONE)
    Dibujo.texto(c, this, R.id.texto, if (con) t.w * 56 / 100 else t.w - 32, t.h - 32 - 47 * cuantas, listOf(Parte("Preguntale a Esdras", Dibujo.TITULO, 27f, CREMA, junto = .88f)))
    intArrayOf(R.id.p0, R.id.p1, R.id.p2).forEachIndexed { i, id ->
      setViewVisibility(id, if (i < cuantas) View.VISIBLE else View.GONE); val n = Math.floorMod(Versiculo.dia(c) * 3 + i, a.length().toLong()).toInt(); setTextViewText(id, a.getString(n)); setOnClickPendingIntent(id, Widgets.abrir(c, "e$n"))
    }
    setOnClickPendingIntent(R.id.caja, Widgets.abrir(c, "e"))
  }
}
