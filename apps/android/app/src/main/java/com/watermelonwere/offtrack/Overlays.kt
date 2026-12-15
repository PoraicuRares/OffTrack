package com.watermelonwere.offtrack  // package of this file

import android.accessibilityservice.AccessibilityService  // import AccessibilityService
import android.content.Context  // import Context
import android.content.res.Configuration  // import Configuration
import android.graphics.Color  // import Color
import android.graphics.PixelFormat  // import PixelFormat
import android.graphics.Typeface  // import Typeface
import android.graphics.drawable.GradientDrawable  // import GradientDrawable
import android.util.Log  // import Log
import android.util.TypedValue  // import TypedValue
import android.view.Gravity  // import Gravity
import android.view.View  // import View
import android.view.ViewTreeObserver  // import ViewTreeObserver
import android.view.WindowManager  // import WindowManager
import android.widget.Button  // import Button
import android.widget.LinearLayout  // import LinearLayout
import android.widget.TextView  // import TextView

/**
 * The cards drawn over Instagram: "Ai terminat?" (a bottom sheet), the guard blocker "Mod calm" (full screen) and the
 * short warning on the way out of messages. All are accessibility overlays: no extra permission, and they only exist while the service runs.
 */
class Overlays(private val service: AccessibilityService) {  // draws our cards on top of other apps, on behalf of the service

    private val windowManager = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager  // system service that adds windows
    private var card: View? = null  // the "Ai terminat?" card, null while hidden
    private var blocker: View? = null  // the calm-mode blocker, null while hidden
    private var debug: View? = null  // the debug banner, null while hidden
    private var warning: View? = null  // the warning strip, null while hidden
    private val dismissWarning = Runnable { hideWarning() }  // task that removes the warning later

    val interventionShowing: Boolean get() = card != null  // is the card on screen
    val guardShowing: Boolean get() = blocker != null  // is the blocker on screen
    val debugShowing: Boolean get() = debug != null  // is the debug banner on screen
    val warningShowing: Boolean get() = warning != null  // is the warning on screen

    /** Said once on the way out of messages; no buttons, taps pass through, gone after [WARNING_MS]. */
    fun showWarning() {  // shows the "you left messages" notice
        if (warning != null) return  // already showing
        val view = column(topRounded = true).apply {  // builds a rounded column
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE  // screen readers announce it
            val text = "Ai ieșit din mesaje. De acum se numără timpul pe feed."  // the warning text
            addView(label(text, 18f, inkColor(), bold = true, center = true))  // adds the text to the column
        }  // end of: val view = column(topRounded = true).apply
        warning = add(view, fullScreen = false, touchable = false)  // puts it on screen, touches pass through
        warning?.postDelayed(dismissWarning, WARNING_MS)  // schedules its removal
        Log.d(LOG_TAG, "warning shown=${warning != null}")  // logs whether it worked
        view.post {  // after the first layout
            val at = IntArray(2).also(view::getLocationOnScreen)  // asks where it landed on screen
            Log.d(LOG_TAG, "warning at y=${at[1]} size=${view.width}x${view.height}")  // logs position and size
        }  // end of: view.post
    }  // end of: fun showWarning()

    fun hideWarning() {  // removes the warning
        if (warning != null) Log.d(LOG_TAG, "warning hidden")  // log only if there was one
        warning?.removeCallbacks(dismissWarning)  // cancels the scheduled removal
        remove(warning)  // takes the window off the screen
        warning = null  // forgets it
    }  // end of: fun hideWarning()

    /**
     * Debug banner with the detected screen, replaced in place on every change. A window of our own instead of a
     * Toast: Android blocks Toasts above a per-app quota (NotificationService: "above allowed toast quota"), and a
     * queued or blocked Toast is exactly how screen changes got lost. Taps and focus pass through to the app below.
     */
    fun showDebug(text: String) {  // shows or updates the debug banner
        val view = debug as? TextView  // existing banner, if any
        if (view != null) {  // already on screen
            view.text = text  // only change its text
            return  // done
        }  // end of: if (view != null)
        val banner = TextView(service).apply {  // creates a new text view
            this.text = text  // sets the text
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)  // text size 13 sp
            setTextColor(inkColor())  // dark/light text
            setPadding(dp(12), dp(8), dp(12), dp(8))  // inner spacing
            background = GradientDrawable().apply {  // rounded background
                cornerRadius = dp(12).toFloat()  // corner radius
                setColor(debugPaperColor())  // theme-matching fill
            }  // end of: background = GradientDrawable().apply
        }  // end of: val banner = TextView(service).apply
        val params = WindowManager.LayoutParams(  // describes the window
            WindowManager.LayoutParams.WRAP_CONTENT,  // as wide as the text
            WindowManager.LayoutParams.WRAP_CONTENT,  // as tall as the text
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,  // window type allowed to accessibility services
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or  // never takes keyboard focus
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or  // never takes touches
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,  // positioned relative to the whole screen
            PixelFormat.TRANSLUCENT  // supports transparency
        ).apply {  // extra settings for the window
            gravity = Gravity.TOP or Gravity.START  // top left corner
            x = dp(12)  // 12 dp from the left
            y = dp(56)  // 56 dp from the top
        }  // end of: val params = WindowManager.LayoutParams
        try {  // adding a window can fail
            windowManager.addView(banner, params)  // shows the banner
            debug = banner  // remembers it
        } catch (e: Exception) {  // if the system refused
            Log.w(TAG, "Could not show the debug banner", e)  // log the problem
        }  // end of: try
    }  // end of: fun showDebug(text: String)

    /** The debug banner stays readable above the full-screen blocker. */
    private fun raiseDebug() {  // moves the banner above newer overlays
        val banner = debug ?: return  // nothing to raise
        val params = banner.layoutParams  // keeps the same position
        try {  // window calls can fail
            windowManager.removeViewImmediate(banner)  // removes it
            windowManager.addView(banner, params)  // adds it again, now on top
        } catch (e: Exception) {  // if that failed
            debug = null  // forget the banner
        }  // end of: try
    }  // end of: private fun raiseDebug()

    fun hideDebug() {  // removes the debug banner
        remove(debug)  // takes it off the screen
        debug = null  // forgets it
    }  // end of: fun hideDebug()

    /** "Ai terminat?" with its three answers. It goes away only when one is pressed (or Reels are left). */
    fun showIntervention(minutes: Int?, onLeave: () -> Unit, onGuard: () -> Unit, onSnooze: () -> Unit) {  // shows the question with its three actions
        if (card != null) return  // only one card at a time
        // One card in the whole app: one left behind by another service instance goes first.
        shownCard?.let { (manager, old) ->  // if another service instance left a card
            Log.w(TAG, "removing a card left by another instance")  // log it
            try {  // removal can fail
                manager.removeView(old)  // remove the old card
            } catch (e: Exception) {  // if it was already gone
                Log.w(TAG, "Could not remove the old card", e)  // log the problem
            }  // end of: try
        }  // end of: shownCard?.let { (manager, old)
        shownCard = null  // no shared card any more
        val body = CityNumbers.cardBody(service, minutes)  // text built from the city's numbers
        val view = column(topRounded = true).apply {  // column that becomes the card
            addView(label("Ai terminat cu feedul?", 22f, inkColor(), bold = true))  // title
            addView(label(body, 16f, inkSoftColor(), topMargin = 8))  // explanation text
            addView(button("Gata, ies", Style.FILLED, onLeave), buttonParams(16))  // first button: leave Instagram
            addView(button("Mod calm · Alege timpul", Style.TONAL, onGuard), buttonParams(8))  // second button: start calm mode
            addView(button("Mai stau 10 min", Style.TEXT, onSnooze), buttonParams(8))  // third button: ask again later
        }  // end of: val view = column(topRounded = true).apply
        card = add(view, fullScreen = false)  // puts the card at the bottom of the screen
        card?.let { shownCard = windowManager to it }  // remembers it for other instances
    }  // end of: fun showIntervention(minutes: Int?, onLeave:

    /** The guard's screen over a blocked part of Instagram; its only way out is to messages. */
    fun showGuard(text: String, onMessages: () -> Unit) {  // shows the full screen blocker
        if (blocker != null) return  // already showing
        val view = column(topRounded = false).apply {  // column with square corners
            gravity = Gravity.CENTER  // content centered
            addView(label(text, 22f, inkColor(), bold = true, center = true))  // the blocking message
            addView(button("Du-mă la mesaje", Style.FILLED, onMessages), buttonParams(24))  // button that goes to messages
        }  // end of: val view = column(topRounded = false).apply
        blocker = add(view, fullScreen = true)  // covers the whole screen
        Log.d(LOG_TAG, "guard blocker added=${blocker != null}: $text")  // log whether it was added
        raiseDebug()  // keep the debug banner visible
        view.viewTreeObserver.addOnDrawListener(object : ViewTreeObserver.OnDrawListener {  // watch for the first draw
            private var logged = false  // log only once
            override fun onDraw() {  // called on every draw
                if (!logged) Log.d(LOG_TAG, "guard blocker drawn ${view.width}x${view.height}")  // log the size the first time
                logged = true  // done logging
            }  // end of: override fun onDraw()
        })  // end of: view.viewTreeObserver.addOnDrawListener(objec
    }  // end of: fun showGuard(text: String, onMessages: () ->

    fun hideIntervention() {  // removes the card
        if (shownCard?.second === card) shownCard = null  // clears the shared reference if it is ours
        remove(card)  // takes it off the screen
        card = null  // forgets it
    }  // end of: fun hideIntervention()

    fun hideGuard() {  // removes the blocker
        if (blocker != null) Log.d(LOG_TAG, "guard blocker hidden")  // log only if there was one
        remove(blocker)  // takes it off the screen
        blocker = null  // forgets it
    }  // end of: fun hideGuard()

    private enum class Style { FILLED, TONAL, TEXT }  // the three button looks

    private fun add(view: View, fullScreen: Boolean, touchable: Boolean = true): View? {  // adds a view as an overlay window, null on failure
        // The sheet lets touches outside it reach Instagram; the blocker takes all of them.
        val flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or  // base flags: no keyboard focus
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or  // positioned on the whole screen
            (if (fullScreen) 0 else WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL) or  // the card lets outside touches through
            (if (touchable) 0 else WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)  // the warning ignores touches completely
        val params = WindowManager.LayoutParams(  // window description
            WindowManager.LayoutParams.MATCH_PARENT,  // full width
            if (fullScreen) WindowManager.LayoutParams.MATCH_PARENT else WindowManager.LayoutParams.WRAP_CONTENT,  // full height for the blocker, else as tall as needed
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,  // accessibility overlay type
            flags,  // the flags chosen above
            PixelFormat.TRANSLUCENT  // supports transparency
        )  // end of: val params = WindowManager.LayoutParams
        params.gravity = Gravity.BOTTOM  // stick to the bottom edge
        return try {  // adding can fail
            windowManager.addView(view, params)  // show it
            view  // return the shown view
        } catch (e: Exception) {  // if the system refused
            Log.w(TAG, "Could not show the overlay", e)  // log the problem
            null  // report failure
        }  // end of: return try
    }  // end of: private fun add(view: View, fullScreen: Boole

    private fun remove(view: View?) {  // removes an overlay safely
        if (view == null) return  // nothing to remove
        try {  // removal can fail
            windowManager.removeView(view)  // remove the window
        } catch (e: Exception) {  // if it was not attached
            Log.w(TAG, "Could not remove the overlay", e)  // log the problem
        }  // end of: try
    }  // end of: private fun remove(view: View?)

    private fun dp(value: Int): Int =  // converts density independent pixels to real pixels
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), service.resources.displayMetrics).toInt()  // uses the screen density

    private fun column(topRounded: Boolean): LinearLayout {  // creates a vertical container
        val box = LinearLayout(service)  // new linear layout
        box.orientation = LinearLayout.VERTICAL  // children go top to bottom
        box.setPadding(dp(24), dp(24), dp(24), dp(24))  // 24 dp padding all around
        val background = GradientDrawable()  // background shape
        background.setColor(paperColor())  // paper colour
        if (topRounded) {  // only for bottom sheets
            val radius = dp(16).toFloat()  // 16 dp radius
            background.cornerRadii = floatArrayOf(radius, radius, radius, radius, 0f, 0f, 0f, 0f)  // round just the two top corners
        }  // end of: if (topRounded)
        box.background = background  // apply the background
        return box  // hand back the container
    }  // end of: private fun column(topRounded: Boolean): Line

    private fun label(value: String, sizeSp: Float, color: Int, bold: Boolean = false, topMargin: Int = 0, center: Boolean = false): TextView {  // creates a text line
        val view = TextView(service)  // new text view
        view.text = value  // sets the words
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)  // sets the size
        view.setTextColor(color)  // sets the colour
        if (bold) view.setTypeface(view.typeface, Typeface.BOLD)  // bold if asked
        if (center) view.gravity = Gravity.CENTER  // centered if asked
        view.layoutParams = LinearLayout.LayoutParams(  // layout rules
            LinearLayout.LayoutParams.MATCH_PARENT,  // full width
            LinearLayout.LayoutParams.WRAP_CONTENT  // height follows the text
        ).apply { setMargins(0, dp(topMargin), 0, 0) }  // optional space above
        return view  // hand back the text view
    }  // end of: private fun label(value: String, sizeSp: Floa

    private fun button(value: String, style: Style, onClick: () -> Unit): Button {  // creates a button
        val view = Button(service)  // new button
        view.text = value  // label
        view.setAllCaps(false)  // keep the label as written
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)  // text size 16 sp
        view.setTypeface(view.typeface, Typeface.BOLD)  // bold
        view.minHeight = dp(48)  // at least 48 dp tall, easy to tap
        view.minimumHeight = dp(48)  // same minimum for the view itself
        view.setTextColor(if (style == Style.FILLED) Color.WHITE else tealDarkColor())  // white on filled, teal otherwise
        val background = GradientDrawable()  // background shape
        background.cornerRadius = dp(12).toFloat()  // rounded corners
        background.setColor(  // fill colour by style
            when (style) {  // pick by style
                Style.FILLED -> TEAL  // solid teal
                Style.TONAL -> tealLightColor()  // light teal
                Style.TEXT -> Color.TRANSPARENT  // no fill
            }  // end of: when (style)
        )  // end of: background.setColor
        view.background = background  // apply the background
        view.setOnClickListener { onClick() }  // run the action on tap
        return view  // hand back the button
    }  // end of: private fun button(value: String, style: Styl

    private fun buttonParams(topMargin: Int): LinearLayout.LayoutParams =  // layout rules shared by the buttons
        LinearLayout.LayoutParams(  // new layout parameters
            LinearLayout.LayoutParams.MATCH_PARENT,  // full width
            LinearLayout.LayoutParams.WRAP_CONTENT  // natural height
        ).apply { setMargins(0, dp(topMargin), 0, 0) }  // space above

    private fun isDark(): Boolean =
        (service.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    private fun paperColor(): Int = if (isDark()) DARK_PAPER else PAPER
    private fun inkColor(): Int = if (isDark()) DARK_INK else INK
    private fun inkSoftColor(): Int = if (isDark()) DARK_INK_SOFT else INK_SOFT
    private fun tealDarkColor(): Int = if (isDark()) DARK_TEAL_LIGHT else TEAL_DARK
    private fun tealLightColor(): Int = if (isDark()) DARK_TEAL_BG else TEAL_LIGHT
    private fun debugPaperColor(): Int = if (isDark()) DARK_DEBUG_PAPER else DEBUG_PAPER

    private companion object {  // shared constants
        /** The "Ai terminat?" card on screen, whichever instance drew it. */
        var shownCard: Pair<WindowManager, View>? = null  // one card for the whole process
        const val TAG = "Overlays"  // log tag of this class
        const val LOG_TAG = "InstagramInterceptor"  // same log tag as the service
        const val WARNING_MS = 3_000L  // the warning stays 3 seconds
        const val PAPER = 0xFFFAF8F3.toInt()  // background colour
        const val INK = 0xFF2C2C2C.toInt()  // main text colour
        const val INK_SOFT = 0xFF5E5E5E.toInt()  // secondary text colour
        const val TEAL = 0xFF1D9E75.toInt()  // accent colour
        const val TEAL_DARK = 0xFF0F6E56.toInt()  // dark accent
        const val TEAL_LIGHT = 0xFFD6EFE6.toInt()  // light accent
        const val DEBUG_PAPER = 0xF2FFFFFF.toInt()  // debug banner background
        const val DARK_PAPER = 0xFF1E2421.toInt()  // dark background colour
        const val DARK_INK = 0xFFF2EFE9.toInt()  // dark main text colour
        const val DARK_INK_SOFT = 0xFFB3B8B4.toInt()  // dark secondary text colour
        const val DARK_TEAL_LIGHT = 0xFF5DCAA5.toInt()  // dark accent text
        const val DARK_TEAL_BG = 0xFF1A3A30.toInt()  // dark tonal button fill
        const val DARK_DEBUG_PAPER = 0xF21E2421.toInt()  // dark debug banner background
    }  // end of: private companion object
}  // end of: class Overlays(private val service: Accessibi
