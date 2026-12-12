package com.watermelonwere.offtrack

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewTreeObserver
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/**
 * The cards drawn over Instagram: "Ai terminat?" (a bottom sheet), the guard blocker "Paza" (full screen) and the
 * short warning on the way out of messages. All are accessibility overlays: no extra permission, and they only exist while the service runs.
 */
class Overlays(private val service: AccessibilityService) {

    private val windowManager = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var card: View? = null
    private var blocker: View? = null
    private var debug: View? = null
    private var warning: View? = null
    private val dismissWarning = Runnable { hideWarning() }

    val interventionShowing: Boolean get() = card != null
    val guardShowing: Boolean get() = blocker != null
    val debugShowing: Boolean get() = debug != null
    val warningShowing: Boolean get() = warning != null

    /** Said once on the way out of messages; no buttons, taps pass through, gone after [WARNING_MS]. */
    fun showWarning() {
        if (warning != null) return
        val view = column(topRounded = true).apply {
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            val text = "Ai ieșit din mesaje. De acum se numără timpul pe Reels."
            addView(label(text, 18f, INK, bold = true, center = true))
        }
        warning = add(view, fullScreen = false, touchable = false)
        warning?.postDelayed(dismissWarning, WARNING_MS)
        Log.d(LOG_TAG, "warning shown=${warning != null}")
        view.post {
            val at = IntArray(2).also(view::getLocationOnScreen)
            Log.d(LOG_TAG, "warning at y=${at[1]} size=${view.width}x${view.height}")
        }
    }

    fun hideWarning() {
        if (warning != null) Log.d(LOG_TAG, "warning hidden")
        warning?.removeCallbacks(dismissWarning)
        remove(warning)
        warning = null
    }

    /**
     * Debug banner with the detected screen, replaced in place on every change. A window of our own instead of a
     * Toast: Android blocks Toasts above a per-app quota (NotificationService: "above allowed toast quota"), and a
     * queued or blocked Toast is exactly how screen changes got lost. Taps and focus pass through to the app below.
     */
    fun showDebug(text: String) {
        val view = debug as? TextView
        if (view != null) {
            view.text = text
            return
        }
        val banner = TextView(service).apply {
            this.text = text
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTextColor(INK)
            setPadding(dp(12), dp(8), dp(12), dp(8))
            background = GradientDrawable().apply {
                cornerRadius = dp(12).toFloat()
                setColor(DEBUG_PAPER)
            }
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(12)
            y = dp(56)
        }
        try {
            windowManager.addView(banner, params)
            debug = banner
        } catch (e: Exception) {
            Log.w(TAG, "Could not show the debug banner", e)
        }
    }

    /** The debug banner stays readable above the full-screen blocker. */
    private fun raiseDebug() {
        val banner = debug ?: return
        val params = banner.layoutParams
        try {
            windowManager.removeViewImmediate(banner)
            windowManager.addView(banner, params)
        } catch (e: Exception) {
            debug = null
        }
    }

    fun hideDebug() {
        remove(debug)
        debug = null
    }

    /** "Ai terminat?" with its three answers. It goes away only when one is pressed (or Reels are left). */
    fun showIntervention(minutes: Int?, onLeave: () -> Unit, onGuard: () -> Unit, onSnooze: () -> Unit) {
        if (card != null) return
        // One card in the whole app: one left behind by another service instance goes first.
        shownCard?.let { (manager, old) ->
            Log.w(TAG, "removing a card left by another instance")
            try {
                manager.removeView(old)
            } catch (e: Exception) {
                Log.w(TAG, "Could not remove the old card", e)
            }
        }
        shownCard = null
        val body = CityNumbers.cardBody(service, minutes)
        val view = column(topRounded = true).apply {
            addView(label("Ai terminat?", 22f, INK, bold = true))
            addView(label(body, 16f, INK_SOFT, topMargin = 8))
            addView(button("Gata, ies", Style.FILLED, onLeave), buttonParams(16))
            addView(button("Mod calm · Alege timpul", Style.TONAL, onGuard), buttonParams(8))
            addView(button("Mai stau 10 min", Style.TEXT, onSnooze), buttonParams(8))
        }
        card = add(view, fullScreen = false)
        card?.let { shownCard = windowManager to it }
    }

    /** The guard's screen over a blocked part of Instagram; its only way out is to messages. */
    fun showGuard(text: String, onMessages: () -> Unit) {
        if (blocker != null) return
        val view = column(topRounded = false).apply {
            gravity = Gravity.CENTER
            addView(label(text, 22f, INK, bold = true, center = true))
            addView(button("Du-mă la mesaje", Style.FILLED, onMessages), buttonParams(24))
        }
        blocker = add(view, fullScreen = true)
        Log.d(LOG_TAG, "guard blocker added=${blocker != null}: $text")
        raiseDebug()
        view.viewTreeObserver.addOnDrawListener(object : ViewTreeObserver.OnDrawListener {
            private var logged = false
            override fun onDraw() {
                if (!logged) Log.d(LOG_TAG, "guard blocker drawn ${view.width}x${view.height}")
                logged = true
            }
        })
    }

    fun hideIntervention() {
        if (shownCard?.second === card) shownCard = null
        remove(card)
        card = null
    }

    fun hideGuard() {
        if (blocker != null) Log.d(LOG_TAG, "guard blocker hidden")
        remove(blocker)
        blocker = null
    }

    private enum class Style { FILLED, TONAL, TEXT }

    private fun add(view: View, fullScreen: Boolean, touchable: Boolean = true): View? {
        // The sheet lets touches outside it reach Instagram; the blocker takes all of them.
        val flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
            (if (fullScreen) 0 else WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL) or
            (if (touchable) 0 else WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            if (fullScreen) WindowManager.LayoutParams.MATCH_PARENT else WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            flags,
            PixelFormat.TRANSLUCENT
        )
        params.gravity = Gravity.BOTTOM
        return try {
            windowManager.addView(view, params)
            view
        } catch (e: Exception) {
            Log.w(TAG, "Could not show the overlay", e)
            null
        }
    }

    private fun remove(view: View?) {
        if (view == null) return
        try {
            windowManager.removeView(view)
        } catch (e: Exception) {
            Log.w(TAG, "Could not remove the overlay", e)
        }
    }

    private fun dp(value: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), service.resources.displayMetrics).toInt()

    private fun column(topRounded: Boolean): LinearLayout {
        val box = LinearLayout(service)
        box.orientation = LinearLayout.VERTICAL
        box.setPadding(dp(24), dp(24), dp(24), dp(24))
        val background = GradientDrawable()
        background.setColor(PAPER)
        if (topRounded) {
            val radius = dp(16).toFloat()
            background.cornerRadii = floatArrayOf(radius, radius, radius, radius, 0f, 0f, 0f, 0f)
        }
        box.background = background
        return box
    }

    private fun label(value: String, sizeSp: Float, color: Int, bold: Boolean = false, topMargin: Int = 0, center: Boolean = false): TextView {
        val view = TextView(service)
        view.text = value
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
        view.setTextColor(color)
        if (bold) view.setTypeface(view.typeface, Typeface.BOLD)
        if (center) view.gravity = Gravity.CENTER
        view.layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { setMargins(0, dp(topMargin), 0, 0) }
        return view
    }

    private fun button(value: String, style: Style, onClick: () -> Unit): Button {
        val view = Button(service)
        view.text = value
        view.setAllCaps(false)
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        view.setTypeface(view.typeface, Typeface.BOLD)
        view.minHeight = dp(48)
        view.minimumHeight = dp(48)
        view.setTextColor(if (style == Style.FILLED) Color.WHITE else TEAL_DARK)
        val background = GradientDrawable()
        background.cornerRadius = dp(12).toFloat()
        background.setColor(
            when (style) {
                Style.FILLED -> TEAL
                Style.TONAL -> TEAL_LIGHT
                Style.TEXT -> Color.TRANSPARENT
            }
        )
        view.background = background
        view.setOnClickListener { onClick() }
        return view
    }

    private fun buttonParams(topMargin: Int): LinearLayout.LayoutParams =
        LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { setMargins(0, dp(topMargin), 0, 0) }

    private companion object {
        /** The "Ai terminat?" card on screen, whichever instance drew it. */
        var shownCard: Pair<WindowManager, View>? = null
        const val TAG = "Overlays"
        const val LOG_TAG = "InstagramInterceptor"
        const val WARNING_MS = 3_000L
        const val PAPER = 0xFFFAF8F3.toInt()
        const val INK = 0xFF2C2C2C.toInt()
        const val INK_SOFT = 0xFF5E5E5E.toInt()
        const val TEAL = 0xFF1D9E75.toInt()
        const val TEAL_DARK = 0xFF0F6E56.toInt()
        const val TEAL_LIGHT = 0xFFD6EFE6.toInt()
        const val DEBUG_PAPER = 0xF2FFFFFF.toInt()
    }
}
