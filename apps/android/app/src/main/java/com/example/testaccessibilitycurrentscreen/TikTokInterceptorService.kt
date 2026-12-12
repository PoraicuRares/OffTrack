package com.example.testaccessibilitycurrentscreen

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * The same "Ai terminat?" behaviour as [InstagramInterceptorService], for TikTok: time in the app is recorded as a
 * short-video session, after [INTERVENTION_AFTER_MS] in one visit the card asks once, "Gata, ies" goes home,
 * "Mod calm" covers TikTok until the user leaves it, "Mai stau 10 min" asks again later.
 * A separate service on purpose: the Instagram one is not touched.
 *
 * shortcut: any screen of TikTok counts (its view ids are obfuscated), not only the For You feed; narrow it
 * once the feed can be recognised on a real device.
 */
class TikTokInterceptorService : AccessibilityService() {

    private var activeStart: Long? = null
    private var calmOn = false
    private var ignoreUntil = 0L
    private var lastLoggedPackage: String? = null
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
        val channel = NotificationChannel(CHANNEL_ID, "Reels events", NotificationManager.IMPORTANCE_DEFAULT)
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        Log.d(TAG, "Service connected")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val packageName = event.packageName?.toString() ?: return
        if (packageName != lastLoggedPackage) {
            lastLoggedPackage = packageName
            Log.d(TAG, "Foreground package: $packageName")
        }

        if (!isTikTok(packageName)) {
            // Our own overlays are windows of this package: they must not look like leaving TikTok.
            if (packageName == this.packageName && (overlays.interventionShowing || overlays.calmShowing)) return
            // The keyboard opens over TikTok: typing a comment is not leaving it.
            if (packageName == keyboardPackage()) return
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                exitVideos()
                // The status bar and notification shade are not "leaving TikTok".
                if (packageName != SYSTEM_UI_PACKAGE) calmOn = false
            }
            return
        }

        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED
        ) {
            return
        }
        // A dialog or another app's window can be the active one: it says nothing about TikTok.
        val activePackage = rootInActiveWindow?.packageName?.toString()
        if (activePackage != null && !isTikTok(activePackage)) return
        enterVideos()
    }

    private fun enterVideos() {
        if (System.currentTimeMillis() < ignoreUntil) return
        if (calmOn) {
            // Calm mode: TikTok is covered and no time is recorded.
            if (!overlays.calmShowing) overlays.showCalm({ goToMessages() }, { leaveTikTok() }, "TikTok")
            return
        }
        if (activeStart != null) return
        val now = System.currentTimeMillis()
        activeStart = now
        ReelsEventStore.start(this, now)
        handler.postDelayed(askUser, INTERVENTION_AFTER_MS)
        Log.d(TAG, "TikTok session started")
        notifyDetected()
    }

    private fun notifyDetected() {
        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            Log.w(TAG, "TikTok detected, but notifications are not allowed")
            return
        }
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Reels detected")
            .setContentText("TikTok is open")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification)
    }

    private fun exitVideos() {
        handler.removeCallbacks(askUser)
        overlays.hideIntervention()
        overlays.hideCalm()
        closeSession()
    }

    private fun closeSession() {
        if (activeStart == null) return
        activeStart = null
        ReelsEventStore.closeOpen(this, System.currentTimeMillis())
        Log.d(TAG, "TikTok session closed")
    }

    /** "Gata, ies": remember the decision and send the user home. */
    private fun answerLeave() {
        DecisionStore.add(this, DECISION_LEAVE)
        // TikTok may still report events for a moment while it goes away: do not start a new visit.
        ignoreUntil = System.currentTimeMillis() + LEAVE_GRACE_MS
        exitVideos()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    /** "Mod calm": the visit ends, TikTok is covered until the user leaves it. */
    private fun answerCalm() {
        DecisionStore.add(this, DECISION_CALM)
        calmOn = true
        handler.removeCallbacks(askUser)
        overlays.hideIntervention()
        closeSession()
        overlays.showCalm({ goToMessages() }, { leaveTikTok() }, "TikTok")
    }

    /** "Mai stau 10 min": ask once more later if the visit goes on. */
    private fun answerSnooze() {
        overlays.hideIntervention()
        handler.postDelayed(askUser, SNOOZE_MS)
    }

    /** "Du-mă la mesaje": press TikTok's Inbox tab; if it is not found, go back. */
    private fun goToMessages() {
        val root = rootInActiveWindow
        var node: AccessibilityNodeInfo? = INBOX_LABELS.firstNotNullOfOrNull { label ->
            root?.findAccessibilityNodeInfosByText(label)?.firstOrNull { it.isVisibleToUser }
        }
        while (node != null && !node.isClickable) node = node.parent
        val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true
        if (!clicked) performGlobalAction(GLOBAL_ACTION_BACK)
    }

    /** "Ies din TikTok": calm ends and the user goes home. */
    private fun leaveTikTok() {
        calmOn = false
        overlays.hideCalm()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    // Prefixes, because the package differs between builds (global, Asia, Lite).
    private fun isTikTok(packageName: String) =
        TIKTOK_PREFIXES.any { packageName.startsWith(it) } || packageName.contains("tiktok", ignoreCase = true)

    private fun keyboardPackage(): String? =
        Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')

    override fun onUnbind(intent: Intent?): Boolean {
        calmOn = false
        exitVideos()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        calmOn = false
        exitVideos()
        super.onDestroy()
    }

    override fun onInterrupt() = Unit

    private companion object {
        const val TAG = "TikTokInterceptor"
        const val CHANNEL_ID = "reels_events"
        const val NOTIFICATION_ID = 2
        val TIKTOK_PREFIXES = listOf("com.zhiliaoapp.musically", "com.ss.android.ugc.trill")
        const val SYSTEM_UI_PACKAGE = "com.android.systemui"
        // TODO: not verified on a real device; the tab label depends on the phone's language.
        val INBOX_LABELS = listOf("Inbox", "Mesaje", "Messages")
        const val DECISION_LEAVE = "leave"
        const val DECISION_CALM = "calm"
        const val INTERVENTION_AFTER_MS = 75_000L // same as Instagram
        const val SNOOZE_MS = 10 * 60_000L
        const val LEAVE_GRACE_MS = 2_000L
    }
}
