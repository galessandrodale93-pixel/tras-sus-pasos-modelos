package org.habitatcfm.everoom

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.widget.RemoteViews

class WidgetVersiculo : AppWidgetProvider() {
  override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { m.updateAppWidget(ids, vista(c)); Aviso.programar(c) }

  companion object {
    private fun yo(c: Context) = ComponentName(c, WidgetVersiculo::class.java)
    fun puestos(c: Context): IntArray = AppWidgetManager.getInstance(c).getAppWidgetIds(yo(c))
    fun puede(c: Context) = Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported
    fun pedir(c: Context) { if (Build.VERSION.SDK_INT >= 26) AppWidgetManager.getInstance(c).requestPinAppWidget(yo(c), null, null) }
    fun refrescar(c: Context) { val ids = puestos(c); if (ids.isNotEmpty()) AppWidgetManager.getInstance(c).updateAppWidget(ids, vista(c)) }

    private fun vista(c: Context): RemoteViews {
      val v = Versiculo.de(c)
      return RemoteViews(c.packageName, R.layout.widget_versiculo).apply {
        setTextViewText(R.id.texto, v.texto); setTextViewText(R.id.cita, v.cita)
        setOnClickPendingIntent(R.id.caja, PendingIntent.getActivity(c, 2, Versiculo.abrir(c, v.q), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      }
    }
  }
}
