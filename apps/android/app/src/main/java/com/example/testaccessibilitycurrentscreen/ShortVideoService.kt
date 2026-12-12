package com.example.testaccessibilitycurrentscreen

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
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
 * Same behaviour as [InstagramInterceptorService] and [TikTokInterceptorService], for apps where short videos are
 * only one screen (Facebook Reels, YouTube Shorts): a visit starts when [isShortVideo] sees that screen and ends when
 * it is gone for [LEAVE_AFTER_MS] or the app is left. After [INTERVENTION_AFTER_MS] the "Ai terminat?" card appears once.
 */
abstract class ShortVideoService : AccessibilityService() {

    protected abstract val tag: String
    protected abstract val appName: String
    protected abstract val packagePrefixes: List<String>
    protected abstract val notificationId: Int
    protected abstract val messageLabels: List<String>

    /** Is the short-video screen showing? Called on a throttled subset of events. */
    protected abstract fun isShortVideo(root: AccessibilityNodeInfo): Boolean

    private var activeStart: Long? = null
    private var calmOn = false
    private var ignoreUntil = 0L
    private var lastCheckAt = 0L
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

    // The screen can look "not short video" for a moment mid-swipe: only end the visit if it stays that way.
    private val leaveSoon = Runnable { exitVideos() }

    override fun onServiceConnected() {
        super.onServiceConnected()
        val channel = NotificationChannel(CHANNEL_ID, "Reels events", NotificationManager.IMPORTANCE_DEFAULT)
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        Log.d(tag, "Service connected")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val packageName = event.packageName?.toString() ?: return
        if (packageName != lastLoggedPackage) {
            lastLoggedPackage = packageName
            Log.d(tag, "Foreground package: $packageName")
        }

        if (!isOurApp(packageName)) {
            // Our own overlays are windows of this package: they must not look like leaving the app.
            if (packageName == this.packageName && (overlays.interventionShowing || overlays.calmShowing)) return
            // The keyboard opens over the app: typing is not leaving it.
            if (packageName == keyboardPackage()) return
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                handler.removeCallbacks(leaveSoon)
                exitVideos()
                // The status bar and notification shade are not "leaving the app".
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
        // Video apps change their screen all the time: look at most a few times a second.
        val now = SystemClock.elapsedRealtime()
        if (now - lastCheckAt < CHECK_EVERY_MS) return
        lastCheckAt = now

        val root = rootInActiveWindow ?: return
        // A dialog or another app's window can be the active one: it says nothing about this app.
        if (!isOurApp(root.packageName?.toString().orEmpty())) return

        if (isShortVideo(root)) {
            handler.removeCallbacks(leaveSoon)
            enterVideos()
        } else if (activeStart != null || overlays.calmShowing) {
            handler.postDelayed(leaveSoon, LEAVE_AFTER_MS)
        }
    }

    private fun enterVideos() {
        if (System.currentTimeMillis() < ignoreUntil) return
        if (calmOn) {
            // Calm mode: the screen is covered and no time is recorded.
            if (!overlays.calmShowing) overlays.showCalm({ goToMessages() }, { leaveApp() }, appName)
            return
        }
        if (activeStart != null) return
        val now = System.currentTimeMillis()
        activeStart = now
        ReelsEventStore.start(this, now)
        handler.postDelayed(askUser, INTERVENTION_AFTER_MS)
        Log.d(tag, "Short-video session started")
        notifyDetected()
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
        Log.d(tag, "Short-video session closed")
    }

    private fun answerLeave() {
        DecisionStore.add(this, DECISION_LEAVE)
        ignoreUntil = System.currentTimeMillis() + LEAVE_GRACE_MS
        exitVideos()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    private fun answerCalm() {
        DecisionStore.add(this, DECISION_CALM)
        calmOn = true
        handler.removeCallbacks(askUser)
        overlays.hideIntervention()
        closeSession()
        overlays.showCalm({ goToMessages() }, { leaveApp() }, appName)
    }

    private fun answerSnooze() {
        overlays.hideIntervention()
        handler.postDelayed(askUser, SNOOZE_MS)
    }

    /** "Du-mă la mesaje": press the app's messages button if there is one, otherwise go back. */
    private fun goToMessages() {
        val root = rootInActiveWindow
        var node: AccessibilityNodeInfo? = messageLabels.firstNotNullOfOrNull { label ->
            root?.findAccessibilityNodeInfosByText(label)?.firstOrNull { it.isVisibleToUser }
        }
        while (node != null && !node.isClickable) node = node.parent
        val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true
        if (!clicked) performGlobalAction(GLOBAL_ACTION_BACK)
    }

    private fun leaveApp() {
        calmOn = false
        overlays.hideCalm()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    private fun notifyDetected() {
        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            Log.w(tag, "Short video detected, but notifications are not allowed")
            return
        }
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Reels detected")
            .setContentText("$appName is open on a short video")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(this).notify(notificationId, notification)
    }

    private fun isOurApp(packageName: String) = packagePrefixes.any { packageName.startsWith(it) }

    private fun keyboardPackage(): String? =
        Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')

    /** First visible node (depth-first, at most [MAX_NODES] looked at) that matches, or null. */
    protected fun findVisible(root: AccessibilityNodeInfo, matches: (AccessibilityNodeInfo) -> Boolean): AccessibilityNodeInfo? {
        val pending = ArrayDeque<AccessibilityNodeInfo>()
        pending.add(root)
        var seen = 0
        while (pending.isNotEmpty() && seen < MAX_NODES) {
            val node = pending.removeLast()
            seen++
            if (node.isVisibleToUser && matches(node)) return node
            for (i in node.childCount - 1 downTo 0) node.getChild(i)?.let { pending.add(it) }
        }
        return null
    }

    override fun onUnbind(intent: Intent?): Boolean {
        calmOn = false
        handler.removeCallbacks(leaveSoon)
        exitVideos()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        calmOn = false
        handler.removeCallbacks(leaveSoon)
        exitVideos()
        super.onDestroy()
    }

    override fun onInterrupt() = Unit

    private companion object {
        const val CHANNEL_ID = "reels_events"
        const val SYSTEM_UI_PACKAGE = "com.android.systemui"
        const val DECISION_LEAVE = "leave"
        const val DECISION_CALM = "calm"
        const val INTERVENTION_AFTER_MS = 75_000L // same as Instagram
        const val SNOOZE_MS = 10 * 60_000L
        const val LEAVE_GRACE_MS = 2_000L
        const val LEAVE_AFTER_MS = 1_500L
        const val CHECK_EVERY_MS = 300L
        const val MAX_NODES = 1500
    }
}

/** Facebook Reels. shortcut: ids are not verified on a device; matches "reel" in a view id or the selected Reels tab. */
class FacebookReelsService : ShortVideoService() {
    override val tag = "FacebookReels"
    override val appName = "Facebook"
    override val packagePrefixes = listOf("com.facebook.katana", "com.facebook.lite")
    override val notificationId = 3
    override val messageLabels = listOf("Messenger", "Mesaje")

    override fun isShortVideo(root: AccessibilityNodeInfo): Boolean {
        val hit = findVisible(root) { node ->
            val id = node.viewIdResourceName.orEmpty().lowercase()
            id.contains("reel") ||
                (node.isSelected && node.contentDescription?.toString().orEmpty().startsWith("Reels", ignoreCase = true))
        }
        if (hit != null) Log.d(tag, "Short video: id=${hit.viewIdResourceName} desc=${hit.contentDescription}")
        return hit != null
    }
}

/** YouTube Shorts. shortcut: ids are not verified on a device; matches the Shorts player ids. */
class YouTubeShortsService : ShortVideoService() {
    override val tag = "YouTubeShorts"
    override val appName = "YouTube"
    override val packagePrefixes = listOf("com.google.android.youtube")
    override val notificationId = 4
    override val messageLabels = emptyList<String>()

    override fun isShortVideo(root: AccessibilityNodeInfo): Boolean {
        val hit = findVisible(root) { node ->
            val id = node.viewIdResourceName.orEmpty().lowercase()
            SHORTS_IDS.any { id.contains(it) }
        }
        if (hit != null) Log.d(tag, "Short video: id=${hit.viewIdResourceName}")
        return hit != null
    }

    private companion object {
        val SHORTS_IDS = listOf("reel_player", "reel_recycler", "reel_watch", "shorts_player")
    }
}
