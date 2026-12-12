package com.watermelonwere.offtrack

import android.accessibilityservice.AccessibilityService
import android.app.Notification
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
 * After [INTERVENTION_AFTER_MS] in one visit ([FEED_INTERVENTION_AFTER_MS] while it is only the feed) it asks
 * "Ai terminat?" once; "Gata, ies" sends the user home, "Mod calm" opens the app to pick how long the guard
 * ([GuardStore]) runs. What counts, and the warning on the way out of messages, is decided by
 * [ReelsEntryClassifier].
 */
class InstagramInterceptorService : AccessibilityService() {

    private var activeStart: Long? = null
    /** Uptime at which the first card of the visit is due; null once it came up. */
    private var askAt: Long? = null
    /** "Mai stau 10 min" holds until then (uptime), even when the user leaves Reels and comes back. */
    private var snoozedUntil = 0L
    private var lastNotifiedAt = 0L
    private var ignoreReelsUntil = 0L
    private val entry = ReelsEntryClassifier()
    private var lastLoggedScreen: String? = null
    private var lastTransition: String? = null
    private var lastScreenShown: String? = null
    private var lastWindowClass: CharSequence? = null
    private var checkPending = false
    private val handler = Handler(Looper.getMainLooper())
    private val overlays by lazy { Overlays(this) }
    private val guard by lazy { GuardStore.of(this) }

    /** The blocker may sit over a still screen that sends no events: look at the clock ourselves. */
    private val guardTick = Runnable { onGuardTick() }

    /** A recognised screen and the Instagram id (or app) that proved it; shown in the debug toast. */
    private data class Detected(val screen: Screen, val signature: String?)

    /** No event may follow an unrecognised screen, so look again when its grace time is over. */
    private val recheckUnknown = Runnable { onInstagramScreen() }

    private val askUser = Runnable {
        askAt = null
        if (activeStart == null || guard.until(System.currentTimeMillis()) > 0 || overlays.interventionShowing) {
            return@Runnable
        }
        overlays.showIntervention(
            CityNumbers.minutesToNextRuin(this),
            { answerLeave() },
            { chooseGuardTime() },
            { answerSnooze() }
        )
    }

    // System UI no longer ends the visit, so a locked phone would leave the interval open: end it here.
    private val screenOff = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != Intent.ACTION_SCREEN_OFF) return
            entry.stopCounting()
            handler.removeCallbacks(recheckUnknown)
            exitReels()
        }
    }
    private var screenOffRegistered = false

    /** Another app (or our own) took the screen: the visit is over unless Instagram comes straight back. */
    private val leaveSoon = Runnable {
        exitReels()
        entry.onScreen(Screen.OTHER_APP, guard.until(System.currentTimeMillis()) > 0)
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

        // An interval left open by a stopped service has no known end: close it with zero length.
        ReelsEventStore.openSession(this)?.let { ReelsEventStore.closeOpen(this, it.start) }
        GuardStore.settle(this)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val packageName = event.packageName?.toString() ?: return

        if (packageName != INSTAGRAM_PACKAGE) {
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) onOtherWindowChanged()
            return
        }

        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
            event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED &&
            event.eventType != AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED
        ) {
            return
        }

        if (event.eventType == AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED) {
            // Only the channel is read, never the text. Toasts have no Notification attached.
            val channel = (event.parcelableData as? Notification)?.channelId
            if (channel?.startsWith(DM_CHANNEL_PREFIX) == true) entry.onDmNotification(SystemClock.elapsedRealtime())
            return
        }

        // Only helps while this service still gets events; a stopped one is revived by the app or by a reboot.
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) AccessibilitySelfHeal.heal(this)

        lastWindowClass = event.className
        // Instagram sends events faster than the tree can be read: one check per burst, or the service falls
        // seconds behind and nothing gets drawn in time.
        if (checkPending) return
        checkPending = true
        handler.postDelayed(checkScreen, CHECK_DELAY_MS)
    }

    private val checkScreen = Runnable {
        checkPending = false
        onInstagramScreen()
    }

    private fun onInstagramScreen() {
        val root = rootInActiveWindow ?: return
        // A dialog or another app's window can be the active one: it says nothing about the screen below.
        if (root.packageName?.toString() != INSTAGRAM_PACKAGE) return
        // Only now: late events from an Instagram that is already gone must not cancel the leave.
        handler.removeCallbacks(leaveSoon)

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
        showScreen(detected, comments, lastWindowClass)

        val previous = entry.screen
        val guardUntil = guard.until(System.currentTimeMillis())
        val guardOn = guardUntil > 0
        if (!guardOn) GuardStore.settle(this)
        watchGuard(guardUntil)
        val now = SystemClock.elapsedRealtime()
        val dmVisible = screen == null && DM_ONLY_IDS.any { visibleNodes(root, it).isNotEmpty() }
        // The only screen without a signature is the conversation assumed after a DM reel.
        val guessed = detected != null && detected.signature == null
        val verdict = entry.onScreen(screen, guardOn, reel, now, guessed, dmVisible)
        handler.removeCallbacks(recheckUnknown)
        entry.unknownDeadline?.let { handler.postDelayed(recheckUnknown, it - now) }
        if (verdict == null) return
        val transition = "$previous -> ${entry.screen} cameFromDm=${entry.cameFromDm} guardOn=$guardOn verdict=$verdict"
        if (transition != lastTransition) {
            // The step after a warning repeats the screen with COUNT: logged once too.
            lastTransition = transition
            Log.d(TAG, transition)
        }
        when (verdict) {
            Verdict.NOT_COUNTED -> exitReels()
            Verdict.WARN_THEN_COUNT -> {
                overlays.hideGuard()
                overlays.showWarning()
                enterReels("Left messages")
            }
            Verdict.COUNT -> {
                overlays.hideGuard()
                enterReels("Reels screen open")
            }
            Verdict.COVER -> cover(guardUntil)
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
                overlays.interventionShowing || overlays.guardShowing || overlays.warningShowing ||
                    overlays.debugShowing,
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
        if (isTabSelected(root, CLIPS_TAB_ID)) {
            // The tab stays selected on a creator's profile and behind sheets: without the viewer it is not Reels.
            val viewer = visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()
            return Detected(if (viewer) Screen.REELS_TAB else Screen.OTHER_TAB, CLIPS_TAB_ID)
        }

        val inViewer = entry.screen == Screen.DM_REEL_VIEWER
        if (visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()) {
            // One viewer for the Reels tab, a reel tapped on the feed and a reel opened from a DM.
            val fromDm = inViewer || entry.screen == Screen.DM_THREAD || entry.screen == Screen.DM_LIST ||
                isTabSelected(root, DIRECT_TAB_ID)
            return Detected(if (fromDm) Screen.DM_REEL_VIEWER else Screen.REELS_VIEWER, REEL_VIEWER_ID)
        }
        if (visibleNodes(root, DM_COMPOSER_ID).isNotEmpty()) return Detected(Screen.DM_THREAD, DM_COMPOSER_ID)
        val tab = TAB_SCREENS.keys.firstOrNull { isTabSelected(root, it) }
        if (tab != null) return Detected(TAB_SCREENS.getValue(tab), tab)
        // The viewer is gone, so the user went back to the conversation.
        if (inViewer) return Detected(Screen.DM_THREAD, null)
        // After a notification, Home can expose only the feed header while the selected tab is unavailable.
        if (visibleNodes(root, FEED_ACTION_BAR_ID).isNotEmpty()) return Detected(Screen.FEED, FEED_ACTION_BAR_ID)
        return null
    }

    /** The comments sheet keeps a Reels visit open, so this only feeds the debug banner. */
    private fun commentComposerId(root: AccessibilityNodeInfo): String? =
        COMMENT_COMPOSER_ID.takeIf { visibleNodes(root, it).isNotEmpty() }

    private fun visibleNodes(root: AccessibilityNodeInfo, viewId: String): List<AccessibilityNodeInfo> =
        root.findAccessibilityNodeInfosByViewId(viewId).orEmpty().filter { it.isVisibleToUser }

    /** For `adb logcat -s InstagramInterceptor`: which screen was seen and which of our ids are on it. No texts. */
    private fun logScreen(root: AccessibilityNodeInfo, screen: Screen?, reel: String?, comments: String?) {
        val line = "screen=$screen reel=${reel?.hashCode()} comments=${comments != null}"
        if (line == lastLoggedScreen) return
        lastLoggedScreen = line
        // The lookups cost a call into Instagram each: only when the line changed.
        val ids = (listOf(CLIPS_TAB_ID, DIRECT_TAB_ID, REEL_VIEWER_ID, REEL_AUTHOR_ID, DM_COMPOSER_ID))
            .filter { visibleNodes(root, it).isNotEmpty() }
            .joinToString { it.substringAfter('/') }
        Log.d(TAG, "$line ids=$ids")
    }

    /**
     * Debug aid: the detected screen and the Instagram id that proved it (the Activity when nothing matched, i.e.
     * `unknown`), drawn as our own banner. Not a Toast: Android blocks Toasts above a per-app quota.
     * The comments sheet is shown as `comments`; it does not change the rules above.
     */
    private fun showScreen(detected: Detected?, comments: String?, activity: CharSequence?) {
        if (!SHOW_SCREEN_DEBUG) return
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
        val onFeed = entry.screen == Screen.FEED
        val delay = if (onFeed) FEED_INTERVENTION_AFTER_MS else INTERVENTION_AFTER_MS
        val due = maxOf(SystemClock.uptimeMillis() + delay, snoozedUntil)
        if (activeStart != null) {
            // From the feed into Reels: ask sooner.
            if (askAt?.let { due < it } == true) askLater(due)
            return
        }
        val now = System.currentTimeMillis()
        activeStart = now
        ReelsEventStore.start(this, now)
        askLater(due)
        if (!onFeed) notifyReelsDetected(reason)
    }

    private fun askLater(due: Long) {
        handler.removeCallbacks(askUser)
        askAt = due
        handler.postAtTime(askUser, due)
    }

    private fun exitReels() {
        handler.removeCallbacks(askUser)
        overlays.hideWarning()
        overlays.hideIntervention()
        overlays.hideGuard()
        closeSession()
    }

    /** Guarded screen: the blocker goes over it and no time is recorded. */
    private fun cover(until: Long) {
        if (System.currentTimeMillis() < ignoreReelsUntil) return
        handler.removeCallbacks(askUser)
        overlays.hideWarning()
        overlays.hideIntervention()
        closeSession()
        overlays.showGuard(GuardStore.blockedText(until)) { goToMessages() }
    }

    private fun watchGuard(until: Long) {
        handler.removeCallbacks(guardTick)
        if (until > 0) {
            handler.postDelayed(guardTick, (until - System.currentTimeMillis()).coerceIn(0, GUARD_TICK_MS))
        }
    }

    private fun onGuardTick() {
        val until = guard.until(System.currentTimeMillis())
        if (until > 0) {
            watchGuard(until)
            return
        }
        GuardStore.settle(this)
        overlays.hideGuard()
        onInstagramScreen()
    }

    private fun closeSession() {
        if (activeStart == null) return
        activeStart = null
        askAt = null
        ReelsEventStore.closeOpen(this, System.currentTimeMillis())
        Log.d(TAG, "Reels session closed")
    }

    /** "Gata, ies": remember the decision and send the user home. */
    private fun answerLeave() {
        DecisionStore.add(this, DECISION_LEAVE)
        // Instagram may still report Reels for a moment while it goes away: do not start a new visit.
        ignoreReelsUntil = System.currentTimeMillis() + LEAVE_GRACE_MS
        entry.stopCounting()
        exitReels()
        performGlobalAction(GLOBAL_ACTION_HOME)
    }

    /** "Mod calm": leave Instagram for our app, where the user picks how long the guard runs. */
    private fun chooseGuardTime() {
        ignoreReelsUntil = System.currentTimeMillis() + LEAVE_GRACE_MS
        entry.stopCounting()
        // Our own window counts as an overlay while the debug banner shows, so end the visit here.
        leaveSoon.run()
        startActivity(
            Intent(this, MainActivity::class.java)
                .addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
                )
                .putExtra(MainActivity.EXTRA_OPEN_GUARD, true)
        )
    }

    /** "Mai stau 10 min": ask once more later if the visit goes on. */
    private fun answerSnooze() {
        overlays.hideIntervention()
        snoozedUntil = SystemClock.uptimeMillis() + SNOOZE_MS
        askLater(snoozedUntil)
    }

    /** "Du-mă la mesaje": press Instagram's messages tab (the blocker goes away on the messages screens). */
    private fun goToMessages() {
        // A tab hidden behind the reel viewer would take the click and change nothing: go back instead.
        var node = rootInActiveWindow?.let { visibleNodes(it, DIRECT_TAB_ID).firstOrNull() }
        while (node != null && !node.isClickable) node = node.parent
        val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true
        if (!clicked) performGlobalAction(GLOBAL_ACTION_BACK)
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
        unregisterScreenOff()
        handler.removeCallbacks(checkScreen)
        handler.removeCallbacks(recheckUnknown)
        handler.removeCallbacks(guardTick)
        handler.removeCallbacks(leaveSoon)
        exitReels()
        overlays.hideDebug()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        overlays.hideDebug()
        unregisterScreenOff()
        handler.removeCallbacks(checkScreen)
        handler.removeCallbacks(recheckUnknown)
        handler.removeCallbacks(guardTick)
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
        private const val FEED_ACTION_BAR_ID = "$INSTAGRAM_PACKAGE:id/main_feed_action_bar"

        // Seen on Instagram 458: ig_direct, ig_direct_requests, ig_direct_video_chat.
        private const val DM_CHANNEL_PREFIX = "ig_direct"
        // Besides the composer, which already names the screen.
        private val DM_ONLY_IDS = listOf(
            "$INSTAGRAM_PACKAGE:id/direct_thread_header",
            "$INSTAGRAM_PACKAGE:id/direct_inbox_action_bar"
        )

        private const val DECISION_LEAVE = "leave"
        private const val GUARD_TICK_MS = 10_000L
        private const val INTERVENTION_AFTER_MS = 10_000L // demo: ask after 10 s on Reels (ARCHITECTURE §7 says 75 s)
        private const val FEED_INTERVENTION_AFTER_MS = 30_000L // demo: the feed gets longer than Reels
        private const val SNOOZE_MS = 10 * 60_000L
        private const val LEAVE_AFTER_MS = 1_500L
        private const val LEAVE_GRACE_MS = 2_000L
        private const val COMMENT_COMPOSER_ID = "$INSTAGRAM_PACKAGE:id/layout_comment_thread_edittext_multiline"
        private const val CHECK_DELAY_MS = 100L
        /** The debug banner with the current screen; off for the demo, flip to true when tuning the screen rules. */
        private const val SHOW_SCREEN_DEBUG = false

        private val TAB_SCREENS = mapOf(
            "$INSTAGRAM_PACKAGE:id/feed_tab" to Screen.FEED,
            "$INSTAGRAM_PACKAGE:id/search_tab" to Screen.SEARCH,
            "$INSTAGRAM_PACKAGE:id/direct_tab" to Screen.DM_LIST,
            "$INSTAGRAM_PACKAGE:id/profile_tab" to Screen.PROFILE
        )
    }
}
