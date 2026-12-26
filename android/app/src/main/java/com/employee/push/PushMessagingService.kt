package com.employee.push

import android.content.Intent
import io.invertase.firebase.messaging.ReactNativeFirebaseMessagingService

/**
 * Gives every push notification its own open action (see the intent filter of MainActivity).
 * Without it Firebase opens the app like the launcher icon does, and Android first shows a picture of the
 * screen the user left. Replaces the service of React Native Firebase (AndroidManifest.xml).
 */
class PushMessagingService : ReactNativeFirebaseMessagingService() {

  override fun handleIntent(intent: Intent) {
    if (intent.hasExtra("google.message_id")) {
      intent.putExtra("gcm.n.click_action", OPEN_ACTION)
    }
    super.handleIntent(intent)
  }

  companion object {
    const val OPEN_ACTION = "com.employee.OPEN_NOTIFICATION"
  }
}
