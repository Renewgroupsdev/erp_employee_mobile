package com.employee

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.employee.calls.CallRecordingsPackage
import com.employee.push.PushNotificationModule
import com.employee.push.PushNotificationPackage
import com.employee.security.DeviceSecurityPackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // App's own native modules
          add(DeviceSecurityPackage()) // VPN check for attendance
          add(PushNotificationPackage()) // System notification while the app is open
          add(CallRecordingsPackage()) // Files of the phone's call recorder
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    createNotificationChannel()
  }

  /** Channel of push notifications (id also in firebase.json). High importance = pops up on screen. */
  private fun createNotificationChannel() {
    getSystemService(NotificationManager::class.java)
      .createNotificationChannel(
        NotificationChannel(PushNotificationModule.CHANNEL_ID, "Notifications", NotificationManager.IMPORTANCE_HIGH)
      )
  }
}
