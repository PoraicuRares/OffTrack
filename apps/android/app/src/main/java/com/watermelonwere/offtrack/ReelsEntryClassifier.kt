package com.watermelonwere.offtrack  // package of this file

enum class Screen {  // every Instagram screen we tell apart
    FEED, DM_LIST, SEARCH, PROFILE, OTHER_TAB, REELS_TAB, REELS_VIEWER, DM_THREAD, DM_REEL_VIEWER, OTHER_APP  // the screen names
}  // end of: enum class Screen

/** [WARN_THEN_COUNT] is returned once, on the step out of messages: warn the user, then count like [COUNT]. */
enum class Verdict { NOT_COUNTED, COUNT, WARN_THEN_COUNT, COVER }  // what to do with the time on a screen

/**
 * The entry rules, pure Kotlin:
 * - The feed, the Reels tab and reels outside messages count at once.
 * - Messages are not counted, except a DM reel from the second one on (ARCHITECTURE §7).
 * - Stepping out of messages warns once, then everything counts until messages or another app.
 * - While calm mode ("Mod calm") runs, everything but the DM list and DM threads is covered, DM reels too. Never warns.
 * - A screen after messages that stays unrecognised for [UNKNOWN_AS_FEED_MS] counts as the feed.
 */
class ReelsEntryClassifier {  // decides whether a screen counts, remembering the path

    var screen: Screen? = null  // the last recognised screen
        private set  // only this class changes it
    private var firstReel: String? = null  // first reel seen in a DM reel viewer
    private var swiped = false  // whether the user swiped to another reel
    var cameFromDm = false  // true while the user is in messages
        private set  // only this class changes it
    private var countingAfterDm = false  // true after leaving messages, until reset
    private var unknownSince: Long? = null  // since when the screen is unrecognised
    private var dmNotificationAt: Long? = null  // when the last message notification arrived

    /** When to look again if the screen is still unrecognised; null when nothing is pending. */
    val unknownDeadline: Long? get() = unknownSince?.plus(UNKNOWN_AS_FEED_MS)  // the moment the unknown screen becomes "feed"

    fun onDmNotification(now: Long) {  // called when a message notification arrives
        dmNotificationAt = now  // remembers the time
    }  // end of: fun onDmNotification(now: Long)

    /**
     * [screen] is null when it is not recognised (share sheet, loading, a page without tabs): for a short while
     * nothing changes and there is no verdict. [reel] identifies the reel on screen, or null while that is not
     * known (loading, mid-swipe). [now] is a monotonic clock in ms. [guessed]: [screen] was assumed, not seen.
     * [dmVisible]: an id that only messages have is on the unrecognised screen.
     */
    fun onScreen(  // main entry: a screen was seen
        screen: Screen?,  // which screen, or null
        guardOn: Boolean,  // whether calm mode is running
        reel: String? = null,  // which reel is shown
        now: Long = 0,  // current time in ms
        guessed: Boolean = false,  // the screen was assumed
        dmVisible: Boolean = false  // something from messages is visible
    ): Verdict? {  // returns the verdict, or null to change nothing
        if (screen == null) return onUnknown(guardOn, now, dmVisible)  // unrecognised screens are handled separately
        unknownSince = if (guessed) unknownSince ?: now else null  // keeps the timer only for assumed screens
        if (screen != Screen.OTHER_APP) dmNotificationAt = null  // a real screen uses up the notification
        this.screen = screen  // remembers the screen
        if (screen != Screen.DM_REEL_VIEWER) {  // outside the DM reel viewer
            firstReel = null  // forget the first reel
            swiped = false  // forget the swipe
        } else if (reel != null) {  // inside it, with a known reel
            if (firstReel == null) firstReel = reel else if (reel != firstReel) swiped = true  // a different reel than the first means a swipe
        }  // end of: if (screen != Screen.DM_REEL_VIEWER)

        val inDm = screen == Screen.DM_LIST || screen == Screen.DM_THREAD || screen == Screen.DM_REEL_VIEWER  // is this one of the message screens
        val leftDm = cameFromDm && !inDm && screen != Screen.OTHER_APP && !guardOn  // did the user just step out of messages
        cameFromDm = inDm  // remember for the next call
        if (inDm || screen == Screen.OTHER_APP || guardOn) countingAfterDm = false else if (leftDm) countingAfterDm = true  // resets or starts counting after messages

        val reels = screen == Screen.REELS_TAB || screen == Screen.REELS_VIEWER  // is this a Reels screen
        return when {  // picks the verdict, first match wins
            guardOn ->  // while calm mode runs
                if (screen == Screen.DM_LIST || screen == Screen.DM_THREAD || screen == Screen.OTHER_APP) {  // chats and other apps are left alone
                    Verdict.NOT_COUNTED  // nothing is counted there
                } else {  // every other screen
                    Verdict.COVER  // gets covered
                }  // end of: if (screen == Screen.DM_LIST || screen == Scr
            leftDm -> Verdict.WARN_THEN_COUNT  // just left messages: warn, then count
            reels || swiped || countingAfterDm || screen == Screen.FEED -> Verdict.COUNT  // Reels, swiped DM reels, after messages or feed count
            else -> Verdict.NOT_COUNTED  // everything else does not count
        }  // end of: return when
    }  // end of: fun onScreen

    private fun onUnknown(guardOn: Boolean, now: Long, dmVisible: Boolean): Verdict? {  // handles a screen we cannot name
        // Instagram just came up, right after a DM notification: the user is on the way out of a message.
        val opening = screen == null || screen == Screen.OTHER_APP  // was Instagram just opened
        if (opening && dmNotificationAt?.let { now - it <= NOTIFICATION_MEMORY_MS } == true) cameFromDm = true  // opened from a message notification counts as coming from DM
        // The guard never covers a screen it cannot name: a story opened from messages is one.
        if (guardOn || !cameFromDm || dmVisible) {  // nothing to do in these cases
            unknownSince = null  // stop the timer
            return null  // no verdict
        }  // end of: if (guardOn || !cameFromDm || dmVisible)
        val since = unknownSince ?: now.also { unknownSince = it }  // starts the timer on the first unknown screen
        return if (now - since < UNKNOWN_AS_FEED_MS) null else onScreen(Screen.FEED, guardOn, now = now)  // after 2 s treat it as the feed
    }  // end of: private fun onUnknown(guardOn: Boolean, now:

    /** The visit was ended from outside (locked phone, "Gata, ies"): the screen stays known, counting does not. */
    fun stopCounting() {  // stops counting without forgetting the screen
        countingAfterDm = false  // no longer counting after messages
        unknownSince = null  // stop the timer
    }  // end of: fun stopCounting()

    private companion object {  // internal constants
        const val UNKNOWN_AS_FEED_MS = 2_000L  // grace time for unknown screens
        const val NOTIFICATION_MEMORY_MS = 15_000L  // how long a notification is remembered
    }  // end of: private companion object
}  // end of: class ReelsEntryClassifier
