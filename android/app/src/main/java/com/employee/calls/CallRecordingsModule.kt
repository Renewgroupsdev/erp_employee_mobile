package com.employee.calls

import android.content.ContentUris
import android.net.Uri
import android.provider.MediaStore
import com.employee.specs.NativeCallRecordingsSpec
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import java.util.concurrent.Executors

/**
 * Finds and plays the files the phone's own call recorder has saved. It records nothing.
 * Only files with "call" in the folder or file name are returned, so music and voice notes never reach JS.
 * JS spec: src/core/security/specs/NativeCallRecordings.ts
 */
class CallRecordingsModule(reactContext: ReactApplicationContext) :
  NativeCallRecordingsSpec(reactContext) {

  private val worker = Executors.newSingleThreadExecutor()

  private val player by lazy { RecordingPlayer(reactApplicationContext) }

  override fun getName() = NAME

  override fun list(sinceMs: Double, promise: Promise) {
    worker.execute {
      try {
        val media = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val found = Arguments.createArray()
        // Files that are still being written (IS_PENDING) are left out by Android
        reactApplicationContext.contentResolver
          .query(
            media,
            arrayOf(
              MediaStore.Audio.Media._ID,
              MediaStore.Audio.Media.DISPLAY_NAME,
              MediaStore.Audio.Media.MIME_TYPE,
              MediaStore.Audio.Media.SIZE,
              MediaStore.Audio.Media.DURATION,
              MediaStore.Audio.Media.DATE_ADDED,
            ),
            "${MediaStore.Audio.Media.DATE_ADDED} >= ? AND ${MediaStore.Audio.Media.SIZE} > 0 AND " +
              "(${MediaStore.Audio.Media.RELATIVE_PATH} LIKE '%call%' OR ${MediaStore.Audio.Media.DISPLAY_NAME} LIKE '%call%')",
            arrayOf((sinceMs / 1000).toLong().toString()),
            "${MediaStore.Audio.Media.DATE_ADDED} DESC",
          )
          ?.use { row ->
            while (row.moveToNext()) {
              val id = row.getLong(0)
              found.pushMap(
                Arguments.createMap().apply {
                  putString("id", id.toString())
                  putString("uri", ContentUris.withAppendedId(media, id).toString())
                  putString("name", row.getString(1) ?: "")
                  putString("mimeType", row.getString(2) ?: "audio/mp4")
                  putDouble("size", row.getLong(3).toDouble())
                  putDouble("durationMs", row.getLong(4).toDouble())
                  putDouble("addedAt", row.getLong(5) * 1000.0)
                }
              )
            }
          }
        promise.resolve(found)
      } catch (e: Exception) {
        promise.reject("RECORDINGS", e.message, e)
      }
    }
  }

  override fun play(uri: String, fromMs: Double, promise: Promise) {
    UiThreadUtil.runOnUiThread { player.play(Uri.parse(uri), fromMs.toInt()) { promise.resolve(it) } }
  }

  override fun stop() {
    UiThreadUtil.runOnUiThread { player.stop() }
  }

  override fun position(promise: Promise) {
    UiThreadUtil.runOnUiThread { promise.resolve(player.position()) }
  }

  override fun invalidate() {
    stop()
    worker.shutdown()
    super.invalidate()
  }

  companion object {
    const val NAME = "CallRecordings"
  }
}
