package com.employee.push

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.employee.MainActivity
import com.employee.R
import com.employee.specs.NativePushNotificationSpec
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil

/**
 * Shows a push message as a system notification while the app is open
 * (Firebase does it by itself only when the app is in the background or closed).
 * JS spec: src/core/security/specs/NativePushNotification.ts
 */
class PushNotificationModule(reactContext: ReactApplicationContext) :
  NativePushNotificationSpec(reactContext) {

  override fun getName() = NAME

  override fun show(messageId: String, title: String, body: String) {
    val context = reactApplicationContext
    val id = messageId.hashCode()

    // React Native Firebase reads "google.message_id" from the intent and reports the tap to JS
    val open =
      Intent(PushMessagingService.OPEN_ACTION, null, context, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        .putExtra("google.message_id", messageId)
    val tap =
      PendingIntent.getActivity(
        context,
        id,
        open,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )

    val notification =
      NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(R.drawable.ic_notification)
        .setColor(context.getColor(R.color.notification))
        .setContentTitle(title.ifEmpty { context.getString(R.string.app_name) })
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(tap)
        .build()

    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    manager.notify(id, notification)
  }

  override fun uncover() {
    UiThreadUtil.runOnUiThread { PushCover.hide() }
  }

  companion object {
    const val NAME = "PushNotification"
    /** Created in MainApplication.kt, also set in firebase.json */
    const val CHANNEL_ID = "default"
  }
}
