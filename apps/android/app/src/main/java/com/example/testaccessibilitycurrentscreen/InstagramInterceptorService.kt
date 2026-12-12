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
    private val handler = Handler(Looper.getMainLooper())
    private val overlays by lazy { Overlays(this) }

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

        val screen = screenOf(root)
        // Exactly one author visible: mid-swipe there are two, and then the reel is not known yet.
        // shortcut: two reels in a row by one author look like one; use the pager position if that matters.
        val reel = if (screen == Screen.DM_REEL_VIEWER) {
            visibleNodes(root, REEL_AUTHOR_ID).singleOrNull()?.text?.toString()
        } else {
            null
        }
        logScreen(root, screen, reel)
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
                overlays.interventionShowing || overlays.calmShowing,
                keyboardPackage()
            )
        ) {
            return
        }
        Log.d(TAG, "window left: $active")
        handler.postDelayed(leaveSoon, LEAVE_AFTER_MS)
    }

    /** null = not recognised (comments, share sheet, loading): keep things as they are. */
    private fun screenOf(root: AccessibilityNodeInfo): Screen? {
        if (isTabSelected(root, CLIPS_TAB_ID)) return Screen.REELS_TAB

        val inViewer = entry.screen == Screen.DM_REEL_VIEWER
        if (visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()) {
            // One viewer for the Reels tab, a reel tapped on the feed and a reel opened from a DM.
            val fromDm = inViewer || entry.screen == Screen.DM_THREAD || isTabSelected(root, DIRECT_TAB_ID)
            return if (fromDm) Screen.DM_REEL_VIEWER else Screen.REELS_VIEWER
        }
        return when {
            visibleNodes(root, DM_COMPOSER_ID).isNotEmpty() -> Screen.DM_THREAD
            OTHER_TAB_IDS.any { isTabSelected(root, it) } -> Screen.OTHER_TAB
            // The viewer is gone, so the user went back to the conversation.
            inViewer -> Screen.DM_THREAD
            else -> null
        }
    }

    private fun visibleNodes(root: AccessibilityNodeInfo, viewId: String): List<AccessibilityNodeInfo> =
        root.findAccessibilityNodeInfosByViewId(viewId).orEmpty().filter { it.isVisibleToUser }

    /** For `adb logcat -s InstagramInterceptor`: which screen was seen and which of our ids are on it. No texts. */
    private fun logScreen(root: AccessibilityNodeInfo, screen: Screen?, reel: String?) {
        val ids = (listOf(CLIPS_TAB_ID, DIRECT_TAB_ID, REEL_VIEWER_ID, REEL_AUTHOR_ID, DM_COMPOSER_ID))
            .filter { visibleNodes(root, it).isNotEmpty() }
            .joinToString { it.substringAfter('/') }
        val line = "screen=$screen reel=${reel?.hashCode()} ids=$ids"
        if (line == lastLoggedScreen) return
        lastLoggedScreen = line
        Log.d(TAG, line)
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
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        calmOn = false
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

        private val OTHER_TAB_IDS = listOf("feed_tab", "direct_tab", "search_tab", "profile_tab")
            .map { "$INSTAGRAM_PACKAGE:id/$it" }
    }
}
