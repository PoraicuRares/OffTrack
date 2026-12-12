package com.example.testaccessibilitycurrentscreen

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/**
 * Records how long the user stays in Instagram Reels. After [INTERVENTION_AFTER_MS] in one visit it asks
 * "Ai terminat?" once; "Gata, ies" sends the user home, "Mod calm" covers Reels until they leave Instagram.
 * Non-Instagram foreground changes are needed to detect when the Reels session (and calm mode) ends.
 */
class InstagramInterceptorService : AccessibilityService() {

    private var activeStart: Long? = null
    private var lastNotifiedAt = 0L
    private var calmOn = false
    private var ignoreReelsUntil = 0L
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

    override fun onServiceConnected() {
        super.onServiceConnected()
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Reels events",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply { description = "Alerts when Instagram Reels is opened" }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)

        // Resume an interval that was still open when the service last stopped.
        activeStart = ReelsEventStore.openSession(this)?.start
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val packageName = event.packageName?.toString() ?: return

        if (packageName != INSTAGRAM_PACKAGE) {
            // Our own overlays are windows of this package: they must not look like leaving Instagram.
            if (packageName == this.packageName && (overlays.interventionShowing || overlays.calmShowing)) return
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                exitReels()
                // The status bar and notification shade are not "leaving Instagram".
                if (packageName != SYSTEM_UI_PACKAGE) calmOn = false
            }
            return
        }

        if (isClipsTabClick(event)) {
            enterReels("Reels tab pressed")
            return
        }

        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
        ) {
            return
        }

        val root = rootInActiveWindow ?: return
        when {
            isTabSelected(root, CLIPS_TAB_ID) -> enterReels("Reels screen open")
            OTHER_TAB_IDS.any { isTabSelected(root, it) } -> exitReels()
        }
    }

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
        var node = rootInActiveWindow?.findAccessibilityNodeInfosByViewId(DIRECT_TAB_ID)?.firstOrNull()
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
        exitReels()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        calmOn = false
        exitReels()
        super.onDestroy()
    }

    override fun onInterrupt() = Unit

    companion object {
        private const val TAG = "InstagramInterceptor"
        private const val INSTAGRAM_PACKAGE = "com.instagram.android"
        private const val CLIPS_TAB_ID = "$INSTAGRAM_PACKAGE:id/clips_tab"
        private const val CHANNEL_ID = "reels_events"
        private const val NOTIFICATION_ID = 1
        private const val NOTIFY_COOLDOWN_MS = 1000L
        private const val SYSTEM_UI_PACKAGE = "com.android.systemui"
        private const val DIRECT_TAB_ID = "$INSTAGRAM_PACKAGE:id/direct_tab"
        private const val DECISION_LEAVE = "leave"
        private const val DECISION_CALM = "calm"
        private const val INTERVENTION_AFTER_MS = 75_000L // ARCHITECTURE §7: drift after 75 s on Reels
        private const val SNOOZE_MS = 10 * 60_000L
        private const val LEAVE_GRACE_MS = 2_000L

        private val OTHER_TAB_IDS = listOf("feed_tab", "direct_tab", "search_tab", "profile_tab")
            .map { "$INSTAGRAM_PACKAGE:id/$it" }
    }
}
