package org.habitatcfm.everoom

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import java.util.Calendar

/** El aviso diario con el versículo. Lo programa el propio celular: llega aunque no haya internet. */
object Aviso {
  const val CANAL = "versiculo"
  private fun guardado(c: Context) = c.getSharedPreferences("avisos", Context.MODE_PRIVATE)
  fun prendido(c: Context) = guardado(c).getBoolean("on", false)
  fun hora(c: Context): String = guardado(c).getString("hora", null) ?: "08:00"
  fun tienePermiso(c: Context) = c.getSystemService(NotificationManager::class.java).areNotificationsEnabled() &&
    (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

  fun elegir(c: Context, on: Boolean, hora: String) {
    guardado(c).edit().putBoolean("on", on).putString("hora", if (Regex("([01]\\d|2[0-3]):[0-5]\\d").matches(hora)) hora else "08:00").apply()
    programar(c)
  }

  private fun alarma(c: Context, que: String) = PendingIntent.getBroadcast(c, que.hashCode(), Intent(c, Despertador::class.java).setAction(que), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

  /** Deja puestas la alarma del aviso y la del cambio de día en los widgets. */
  fun programar(c: Context) {
    val am = c.getSystemService(AlarmManager::class.java)
    if (!prendido(c)) am.cancel(alarma(c, "aviso")) else {
      val (h, m) = hora(c).split(":").map { it.toInt() }
      val t = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
      if (t.timeInMillis <= System.currentTimeMillis()) t.add(Calendar.DAY_OF_YEAR, 1)
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.timeInMillis, alarma(c, "aviso"))
    }
    if (!Widgets.hay(c)) am.cancel(alarma(c, "widget")) else am.set(AlarmManager.RTC, minOf(Versiculo.proximo(c) + 1000, org.habitatcfm.widgets.Dias.medianoche()), alarma(c, "widget"))
  }

  fun mostrar(c: Context) {
    if (!tienePermiso(c)) return
    val v = Versiculo.de(c)
    val n: Notification = NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_aviso).setColor(0xFFB8904F.toInt())
      .setContentTitle(v.cita).setContentText(v.texto).setStyle(NotificationCompat.BigTextStyle().bigText(v.texto)).setAutoCancel(true).setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setContentIntent(PendingIntent.getActivity(c, 1, Versiculo.abrir(c, v.q), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)).build()
    c.getSystemService(NotificationManager::class.java).notify(1, n)
  }
}

class Despertador : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    when (i.action) { "aviso" -> if (Aviso.prendido(c)) Aviso.mostrar(c); "widget" -> Widgets.refrescar(c) }
    Aviso.programar(c)
  }
}

/** Al prender el celular, cambiar la hora o actualizar la app, las alarmas se ponen de nuevo. */
class Arranque : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) { Widgets.refrescar(c); Aviso.programar(c) }
}
