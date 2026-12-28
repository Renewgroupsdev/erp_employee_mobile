package com.employee.calls

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri

/** Plays one recording at a time. Every function must run on the main thread. */
class RecordingPlayer(private val context: Context) {

  private val audio = context.getSystemService(AudioManager::class.java)
  private val speech =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_MEDIA)
      .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
      .build()

  // Another app or a phone call wants the sound: stop
  private val focus =
    AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
      .setAudioAttributes(speech)
      .setOnAudioFocusChangeListener { if (it < 0) stop() }
      .build()

  private var player: MediaPlayer? = null
  /** Told once: true = it plays, false = stopped before it could start or not playable */
  private var onStarted: ((Boolean) -> Unit)? = null

  fun play(uri: Uri, fromMs: Int, started: (Boolean) -> Unit) {
    stop()
    onStarted = started
    val next = MediaPlayer()
    player = next
    try {
      next.setAudioAttributes(speech)
      next.setDataSource(context, uri)
      next.setOnPreparedListener {
        if (audio.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
          it.seekTo(fromMs.toLong(), MediaPlayer.SEEK_CLOSEST)
          it.start()
          tell(true)
        } else {
          stop() // the user is on a call
        }
      }
      next.setOnCompletionListener { stop() }
      next.setOnErrorListener { _, _, _ ->
        stop()
        true
      }
      next.prepareAsync()
    } catch (e: Exception) {
      stop() // the file is gone or cannot be read
    }
  }

  fun stop() {
    player?.release()
    player = null
    audio.abandonAudioFocusRequest(focus)
    tell(false)
  }

  /** Milliseconds, -1 = nothing is playing */
  fun position(): Int = player?.takeIf { it.isPlaying }?.currentPosition ?: -1

  private fun tell(started: Boolean) {
    val callback = onStarted
    onStarted = null
    callback?.invoke(started)
  }
}
