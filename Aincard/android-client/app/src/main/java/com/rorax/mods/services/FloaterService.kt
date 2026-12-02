package com.rorax.mods.services

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.ContextCompat
import com.rorax.mods.R

class FloaterService : Service() {

    private var windowManager: WindowManager? = null
    private var overlay: View? = null
    private var params: WindowManager.LayoutParams? = null

    override fun onCreate() {
        super.onCreate()
        createChannel()
        startForeground(1, buildNotification())
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val game = intent?.getStringExtra("game") ?: "Game"
        if (overlay == null) addOverlay(game)
        return START_STICKY
    }

    private fun addOverlay(game: String) {
        val context = this
        val panel = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(ContextCompat.getColor(context, R.color.rorax_surface))
            setPadding(16, 16, 16, 16)
        }

        val title = TextView(context).apply {
            text = "RORAX MODS"
            setTextColor(ContextCompat.getColor(context, R.color.rorax_on_surface))
            textSize = 16f
        }
        panel.addView(title)

        val subtitle = TextView(context).apply {
            text = game
            setTextColor(ContextCompat.getColor(context, R.color.rorax_on_surface_variant))
            textSize = 12f
        }
        panel.addView(subtitle)

        val cheatRow = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
        }
        val cheatLabel = TextView(context).apply {
            text = "Cheat 1"
            setTextColor(ContextCompat.getColor(context, R.color.rorax_on_surface))
            textSize = 14f
        }
        val cheatToggle = Switch(context)
        cheatRow.addView(cheatLabel)
        cheatRow.addView(cheatToggle)
        panel.addView(cheatRow)

        val close = Button(context).apply {
            text = "Close"
            setTextColor(ContextCompat.getColor(context, R.color.rorax_primary))
        }
        panel.addView(close)

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            WindowManager.LayoutParams.TYPE_PHONE
        }

        params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 40
            y = 200
        }

        var lastX = 0f
        var lastY = 0f
        var startX = 0
        var startY = 0
        panel.setOnTouchListener { v, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    lastX = event.rawX
                    lastY = event.rawY
                    startX = params!!.x
                    startY = params!!.y
                }
                MotionEvent.ACTION_MOVE -> {
                    params!!.x = startX + (event.rawX - lastX).toInt()
                    params!!.y = startY + (event.rawY - lastY).toInt()
                    try {
                        windowManager!!.updateViewLayout(v, params)
                    } catch (_: Exception) {
                    }
                }
            }
            false
        }

        windowManager!!.addView(panel, params)
        overlay = panel
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                "floater",
                "Floating panel",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, "floater")
        } else {
            @Suppress("DEPRECATION") Notification.Builder(this)
        }
        return builder
            .setContentTitle("Aincrad floating panel")
            .setContentText("Mod panel is active")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .build()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        overlay?.let {
            try {
                windowManager?.removeView(it)
            } catch (_: Exception) {
            }
        }
        overlay = null
        super.onDestroy()
    }
}
