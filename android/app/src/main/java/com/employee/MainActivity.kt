package com.employee

import android.content.Intent
import android.os.Bundle
import com.employee.push.PushCover
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory

class MainActivity : ReactActivity() {

  /** Required by react-native-screens: without it the app crashes when Android restores it after killing it in the background */
  override fun onCreate(savedInstanceState: Bundle?) {
    supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
    super.onCreate(savedInstanceState)
  }

  /**
   * Keeps the newest intent: a notification tapped while the app is being restored arrives before JS is ready,
   * and Firebase getInitialNotification() then finds it here.
   */
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    if (inBackground && intent.hasExtra("google.message_id")) {
      PushCover.show(this) // the user must see the notification's screen first, not the old one
    }
    super.onNewIntent(intent)
  }

  private var inBackground = false

  override fun onStop() {
    super.onStop()
    inBackground = true
  }

  override fun onResume() {
    super.onResume()
    inBackground = false
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "Employee"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
