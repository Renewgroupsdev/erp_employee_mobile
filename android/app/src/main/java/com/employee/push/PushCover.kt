package com.employee.push

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.View
import android.view.ViewGroup

/**
 * Hides the old screen while a tapped notification brings the app back from the background,
 * until JS has opened the screen of the notification (NativePushNotification.uncover).
 * Main thread only.
 */
object PushCover {
  /** Safety: the app is never hidden longer than this, e.g. when the user is logged out */
  private const val MAX_MS = 1500L

  private val handler = Handler(Looper.getMainLooper())
  private var cover: View? = null

  fun show(activity: Activity) {
    hide()
    val background = TypedValue()
    activity.theme.resolveAttribute(android.R.attr.colorBackground, background, true)
    val view = View(activity)
    view.setBackgroundColor(background.data)
    view.isClickable = true // no touches on the hidden screen
    activity.addContentView(
      view,
      ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT),
    )
    cover = view
    handler.postDelayed(::hide, MAX_MS)
  }

  fun hide() {
    handler.removeCallbacksAndMessages(null)
    cover?.let { (it.parent as? ViewGroup)?.removeView(it) }
    cover = null
  }
}
