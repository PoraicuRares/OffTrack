package com.example.testaccessibilitycurrentscreen

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/**
 * Records how long the user stays in Instagram Reels. One continuous visit is one interval: the volume panel,
 * the notification shade, the keyboard and our own card open over it without splitting it ([VisitWindowRules]);
 * another app, leaving Reels, or a locked phone ends it.
 * After [INTERVENTION_AFTER_MS] in one visit it asks "Ai terminat?" once; "Gata, ies" sends the user home, "Mod calm"
 * covers Reels until they leave Instagram. A reel opened from a DM is left alone until the user swipes to another one
 * ([ReelsEntryClassifier]).
 */
class InstagramInterceptorService : AccessibilityService() {

    private var activeStart: Long? = null
    private var lastNotifiedAt = 0L
    private var calmOn = false
    private var ignoreReelsUntil = 0L
    private val entry = ReelsEntryClassifier()
    private var lastLoggedScreen: String? = null
    private var lastScreenShown: String? = null
    private var lastCommentId: String? = null
    private var lastCommentCheckAt = 0L
    private val handler = Handler(Looper.getMainLooper())
    private val overlays by lazy { Overlays(this) }

    /** A recognised screen and the Instagram id (or app) that proved it; shown in the debug toast. */
    private data class Detected(val screen: Screen, val signature: String?)

    private val askUser = Runnable {
        if (activeStart == null || calmOn || overlays.interventionShowing) return@Runnable
        overlays.showIntervention(
            CityNumbers.minutesToNextRuin(this),
            { answerLeave() },
            { answerCalm() },
            { answerSnooze() }
        )
    }

    // System UI no longer ends the visit, so a locked phone would leave the interval open: end it here.
    private val screenOff = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != Intent.ACTION_SCREEN_OFF) return
            calmOn = false
            exitReels()
        }
    }
    private var screenOffRegistered = false

    /** Another app (or our own) took the screen: the visit is over unless Instagram comes straight back. */
    private val leaveSoon = Runnable {
        exitReels()
        entry.onScreen(Screen.OTHER_APP, calmOn)
        calmOn = false
        // The banner would stay on top of whatever app is open now.
        overlays.hideDebug()
        lastScreenShown = null
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Reels events",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply { description = "Alerts when Instagram Reels is opened" }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)

        if (!screenOffRegistered) {
            ContextCompat.registerReceiver(
                this,
                screenOff,
                IntentFilter(Intent.ACTION_SCREEN_OFF),
                ContextCompat.RECEIVER_NOT_EXPORTED
            )
            screenOffRegistered = true
        }

        // Resume an interval that was still open when the service last stopped.
        activeStart = ReelsEventStore.openSession(this)?.start
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val packageName = event.packageName?.toString() ?: return

        if (packageName != INSTAGRAM_PACKAGE) {
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) onOtherWindowChanged()
            return
        }

        handler.removeCallbacks(leaveSoon)

        if (isClipsTabClick(event)) {
            entry.onScreen(Screen.REELS_TAB, calmOn)
            showScreen(Detected(Screen.REELS_TAB, CLIPS_TAB_ID), null, event.className)
            enterReels("Reels tab pressed")
            return
        }

        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED
        ) {
            return
        }

        val root = rootInActiveWindow ?: return
        // A dialog or another app's window can be the active one: it says nothing about the screen below.
        if (root.packageName?.toString() != INSTAGRAM_PACKAGE) return

        val detected = screenOf(root)
        val screen = detected?.screen
        // Exactly one author visible: mid-swipe there are two, and then the reel is not known yet.
        // shortcut: two reels in a row by one author look like one; use the pager position if that matters.
        val reel = if (screen == Screen.DM_REEL_VIEWER) {
            visibleNodes(root, REEL_AUTHOR_ID).singleOrNull()?.text?.toString()
        } else {
            null
        }
        // Only for the toast: comments say nothing about whether the time counts.
        val comments = commentComposerId(root)
        logScreen(root, screen, reel, comments)
        showScreen(detected, comments, event.className)
        if (screen == null) return

        when (entry.onScreen(screen, calmOn, reel)) {
            Verdict.NOT_COUNTED -> exitReels()
            Verdict.COUNT, Verdict.COVER -> enterReels("Reels screen open")
        }
    }

    /**
     * A window that is not Instagram changed. The launcher and other background windows send these while Instagram
     * is still on screen, so the decision uses the active window, not the event's package. A visit ends only after
     * [LEAVE_AFTER_MS] without Instagram coming back (a toast or a dialog must not split it).
     */
    private fun onOtherWindowChanged() {
        val active = rootInActiveWindow?.packageName?.toString()
        if (active == INSTAGRAM_PACKAGE) return
        if (active != null && VisitWindowRules.isOverlay(
                active,
                this.packageName,
                overlays.interventionShowing || overlays.calmShowing || overlays.debugShowing,
                keyboardPackage()
            )
        ) {
            return
        }
        Log.d(TAG, "window left: $active")
        // Leaving Instagram is a screen change too: say which app took the screen.
        showScreen(Detected(Screen.OTHER_APP, active), null, null)
        handler.postDelayed(leaveSoon, LEAVE_AFTER_MS)
    }

    /** null = not recognised (share sheet, a dialog, loading): keep things as they are. */
    private fun screenOf(root: AccessibilityNodeInfo): Detected? {
        if (isTabSelected(root, CLIPS_TAB_ID)) return Detected(Screen.REELS_TAB, CLIPS_TAB_ID)

        val inViewer = entry.screen == Screen.DM_REEL_VIEWER
        if (visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()) {
            // One viewer for the Reels tab, a reel tapped on the feed and a reel opened from a DM.
            val fromDm = inViewer || entry.screen == Screen.DM_THREAD || isTabSelected(root, DIRECT_TAB_ID)
            return Detected(if (fromDm) Screen.DM_REEL_VIEWER else Screen.REELS_VIEWER, REEL_VIEWER_ID)
        }
        if (visibleNodes(root, DM_COMPOSER_ID).isNotEmpty()) return Detected(Screen.DM_THREAD, DM_COMPOSER_ID)
        val tab = TAB_SCREENS.keys.firstOrNull { isTabSelected(root, it) }
        if (tab != null) return Detected(TAB_SCREENS.getValue(tab), tab)
        // The viewer is gone, so the user went back to the conversation.
        if (inViewer) return Detected(Screen.DM_THREAD, null)
        return null
    }

    /**
     * The comments sheet has its own composer; the feed's comment button is not editable.
     * shortcut: the first editable node whose id says "comment" is the composer, until the real id is known.
     * The sheet is a change of screen for the user but not for the rules above, so this only feeds the toast.
     */
    private fun commentComposerId(root: AccessibilityNodeInfo): String? {
        // The tree walk is the expensive part: a few times a second is plenty for a toast.
        val now = SystemClock.elapsedRealtime()
        if (now - lastCommentCheckAt < COMMENT_CHECK_EVERY_MS) return lastCommentId
        lastCommentCheckAt = now
        val pending = ArrayDeque<AccessibilityNodeInfo>()
        pending.add(root)
        var seen = 0
        lastCommentId = null
        while (pending.isNotEmpty() && seen < MAX_COMMENT_NODES) {
            val node = pending.removeLast()
            seen++
            val id = node.viewIdResourceName.orEmpty()
            if (node.isVisibleToUser && node.isEditable && id.contains("comment", ignoreCase = true)) {
                lastCommentId = id
                break
            }
            for (i in node.childCount - 1 downTo 0) node.getChild(i)?.let { pending.add(it) }
        }
        return lastCommentId
    }

    private fun visibleNodes(root: AccessibilityNodeInfo, viewId: String): List<AccessibilityNodeInfo> =
        root.findAccessibilityNodeInfosByViewId(viewId).orEmpty().filter { it.isVisibleToUser }

    /** For `adb logcat -s InstagramInterceptor`: which screen was seen and which of our ids are on it. No texts. */
    private fun logScreen(root: AccessibilityNodeInfo, screen: Screen?, reel: String?, comments: String?) {
        val ids = (listOf(CLIPS_TAB_ID, DIRECT_TAB_ID, REEL_VIEWER_ID, REEL_AUTHOR_ID, DM_COMPOSER_ID))
            .filter { visibleNodes(root, it).isNotEmpty() }
            .joinToString { it.substringAfter('/') }
        val line = "screen=$screen reel=${reel?.hashCode()} comments=${comments?.substringAfter('/')} ids=$ids"
        if (line == lastLoggedScreen) return
        lastLoggedScreen = line
        Log.d(TAG, line)
    }

    /**
     * Debug aid: the detected screen and the Instagram id that proved it (the Activity when nothing matched, i.e.
     * `unknown`), drawn as our own banner. Not a Toast: Android blocks Toasts above a per-app quota.
     * The comments sheet is shown as `comments`; it does not change the rules above.
     */
    private fun showScreen(detected: Detected?, comments: String?, activity: CharSequence?) {
        val name = when {
            comments != null -> "comments"
            detected != null -> detected.screen.name.lowercase()
            else -> "unknown"
        }
        // Resource name only: the full id does not fit on one line. logcat has the full `com.instagram.android:id/…`.
        val internal = (comments ?: detected?.signature ?: activity?.toString())?.substringAfterLast('/')
        val text = if (internal.isNullOrEmpty()) name else "$name\n$internal"
        if (text == lastScreenShown) return
        lastScreenShown = text
        overlays.showDebug(text)
    }

    private fun keyboardPackage(): String? =
        Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')

    private fun enterReels(reason: String) {
        if (System.currentTimeMillis() < ignoreReelsUntil) return
        if (calmOn) {
            // Calm mode: Reels are covered and no time is recorded.
            if (!overlays.calmShowing) overlays.showCalm({ goToMessages() }, { leaveInstagram() })
            return
        }
        if (activeStart != null) return
        val now = System.currentTimeMillis()
        activeStart = now
        ReelsEventStore.start(this, now)
        handler.postDelayed(askUser, INTERVENTION_AFTER_MS)
        notifyReelsDetected(reason)
    }

    private fun exitReels() {
        handler.removeCallbacks(askUser)
        handler.removeCallbacks(leaveSoon)
        overlays.hideIntervention()
        overlays.hideCalm()
        closeSession()
    }

    private fun closeSession() {
        if (activeStart == null) return
        activeStart = null
        ReelsEventStore.closeOpen(this, System.currentTimeMillis())
        Log.d(TAG, "Reels session closed")
    }

    /** "Gata, ies": remember the decision and send the user home. */
    private fun answerLeave() {
        DecisionStore.add(this, DECISION_LEAVE)
        // Instagram may still report Reels for a moment while it goes away: do not start a new visit.
        ignoreReelsUntil = System.currentTimeMillis() + LEAVE_GRACE_MS
        exitReels()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    /** "Mod calm": the visit ends, Reels are covered until the user leaves Instagram. */
    private fun answerCalm() {
        DecisionStore.add(this, DECISION_CALM)
        calmOn = true
        handler.removeCallbacks(askUser)
        overlays.hideIntervention()
        closeSession()
        overlays.showCalm({ goToMessages() }, { leaveInstagram() })
    }

    /** "Mai stau 10 min": ask once more later if the visit goes on. */
    private fun answerSnooze() {
        overlays.hideIntervention()
        handler.postDelayed(askUser, SNOOZE_MS)
    }

    /** "Du-mă la mesaje": press Instagram's messages tab (the calm screen goes away when Reels are left). */
    private fun goToMessages() {
        // A tab hidden behind the reel viewer would take the click and change nothing: go back instead.
        var node = rootInActiveWindow?.let { visibleNodes(it, DIRECT_TAB_ID).firstOrNull() }
        while (node != null && !node.isClickable) node = node.parent
        val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true
        if (!clicked) performGlobalAction(GLOBAL_ACTION_BACK)
    }

    /** "Ies din Instagram": calm ends and the user goes home. */
    private fun leaveInstagram() {
        calmOn = false
        overlays.hideCalm()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    private fun isClipsTabClick(event: AccessibilityEvent): Boolean {
        if (event.eventType != AccessibilityEvent.TYPE_VIEW_CLICKED) return false
        val source = event.source ?: return false
        return source.viewIdResourceName == CLIPS_TAB_ID ||
            source.parent?.viewIdResourceName == CLIPS_TAB_ID
    }

    private fun isTabSelected(root: AccessibilityNodeInfo, viewId: String): Boolean {
        // Instagram puts `selected` on the tab's icon child, not on the tab itself.
        val tabs = root.findAccessibilityNodeInfosByViewId(viewId)
        return !tabs.isNullOrEmpty() && tabs.any { it.isSelected || it.hasSelectedChild() }
    }

    private fun AccessibilityNodeInfo.hasSelectedChild(): Boolean {
        for (i in 0 until childCount) {
            val child = getChild(i) ?: continue
            if (child.isSelected || child.hasSelectedChild()) return true
        }
        return false
    }

    private fun notifyReelsDetected(reason: String) {
        val now = SystemClock.elapsedRealtime()
        if (now - lastNotifiedAt < NOTIFY_COOLDOWN_MS) return
        lastNotifiedAt = now

        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            Log.w(TAG, "$reason, but notifications are not allowed")
            return
        }

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Reels detected")
            .setContentText("Instagram Reels is open")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification)
        Log.d(TAG, "Reels detected: $reason")
    }

    override fun onUnbind(intent: Intent?): Boolean {
        calmOn = false
        unregisterScreenOff()
        exitReels()
        overlays.hideDebug()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        calmOn = false
        overlays.hideDebug()
        unregisterScreenOff()
        handler.removeCallbacks(leaveSoon)
        exitReels()
        super.onDestroy()
    }

    private fun unregisterScreenOff() {
        if (!screenOffRegistered) return
        screenOffRegistered = false
        unregisterReceiver(screenOff)
    }

    override fun onInterrupt() = Unit

    companion object {
        private const val TAG = "InstagramInterceptor"
        private const val INSTAGRAM_PACKAGE = "com.instagram.android"
        private const val CLIPS_TAB_ID = "$INSTAGRAM_PACKAGE:id/clips_tab"
        private const val CHANNEL_ID = "reels_events"
        private const val NOTIFICATION_ID = 1
        private const val NOTIFY_COOLDOWN_MS = 1000L
        private const val DIRECT_TAB_ID = "$INSTAGRAM_PACKAGE:id/direct_tab"
        // TODO: not verified on every Instagram version (ARCHITECTURE §7: check with `adb shell uiautomator dump`).
        private const val REEL_VIEWER_ID = "$INSTAGRAM_PACKAGE:id/clips_viewer_view_pager"
        private const val REEL_AUTHOR_ID = "$INSTAGRAM_PACKAGE:id/clips_author_username"
        private const val DM_COMPOSER_ID = "$INSTAGRAM_PACKAGE:id/row_thread_composer_edittext"

        private const val DECISION_LEAVE = "leave"
        private const val DECISION_CALM = "calm"
        private const val INTERVENTION_AFTER_MS = 20_000L // demo: ask after 20 s on Reels (ARCHITECTURE §7 says 75 s)
        private const val SNOOZE_MS = 10 * 60_000L
        private const val LEAVE_AFTER_MS = 1_500L
        private const val LEAVE_GRACE_MS = 2_000L
        private const val MAX_COMMENT_NODES = 600
        private const val COMMENT_CHECK_EVERY_MS = 300L

        private val TAB_SCREENS = mapOf(
            "$INSTAGRAM_PACKAGE:id/feed_tab" to Screen.FEED,
            "$INSTAGRAM_PACKAGE:id/search_tab" to Screen.SEARCH,
            "$INSTAGRAM_PACKAGE:id/direct_tab" to Screen.DM_LIST,
            "$INSTAGRAM_PACKAGE:id/profile_tab" to Screen.PROFILE
        )
    }
}
