package org.habitatcfm.everoom

import android.content.Context
import android.content.Intent
import org.json.JSONObject

/** El versículo del día: la misma lista y la misma cuenta que la portada de Everoom, guardadas en la app. */
data class Versiculo(val q: String, val cita: String, val texto: String) {
  companion object {
    private const val DIA = 86_400_000L
    private var datos: Pair<Long, List<Versiculo>>? = null

    @Synchronized private fun datos(c: Context) = datos ?: run {
      val j = JSONObject(c.assets.open("web/versiculos.json").bufferedReader().use { it.readText() })
      val a = j.getJSONArray("lista")
      (j.getLong("desfase") to List(a.length()) { i -> a.getJSONObject(i).let { Versiculo(it.getString("q"), it.getString("r"), it.getString("t")) } }).also { datos = it }
    }

    fun dia(c: Context, ahora: Long = System.currentTimeMillis()): Long = (ahora - datos(c).first) / DIA
    fun de(c: Context, ahora: Long = System.currentTimeMillis(), mas: Int = 0): Versiculo = datos(c).second.let { l -> l[Math.floorMod(dia(c, ahora) + mas, l.size.toLong()).toInt()] }

    /** Cuándo cambia: la medianoche de Argentina, igual que en la web. */
    fun proximo(c: Context, ahora: Long = System.currentTimeMillis()): Long = datos(c).first.let { ((ahora - it) / DIA + 1) * DIA + it }

    fun abrir(c: Context, q: String): Intent = Intent(c, Principal::class.java).putExtra("q", q).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
  }
}
