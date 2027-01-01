package org.habitatcfm.everoom

import android.app.Activity
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import org.habitatcfm.widgets.Tam

/** Solo en la versión de prueba: muestra los widgets uno debajo del otro para sacarles la foto. --es ver "Nombre:ancho:alto,…" */
class Muestrario : Activity() {
  override fun onCreate(b: Bundle?) {
    super.onCreate(b); val d = resources.displayMetrics.density
    val l = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(0xFFE9DFC9.toInt(), 0xFF9DB8AE.toInt(), 0xFF4D6F68.toInt())) }
    var fila: LinearLayout? = null
    intent.getStringExtra("ver").orEmpty().split(",").filter { it.isNotEmpty() }.forEach { x ->
      val (n, w, h) = x.trimStart('+').split(":"); val v = Widgets.de(n).vista(this, Tam(w.toInt(), h.toInt())).apply(this, FrameLayout(this))
      val p = LinearLayout.LayoutParams((w.toInt() * d).toInt(), (h.toInt() * d).toInt()).apply { setMargins((7 * d).toInt(), (8 * d).toInt(), (7 * d).toInt(), (8 * d).toInt()) }
      if (x[0] != '+' || fila == null) { fila = LinearLayout(this); l.addView(fila, ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT) }
      fila!!.addView(v, p)
    }
    setContentView(l); window.insetsController?.hide(android.view.WindowInsets.Type.systemBars())
  }
}
