package com.employee.security

import android.annotation.SuppressLint
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.provider.Settings
import com.employee.specs.NativeDeviceSecuritySpec
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import java.net.NetworkInterface

/**
 * Device security checks used by attendance, and the device id sent at login.
 * JS spec: src/core/security/specs/NativeDeviceSecurity.ts
 *
 * Fake GPS is detected in JS from each location reading (`mocked`),
 * so this module only needs the VPN check.
 */
class DeviceSecurityModule(reactContext: ReactApplicationContext) :
  NativeDeviceSecuritySpec(reactContext) {

  override fun getName() = NAME

  override fun isVpnActive(promise: Promise) {
    try {
      promise.resolve(checkVpn())
    } catch (e: Exception) {
      promise.reject("VPN_CHECK_FAILED", e.message, e)
    }
  }

  @SuppressLint("HardwareIds") // Needed to know which phone a push token belongs to
  override fun getDeviceId(): String =
    Settings.Secure.getString(reactApplicationContext.contentResolver, Settings.Secure.ANDROID_ID).orEmpty()

  private fun checkVpn(): Boolean {
    val cm =
      reactApplicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager

    if (cm != null) {
      // 1. Current network goes through a VPN
      cm.activeNetwork?.let { network ->
        if (cm.getNetworkCapabilities(network)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true) {
          return true
        }
      }
      // 2. Any VPN network is up (split tunnels etc.)
      @Suppress("DEPRECATION")
      for (network in cm.allNetworks) {
        if (cm.getNetworkCapabilities(network)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true) {
          return true
        }
      }
    }

    // 3. Fallback: VPN tunnel interfaces (tun0, ppp0, wg0...)
    return try {
      NetworkInterface.getNetworkInterfaces()?.toList().orEmpty().any { nif ->
        nif.isUp && VPN_INTERFACE_PREFIXES.any { prefix -> nif.name.startsWith(prefix) }
      }
    } catch (e: Exception) {
      false
    }
  }

  companion object {
    const val NAME = "DeviceSecurity"
    private val VPN_INTERFACE_PREFIXES = listOf("tun", "ppp", "pptp", "ipsec", "wg")
  }
}
