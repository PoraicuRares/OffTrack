package com.watermelonwere.offtrack  // package of this file

import android.accessibilityservice.AccessibilityService  // import AccessibilityService
import android.app.Notification  // import Notification
import android.app.NotificationChannel  // import NotificationChannel
import android.app.NotificationManager  // import NotificationManager
import android.content.BroadcastReceiver  // import BroadcastReceiver
import android.content.Context  // import Context
import android.content.Intent  // import Intent
import android.content.IntentFilter  // import IntentFilter
import android.content.pm.PackageManager  // import PackageManager
import android.os.Handler  // import Handler
import android.os.Looper  // import Looper
import android.os.SystemClock  // import SystemClock
import android.provider.Settings  // import Settings
import android.util.Log  // import Log
import android.view.accessibility.AccessibilityEvent  // import AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo  // import AccessibilityNodeInfo
import androidx.core.app.NotificationCompat  // import NotificationCompat
import androidx.core.app.NotificationManagerCompat  // import NotificationManagerCompat
import androidx.core.content.ContextCompat  // import ContextCompat

/**
 * Records how long the user stays in Instagram Reels. One continuous visit is one interval: the volume panel,
 * the notification shade, the keyboard and our own card open over it without splitting it ([VisitWindowRules]);
 * another app, leaving Reels, or a locked phone ends it.
 * After [INTERVENTION_AFTER_MS] in one visit ([FEED_INTERVENTION_AFTER_MS] while it is only the feed) it asks
 * "Ai terminat?" once; "Gata, ies" sends the user home, "Mod calm" opens the app to pick how long the guard
 * ([GuardStore]) runs. What counts, and the warning on the way out of messages, is decided by
 * [ReelsEntryClassifier].
 */
class InstagramInterceptorService : AccessibilityService() {  // the accessibility service: watches Instagram and drives everything

    private var activeStart: Long? = null  // start of the current visit, null if none
    /** Uptime at which the first card of the visit is due; null once it came up. */
    private var askAt: Long? = null  // when the first card is due
    /** "Mai stau 10 min" holds until then (uptime), even when the user leaves Reels and comes back. */
    private var snoozedUntil = 0L  // no new question before this moment
    private var lastNotifiedAt = 0L  // last time a notification was posted
    private var ignoreReelsUntil = 0L  // Instagram events are ignored until then
    private val entry = ReelsEntryClassifier()  // rules that decide what counts
    private var lastLoggedScreen: String? = null  // last screen written to the log
    private var lastTransition: String? = null  // last state change written to the log
    private var lastScreenShown: String? = null  // last text in the debug banner
    private var lastWindowClass: CharSequence? = null  // class name of the latest Instagram window
    private var checkPending = false  // a screen check is already scheduled
    private val handler = Handler(Looper.getMainLooper())  // runs tasks on the main thread
    private val overlays by lazy { Overlays(this) }  // our overlay windows
    private val guard by lazy { GuardStore.of(this) }  // the calm-mode block state

    /** The blocker may sit over a still screen that sends no events: look at the clock ourselves. */
    private val guardTick = Runnable { onGuardTick() }  // task that checks whether calm mode ended

    /** A recognised screen and the Instagram id (or app) that proved it; shown in the debug toast. */
    private data class Detected(val screen: Screen, val signature: String?)  // a screen plus what proved it

    /** No event may follow an unrecognised screen, so look again when its grace time is over. */
    private val recheckUnknown = Runnable { onInstagramScreen() }  // task that re-checks an unknown screen

    private val askUser = Runnable {  // task that shows "Ai terminat?"
        askAt = null  // it is no longer pending
        if (activeStart == null || guard.until(System.currentTimeMillis()) > 0 || overlays.interventionShowing) {  // no visit, calm mode running or card already up
            return@Runnable  // then do nothing
        }  // end of: if (activeStart == null || guard.until(System
        overlays.showIntervention(  // show the card
            CityNumbers.minutesToNextRuin(this),  // minutes until a building falls
            { answerLeave() },  // action for "Gata, ies"
            { chooseGuardTime() },  // action for "Mod calm"
            { answerSnooze() }  // action for "Mai stau 10 min"
        )  // end of: overlays.showIntervention
    }  // end of: private val askUser = Runnable

    // System UI no longer ends the visit, so a locked phone would leave the interval open: end it here.
    private val screenOff = object : BroadcastReceiver() {  // listens for the screen turning off
        override fun onReceive(context: Context?, intent: Intent?) {  // called when that happens
            if (intent?.action != Intent.ACTION_SCREEN_OFF) return  // ignore other events
            entry.stopCounting()  // stop counting
            handler.removeCallbacks(recheckUnknown)  // cancel the pending re-check
            exitReels()  // end the visit
        }  // end of: override fun onReceive(context: Context?, int
    }  // end of: private val screenOff = object : BroadcastRec
    private var screenOffRegistered = false  // whether the receiver is registered

    /** Another app (or our own) took the screen: the visit is over unless Instagram comes straight back. */
    private val leaveSoon = Runnable {  // task that ends the visit after leaving Instagram
        exitReels()  // close the visit
        entry.onScreen(Screen.OTHER_APP, guard.until(System.currentTimeMillis()) > 0)  // tell the rules another app is in front
        // The banner would stay on top of whatever app is open now.
        overlays.hideDebug()  // remove the debug banner
        lastScreenShown = null  // so it is redrawn next time
    }  // end of: private val leaveSoon = Runnable

    override fun onServiceConnected() {  // the system connected the service
        super.onServiceConnected()  // default handling
        activeInstance = this  // remember the running service instance
        val channel = NotificationChannel(  // notification channel for our alerts
            CHANNEL_ID,  // its id
            "Alerte feed",  // its name in settings
            NotificationManager.IMPORTANCE_DEFAULT  // normal importance
        ).apply { description = "Te anunță când se numără timpul pe feed" }  // its description
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)  // registers the channel

        if (!screenOffRegistered) {  // register the screen-off receiver once
            ContextCompat.registerReceiver(  // register it safely on all Android versions
                this,  // in this service
                screenOff,  // the receiver
                IntentFilter(Intent.ACTION_SCREEN_OFF),  // for the screen off event
                ContextCompat.RECEIVER_NOT_EXPORTED  // other apps cannot send to it
            )  // end of: ContextCompat.registerReceiver
            screenOffRegistered = true  // remember it is registered
        }  // end of: if (!screenOffRegistered)

        // An interval left open by a stopped service has no known end: close it with zero length.
        ReelsEventStore.openSession(this)?.let { ReelsEventStore.closeOpen(this, it.start) }  // close a visit left open by a previous run
        GuardStore.settle(this)  // record a finished block
    }  // end of: override fun onServiceConnected()

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {  // called for every accessibility event
        if (event == null) return  // nothing to read
        val packageName = event.packageName?.toString() ?: return  // which app sent it

        if (packageName != INSTAGRAM_PACKAGE) {  // not Instagram
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) onOtherWindowChanged()  // a new window means the user may have left
            return  // nothing else to do
        }  // end of: if (packageName != INSTAGRAM_PACKAGE)

        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&  // only these four Instagram events matter
            event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&  // content changed
            event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED &&  // scrolled
            event.eventType != AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED  // notification
        ) {  // start of the body of: if (event.eventType != AccessibilityEvent.TYP
            return  // ignore the rest
        }  // end of: if (event.eventType != AccessibilityEvent.TYP

        if (event.eventType == AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED) {  // an Instagram notification
            // Only the channel is read, never the text. Toasts have no Notification attached.
            val channel = (event.parcelableData as? Notification)?.channelId  // which channel it came from
            if (channel?.startsWith(DM_CHANNEL_PREFIX) == true) entry.onDmNotification(SystemClock.elapsedRealtime())  // message channels mean a direct message arrived
            return  // done
        }  // end of: if (event.eventType == AccessibilityEvent.TYP

        // Only helps while this service still gets events; a stopped one is revived by the app or by a reboot.
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) AccessibilitySelfHeal.heal(this)  // re-enable ourselves if permitted

        lastWindowClass = event.className  // remember the window type
        // Instagram sends events faster than the tree can be read: one check per burst, or the service falls
        // seconds behind and nothing gets drawn in time.
        if (checkPending) return  // a check is already waiting
        checkPending = true  // mark it as scheduled
        handler.postDelayed(checkScreen, CHECK_DELAY_MS)  // check the screen a bit later
    }  // end of: override fun onAccessibilityEvent(event: Acce

    private val checkScreen = Runnable {  // the delayed screen check
        checkPending = false  // allow the next one
        onInstagramScreen()  // read the screen
    }  // end of: private val checkScreen = Runnable

    private fun onInstagramScreen() {  // reads the screen and applies the rules
        val root = rootInActiveWindow ?: return  // the view tree of the active window
        // A dialog or another app's window can be the active one: it says nothing about the screen below.
        if (root.packageName?.toString() != INSTAGRAM_PACKAGE) return  // it is not Instagram
        // Only now: late events from an Instagram that is already gone must not cancel the leave.
        handler.removeCallbacks(leaveSoon)  // we are still in Instagram

        val detected = screenOf(root)  // recognises the screen
        val screen = detected?.screen  // just the screen type
        // Exactly one author visible: mid-swipe there are two, and then the reel is not known yet.
        // shortcut: two reels in a row by one author look like one; use the pager position if that matters.
        val reel = if (screen == Screen.DM_REEL_VIEWER) {  // only for reels opened from messages
            visibleNodes(root, REEL_AUTHOR_ID).singleOrNull()?.text?.toString()  // the author name identifies the reel
        } else {  // on any other screen
            null  // there is no reel id
        }  // end of: val reel = if (screen == Screen.DM_REEL_VIEWE
        // Only for the toast: comments say nothing about whether the time counts.
        val comments = commentComposerId(root)  // is the comments sheet open
        logScreen(root, screen, reel, comments)  // log for debugging
        showScreen(detected, comments, lastWindowClass)  // update the debug banner

        val previous = entry.screen  // screen before this one
        val guardUntil = guard.until(System.currentTimeMillis())  // end of the block, 0 if none
        val guardOn = guardUntil > 0  // is calm mode running
        if (!guardOn) GuardStore.settle(this)  // record a block that just ended
        watchGuard(guardUntil)  // keep checking the block's clock
        val now = SystemClock.elapsedRealtime()  // monotonic time
        val dmVisible = screen == null && DM_ONLY_IDS.any { visibleNodes(root, it).isNotEmpty() }  // unknown screen that shows message elements
        // The only screen without a signature is the conversation assumed after a DM reel.
        val guessed = detected != null && detected.signature == null  // the screen was assumed, not seen
        val verdict = entry.onScreen(screen, guardOn, reel, now, guessed, dmVisible)  // ask the rules what to do
        handler.removeCallbacks(recheckUnknown)  // cancel the old re-check
        entry.unknownDeadline?.let { handler.postDelayed(recheckUnknown, it - now) }  // schedule a new one if the rules want it
        if (verdict == null) return  // nothing to change
        val transition = "$previous -> ${entry.screen} cameFromDm=${entry.cameFromDm} guardOn=$guardOn verdict=$verdict"  // text describing the change
        if (transition != lastTransition) {  // only log changes
            // The step after a warning repeats the screen with COUNT: logged once too.
            lastTransition = transition  // remember it
            Log.d(TAG, transition)  // write it to logcat
        }  // end of: if (transition != lastTransition)
        when (verdict) {  // apply the verdict
            Verdict.NOT_COUNTED -> exitReels()  // not counted: end the visit
            Verdict.WARN_THEN_COUNT -> {  // just left messages
                overlays.hideGuard()  // remove the blocker
                overlays.showWarning()  // show the warning
                enterReels("Left messages")  // start counting
            }  // end of: Verdict.WARN_THEN_COUNT
            Verdict.COUNT -> {  // counted screen
                overlays.hideGuard()  // remove the blocker
                enterReels("Reels screen open")  // start counting
            }  // end of: Verdict.COUNT
            Verdict.COVER -> cover(guardUntil)  // calm mode is on: block the screen
        }  // end of: when (verdict)
    }  // end of: private fun onInstagramScreen()

    /**
     * A window that is not Instagram changed. The launcher and other background windows send these while Instagram
     * is still on screen, so the decision uses the active window, not the event's package. A visit ends only after
     * [LEAVE_AFTER_MS] without Instagram coming back (a toast or a dialog must not split it).
     */
    private fun onOtherWindowChanged() {  // another window came to the front
        val active = rootInActiveWindow?.packageName?.toString()  // app of the active window
        if (active == INSTAGRAM_PACKAGE) return  // Instagram is still there
        if (active != null && VisitWindowRules.isOverlay(  // something that only covers Instagram
                active,  // which app it is
                this.packageName,  // our own package
                !MainActivity.isForeground && (overlays.interventionShowing || overlays.guardShowing ||  // one of our overlays is showing (not MainActivity itself)
                    overlays.warningShowing || overlays.debugShowing),  // including the debug banner
                keyboardPackage()  // the keyboard app
            )  // end of: Verdict.COVER -> cover(guardUntil)
        ) {  // start of the body of: if (active != null && VisitWindowRules.isOver
            return  // the visit goes on
        }  // end of: if (active != null && VisitWindowRules.isOver
        Log.d(TAG, "window left: $active")  // log who took over
        // Leaving Instagram is a screen change too: say which app took the screen.
        showScreen(Detected(Screen.OTHER_APP, active), null, null)  // show it in the debug banner
        handler.removeCallbacks(leaveSoon)  // reset any earlier pending leave
        handler.postDelayed(leaveSoon, LEAVE_AFTER_MS)  // end the visit if Instagram does not return
    }  // end of: private fun onOtherWindowChanged()

    /** null = not recognised (share sheet, a dialog, loading): keep things as they are. */
    private fun screenOf(root: AccessibilityNodeInfo): Detected? {  // works out which Instagram screen this is
        if (isTabSelected(root, CLIPS_TAB_ID)) {  // the Reels tab is selected
            // The tab stays selected on a creator's profile and behind sheets: without the viewer it is not Reels.
            val viewer = visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()  // is the reel player visible
            return Detected(if (viewer) Screen.REELS_TAB else Screen.OTHER_TAB, CLIPS_TAB_ID)  // player means Reels, otherwise another page of that tab
        }  // end of: if (isTabSelected(root, CLIPS_TAB_ID))

        val inViewer = entry.screen == Screen.DM_REEL_VIEWER  // were we watching a reel from messages
        if (visibleNodes(root, REEL_VIEWER_ID).isNotEmpty()) {  // the reel player is visible
            // One viewer for the Reels tab, a reel tapped on the feed and a reel opened from a DM.
            val fromDm = inViewer || entry.screen == Screen.DM_THREAD || entry.screen == Screen.DM_LIST ||  // it came from messages if we were in them
                isTabSelected(root, DIRECT_TAB_ID)  // or the messages tab is selected
            return Detected(if (fromDm) Screen.DM_REEL_VIEWER else Screen.REELS_VIEWER, REEL_VIEWER_ID)  // message reel or ordinary reel
        }  // end of: if (visibleNodes(root, REEL_VIEWER_ID).isNotE
        if (visibleNodes(root, DM_COMPOSER_ID).isNotEmpty()) return Detected(Screen.DM_THREAD, DM_COMPOSER_ID)  // text box of a conversation means a chat
        val tab = TAB_SCREENS.keys.firstOrNull { isTabSelected(root, it) }  // which bottom tab is selected
        if (tab != null) return Detected(TAB_SCREENS.getValue(tab), tab)  // map it to a screen
        // The viewer is gone, so the user went back to the conversation.
        if (inViewer) return Detected(Screen.DM_THREAD, null)  // assume we are back in the chat
        // After a notification, Home can expose only the feed header while the selected tab is unavailable.
        if (visibleNodes(root, FEED_ACTION_BAR_ID).isNotEmpty()) return Detected(Screen.FEED, FEED_ACTION_BAR_ID)  // the feed header means the feed
        return null  // screen not recognised
    }  // end of: private fun screenOf(root: AccessibilityNodeI

    /** The comments sheet keeps a Reels visit open, so this only feeds the debug banner. */
    private fun commentComposerId(root: AccessibilityNodeInfo): String? =  // finds the comment text box
        COMMENT_COMPOSER_ID.takeIf { visibleNodes(root, it).isNotEmpty() }  // returns its id if visible

    private fun visibleNodes(root: AccessibilityNodeInfo, viewId: String): List<AccessibilityNodeInfo> =  // finds elements by id
        root.findAccessibilityNodeInfosByViewId(viewId).orEmpty().filter { it.isVisibleToUser }  // keeps only the visible ones

    /** For `adb logcat -s InstagramInterceptor`: which screen was seen and which of our ids are on it. No texts. */
    private fun logScreen(root: AccessibilityNodeInfo, screen: Screen?, reel: String?, comments: String?) {  // writes the screen to logcat
        val line = "screen=$screen reel=${reel?.hashCode()} comments=${comments != null}"  // summary line without any user text
        if (line == lastLoggedScreen) return  // same as before
        lastLoggedScreen = line  // remember it
        // The lookups cost a call into Instagram each: only when the line changed.
        val ids = (listOf(CLIPS_TAB_ID, DIRECT_TAB_ID, REEL_VIEWER_ID, REEL_AUTHOR_ID, DM_COMPOSER_ID))  // ids we care about
            .filter { visibleNodes(root, it).isNotEmpty() }  // only those on screen
            .joinToString { it.substringAfter('/') }  // short names
        Log.d(TAG, "$line ids=$ids")  // write the log line
    }  // end of: private fun logScreen(root: AccessibilityNode

    /**
     * Debug aid: the detected screen and the Instagram id that proved it (the Activity when nothing matched, i.e.
     * `unknown`), drawn as our own banner. Not a Toast: Android blocks Toasts above a per-app quota.
     * The comments sheet is shown as `comments`; it does not change the rules above.
     */
    private fun showScreen(detected: Detected?, comments: String?, activity: CharSequence?) {  // shows the screen name on the phone
        if (!SHOW_SCREEN_DEBUG) return  // only when debugging is switched on
        val name = when {  // pick the name
            comments != null -> "comments"  // comments are open
            detected != null -> detected.screen.name.lowercase()  // a recognised screen
            else -> "unknown"  // nothing recognised
        }  // end of: val name = when
        // Resource name only: the full id does not fit on one line. logcat has the full `com.instagram.android:id/…`.
        val internal = (comments ?: detected?.signature ?: activity?.toString())?.substringAfterLast('/')  // short id that proved it
        val text = if (internal.isNullOrEmpty()) name else "$name\n$internal"  // one or two lines
        if (text == lastScreenShown) return  // unchanged
        lastScreenShown = text  // remember it
        overlays.showDebug(text)  // draw the banner
    }  // end of: private fun showScreen(detected: Detected?, c

    private fun keyboardPackage(): String? =  // package of the current keyboard
        Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')  // read from system settings

    private fun enterReels(reason: String) {  // starts counting, or keeps counting
        if (System.currentTimeMillis() < ignoreReelsUntil) return  // just left on purpose, ignore
        val onFeed = entry.screen == Screen.FEED  // is this the feed
        val delay = if (onFeed) FEED_INTERVENTION_AFTER_MS else INTERVENTION_AFTER_MS  // the feed waits longer before asking
        val due = maxOf(SystemClock.uptimeMillis() + delay, snoozedUntil)  // when to ask, respecting the snooze
        if (activeStart != null) {  // a visit is already running
            // From the feed into Reels: ask sooner.
            if (askAt?.let { due < it } == true) askLater(due)  // ask sooner if the new delay is shorter
            return  // nothing else to do
        }  // end of: if (activeStart != null)
        val now = System.currentTimeMillis()  // current time
        activeStart = now  // the visit starts now
        ReelsEventStore.start(this, now)  // save it
        askLater(due)  // plan the question
        if (!onFeed) notifyReelsDetected(reason)  // notify, except for the feed
    }  // end of: private fun enterReels(reason: String)

    private fun askLater(due: Long) {  // schedules the question
        handler.removeCallbacks(askUser)  // cancel the old one
        askAt = due  // remember when
        handler.postAtTime(askUser, due)  // run it at that time
    }  // end of: private fun askLater(due: Long)

    private fun exitReels() {  // ends the visit
        handler.removeCallbacks(askUser)  // cancel the question
        overlays.hideWarning()  // remove the warning
        overlays.hideIntervention()  // remove the card
        overlays.hideGuard()  // remove the blocker
        closeSession()  // save the end time
    }  // end of: private fun exitReels()

    /** Guarded screen: the blocker goes over it and no time is recorded. */
    private fun cover(until: Long) {  // blocks the screen while calm mode runs
        if (System.currentTimeMillis() < ignoreReelsUntil) return  // just left on purpose, ignore
        handler.removeCallbacks(askUser)  // no question during a block
        overlays.hideWarning()  // remove the warning
        overlays.hideIntervention()  // remove the card
        closeSession()  // no time is counted
        overlays.showGuard(GuardStore.blockedText(until)) { goToMessages() }  // show the blocker with a button to messages
    }  // end of: private fun cover(until: Long)

    private fun watchGuard(until: Long) {  // plans the next look at the clock
        handler.removeCallbacks(guardTick)  // cancel the old one
        if (until > 0) {  // only while a block runs
            handler.postDelayed(guardTick, (until - System.currentTimeMillis()).coerceIn(0, GUARD_TICK_MS))  // at the end, or in 10 s at most
        }  // end of: if (until > 0)
    }  // end of: private fun watchGuard(until: Long)

    private fun onGuardTick() {  // the clock check
        val until = guard.until(System.currentTimeMillis())  // is the block still on
        if (until > 0) {  // yes
            watchGuard(until)  // check again later
            return  // done
        }  // end of: if (until > 0)
        GuardStore.settle(this)  // record the good decision
        overlays.hideGuard()  // remove the blocker
        onInstagramScreen()  // look at the screen again
    }  // end of: private fun onGuardTick()

    private fun closeSession() {  // saves the end of the visit
        if (activeStart == null) return  // none running
        activeStart = null  // no longer in a visit
        askAt = null  // no question pending
        ReelsEventStore.closeOpen(this, System.currentTimeMillis())  // write the end time
        Log.d(TAG, "Reels session closed")  // log it
    }  // end of: private fun closeSession()

    /** "Gata, ies": remember the decision and send the user home. */
    private fun answerLeave() {  // the user chose to leave
        DecisionStore.add(this, DECISION_LEAVE)  // save the good decision
        // Instagram may still report Reels for a moment while it goes away: do not start a new visit.
        ignoreReelsUntil = System.currentTimeMillis() + LEAVE_GRACE_MS  // ignore late events for 2 s
        entry.stopCounting()  // stop counting
        exitReels()  // end the visit
        performGlobalAction(GLOBAL_ACTION_HOME)  // go to the home screen
    }  // end of: private fun answerLeave()

    /** "Mod calm": leave Instagram for our app, where the user picks how long the guard runs. */
    private fun chooseGuardTime() {  // the user chose calm mode
        ignoreReelsUntil = System.currentTimeMillis() + LEAVE_GRACE_MS  // ignore late events for 2 s
        entry.stopCounting()  // stop counting
        // Our own window counts as an overlay while the debug banner shows, so end the visit here.
        leaveSoon.run()  // end the visit now
        startActivity(  // open our app
            Intent(this, MainActivity::class.java)  // the main screen
                .addFlags(  // flags: reuse the existing window
                    Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or  // new task and clear what is above it
                        Intent.FLAG_ACTIVITY_SINGLE_TOP  // do not create a second copy
                )  // end of: .addFlags
                .putExtra(MainActivity.EXTRA_OPEN_GUARD, true)  // ask it to open the Mod calm tab
        )  // end of: startActivity
    }  // end of: private fun chooseGuardTime()

    /** "Mai stau 10 min": ask once more later if the visit goes on. */
    private fun answerSnooze() {  // the user asked for more time
        overlays.hideIntervention()  // remove the card
        snoozedUntil = SystemClock.uptimeMillis() + SNOOZE_MS  // no question for 10 minutes
        askLater(snoozedUntil)  // schedule the next one
    }  // end of: private fun answerSnooze()

    /** "Du-mă la mesaje": press Instagram's messages tab (the blocker goes away on the messages screens). */
    private fun goToMessages() {  // takes the user to the messages
        // A tab hidden behind the reel viewer would take the click and change nothing: go back instead.
        var node = rootInActiveWindow?.let { visibleNodes(it, DIRECT_TAB_ID).firstOrNull() }  // the visible messages tab
        while (node != null && !node.isClickable) node = node.parent  // climb to the clickable parent
        val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true  // try to tap it
        if (!clicked) performGlobalAction(GLOBAL_ACTION_BACK)  // if that failed, press Back
    }  // end of: private fun goToMessages()

    private fun isTabSelected(root: AccessibilityNodeInfo, viewId: String): Boolean {  // is this bottom tab selected
        // Instagram puts `selected` on the tab's icon child, not on the tab itself.
        val tabs = root.findAccessibilityNodeInfosByViewId(viewId)  // the tab elements
        return !tabs.isNullOrEmpty() && tabs.any { it.isSelected || it.hasSelectedChild() }  // selected itself or through a child
    }  // end of: private fun isTabSelected(root: Accessibility

    private fun AccessibilityNodeInfo.hasSelectedChild(): Boolean {  // searches the children for "selected"
        for (i in 0 until childCount) {  // for every child
            val child = getChild(i) ?: continue  // skip missing ones
            if (child.isSelected || child.hasSelectedChild()) return true  // found one
        }  // end of: for (i in 0 until childCount)
        return false  // none found
    }  // end of: private fun AccessibilityNodeInfo.hasSelected

    private fun notifyReelsDetected(reason: String) {  // posts "Reels detected"
        val now = SystemClock.elapsedRealtime()  // current time
        if (now - lastNotifiedAt < NOTIFY_COOLDOWN_MS) return  // not more than once a second
        lastNotifiedAt = now  // remember this time

        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS)  // check the notification permission
            != PackageManager.PERMISSION_GRANTED  // not granted
        ) {  // start of the body of: if (ContextCompat.checkSelfPermission(this, a
            Log.w(TAG, "$reason, but notifications are not allowed")  // log it
            return  // give up
        }  // end of: if (ContextCompat.checkSelfPermission(this, a

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)  // builds the notification
            .setSmallIcon(R.drawable.ic_notification)  // small icon
            .setContentTitle("Ai terminat cu feedul?")  // title
            .setContentText("Acum se numără timpul pe feed.")  // text
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)  // normal priority
            .setAutoCancel(true)  // disappears when tapped
            .build()  // finish building
        NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification)  // show it
        Log.d(TAG, "Reels detected: $reason")  // log it
    }  // end of: private fun notifyReelsDetected(reason: Strin

    private fun onOwnAppForegrounded() {  // user switched to OffTrack itself
        handler.removeCallbacks(leaveSoon)  // cancel any delayed leave
        handler.removeCallbacks(recheckUnknown)  // stop unknown-screen re-checks
        leaveSoon.run()  // end any visit/DM state and clear overlays immediately
    }

    override fun onUnbind(intent: Intent?): Boolean {  // the service is being disconnected
        if (activeInstance === this) activeInstance = null  // clear reference
        unregisterScreenOff()  // stop listening for screen off
        handler.removeCallbacks(checkScreen)  // cancel the screen check
        handler.removeCallbacks(recheckUnknown)  // cancel the unknown-screen check
        handler.removeCallbacks(guardTick)  // cancel the clock check
        handler.removeCallbacks(leaveSoon)  // cancel the pending leave
        exitReels()  // end the visit
        overlays.hideDebug()  // remove the banner
        return super.onUnbind(intent)  // default handling
    }  // end of: override fun onUnbind(intent: Intent?): Boole

    override fun onDestroy() {  // the service is destroyed
        if (activeInstance === this) activeInstance = null  // clear reference
        overlays.hideDebug()  // remove the banner
        unregisterScreenOff()  // stop listening for screen off
        handler.removeCallbacks(checkScreen)  // cancel the screen check
        handler.removeCallbacks(recheckUnknown)  // cancel the unknown-screen check
        handler.removeCallbacks(guardTick)  // cancel the clock check
        handler.removeCallbacks(leaveSoon)  // cancel the pending leave
        exitReels()  // end the visit
        super.onDestroy()  // default handling
    }  // end of: override fun onDestroy()

    private fun unregisterScreenOff() {  // unregisters the receiver
        if (!screenOffRegistered) return  // it is not registered
        screenOffRegistered = false  // mark it
        unregisterReceiver(screenOff)  // unregister it
    }  // end of: private fun unregisterScreenOff()

    override fun onInterrupt() = Unit  // required by Android, nothing to do

    companion object {  // constants
        @Volatile
        private var activeInstance: InstagramInterceptorService? = null  // currently connected service

        /** Ends any active Instagram visit and clears overlays when OffTrack itself comes to the foreground. */
        fun onAppForegrounded() {
            activeInstance?.onOwnAppForegrounded()
        }

        private const val TAG = "InstagramInterceptor"  // log tag
        private const val INSTAGRAM_PACKAGE = "com.instagram.android"  // Instagram's package name
        private const val CLIPS_TAB_ID = "$INSTAGRAM_PACKAGE:id/clips_tab"  // id of the Reels tab
        private const val CHANNEL_ID = "reels_events"  // notification channel id
        private const val NOTIFICATION_ID = 1  // notification id
        private const val NOTIFY_COOLDOWN_MS = 1000L  // pause between notifications
        private const val DIRECT_TAB_ID = "$INSTAGRAM_PACKAGE:id/direct_tab"  // id of the messages tab
        // TODO: not verified on every Instagram version (ARCHITECTURE §7: check with `adb shell uiautomator dump`).
        private const val REEL_VIEWER_ID = "$INSTAGRAM_PACKAGE:id/clips_viewer_view_pager"  // id of the reel player
        private const val REEL_AUTHOR_ID = "$INSTAGRAM_PACKAGE:id/clips_author_username"  // id of the reel author
        private const val DM_COMPOSER_ID = "$INSTAGRAM_PACKAGE:id/row_thread_composer_edittext"  // id of the chat text box
        private const val FEED_ACTION_BAR_ID = "$INSTAGRAM_PACKAGE:id/main_feed_action_bar"  // id of the feed header

        // Seen on Instagram 458: ig_direct, ig_direct_requests, ig_direct_video_chat.
        private const val DM_CHANNEL_PREFIX = "ig_direct"  // prefix of message notification channels
        // Besides the composer, which already names the screen.
        private val DM_ONLY_IDS = listOf(  // ids found only in messages
            "$INSTAGRAM_PACKAGE:id/direct_thread_header",  // chat header
            "$INSTAGRAM_PACKAGE:id/direct_inbox_action_bar"  // inbox header
        )  // end of: private val DM_ONLY_IDS = listOf

        private const val DECISION_LEAVE = "leave"  // decision type for leaving
        private const val GUARD_TICK_MS = 10_000L  // check the block every 10 s
        private const val INTERVENTION_AFTER_MS = 10_000L // demo: ask after 10 s on Reels (ARCHITECTURE §7 says 75 s)
        private const val FEED_INTERVENTION_AFTER_MS = 30_000L // demo: the feed gets longer than Reels
        private const val SNOOZE_MS = 10 * 60_000L  // snooze lasts 10 minutes
        private const val LEAVE_AFTER_MS = 1_500L  // away this long ends the visit
        private const val LEAVE_GRACE_MS = 2_000L  // events ignored after leaving
        private const val COMMENT_COMPOSER_ID = "$INSTAGRAM_PACKAGE:id/layout_comment_thread_edittext_multiline"  // id of the comment box
        private const val CHECK_DELAY_MS = 100L  // delay that groups bursts of events
        /** The debug banner with the current screen; off for the demo, flip to true when tuning the screen rules. */
        private const val SHOW_SCREEN_DEBUG = false  // debug banner switch

        private val TAB_SCREENS = mapOf(  // which tab means which screen
            "$INSTAGRAM_PACKAGE:id/feed_tab" to Screen.FEED,  // home tab
            "$INSTAGRAM_PACKAGE:id/search_tab" to Screen.SEARCH,  // search tab
            "$INSTAGRAM_PACKAGE:id/direct_tab" to Screen.DM_LIST,  // messages tab
            "$INSTAGRAM_PACKAGE:id/profile_tab" to Screen.PROFILE  // profile tab
        )  // end of: private val TAB_SCREENS = mapOf
    }  // end of: companion object
}  // end of: class InstagramInterceptorService : Accessibi
