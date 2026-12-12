package com.example.testaccessibilitycurrentscreen

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.PackageManager
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/**
 * Records how long the user stays in Instagram Reels. It never closes or navigates Instagram.
 * Non-Instagram foreground changes are needed only to detect when the Reels session ends.
 */
class InstagramInterceptorService : AccessibilityService() {

    private var activeStart: Long? = null
    private var lastNotifiedAt = 0L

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
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) exitReels()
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
        if (activeStart != null) return
        val now = System.currentTimeMillis()
        activeStart = now
        ReelsEventStore.start(this, now)
        notifyReelsDetected(reason)
    }

    private fun exitReels() {
        if (activeStart == null) return
        activeStart = null
        ReelsEventStore.closeOpen(this, System.currentTimeMillis())
        Log.d(TAG, "Reels session closed")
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
        exitReels()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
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

        private val OTHER_TAB_IDS = listOf("feed_tab", "direct_tab", "search_tab", "profile_tab")
            .map { "$INSTAGRAM_PACKAGE:id/$it" }
    }
}
