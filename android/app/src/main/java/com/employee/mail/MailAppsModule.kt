package com.employee.mail

import android.content.Intent
import com.employee.specs.NativeMailAppsSpec
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import org.json.JSONArray
import org.json.JSONObject

/**
 * Lists the phone's email apps and opens one (inbox, not a compose screen).
 * JS spec: src/core/security/specs/NativeMailApps.ts
 *
 * Uses the standard "email app" intent (ACTION_MAIN + CATEGORY_APP_EMAIL).
 * The manifest <queries> entry lets Android 11+ see the installed email apps.
 * Android has no public API to pick a Gmail account from outside Gmail,
 * so the account choice is offered in JS (Google account chooser in the browser).
 */
class MailAppsModule(reactContext: ReactApplicationContext) : NativeMailAppsSpec(reactContext) {

  override fun getName() = NAME

  private fun emailIntent() = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_EMAIL)

  @Suppress("DEPRECATION")
  override fun getMailApps(promise: Promise) {
    try {
      val pm = reactApplicationContext.packageManager
      val apps = JSONArray()
      val seen = HashSet<String>()
      for (info in pm.queryIntentActivities(emailIntent(), 0)) {
        val pkg = info.activityInfo.packageName
        if (seen.add(pkg)) {
          apps.put(
            JSONObject().put("label", info.loadLabel(pm).toString()).put("packageName", pkg),
          )
        }
      }
      // Also known email apps that do not declare the email category (queries in the manifest)
      for (pkg in KNOWN_MAIL_PACKAGES) {
        if (!seen.contains(pkg) && pm.getLaunchIntentForPackage(pkg) != null) {
          seen.add(pkg)
          val label = try {
            pm.getApplicationInfo(pkg, 0).loadLabel(pm).toString()
          } catch (e: Exception) {
            pkg
          }
          apps.put(JSONObject().put("label", label).put("packageName", pkg))
        }
      }
      promise.resolve(apps.toString())
    } catch (e: Exception) {
      promise.reject("MAIL_LIST_FAILED", e.message, e)
    }
  }

  override fun openApp(packageName: String, promise: Promise) {
    try {
      val context = reactApplicationContext
      val intent = emailIntent().setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
      } catch (e: Exception) {
        // Fallback: the app's normal launcher
        val launch = context.packageManager.getLaunchIntentForPackage(packageName)
        if (launch == null) {
          promise.resolve(false)
          return
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(launch)
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("MAIL_OPEN_FAILED", e.message, e)
    }
  }

  companion object {
    const val NAME = "MailApps"
    private val KNOWN_MAIL_PACKAGES = listOf(
      "com.google.android.gm",
      "com.microsoft.office.outlook",
      "com.yahoo.mobile.client.android.mail",
      "ch.protonmail.android",
      "com.readdle.spark",
      "com.samsung.android.email.provider",
    )
  }
}
