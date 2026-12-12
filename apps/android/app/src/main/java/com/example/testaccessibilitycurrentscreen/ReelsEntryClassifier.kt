package com.example.testaccessibilitycurrentscreen

enum class Screen {
    FEED, DM_LIST, SEARCH, PROFILE, OTHER_TAB, REELS_TAB, REELS_VIEWER, DM_THREAD, DM_REEL_VIEWER, OTHER_APP
}

/** [WARN_THEN_COUNT] is returned once, on the step out of messages: warn the user, then count like [COUNT]. */
enum class Verdict { NOT_COUNTED, COUNT, WARN_THEN_COUNT, COVER }

/**
 * The entry rules, pure Kotlin:
 * - The feed, the Reels tab and reels outside messages count at once.
 * - Messages are not counted, except a DM reel from the second one on (ARCHITECTURE §7).
 * - Stepping out of messages warns once, then everything counts until messages or another app.
 * - While the guard ("Paza") runs, everything but the DM list and DM threads is covered, DM reels too. Never warns.
 * - A screen after messages that stays unrecognised for [UNKNOWN_AS_FEED_MS] counts as the feed.
 */
class ReelsEntryClassifier {

    var screen: Screen? = null
        private set
    private var firstReel: String? = null
    private var swiped = false
    var cameFromDm = false
        private set
    private var countingAfterDm = false
    private var unknownSince: Long? = null
    private var dmNotificationAt: Long? = null

    /** When to look again if the screen is still unrecognised; null when nothing is pending. */
    val unknownDeadline: Long? get() = unknownSince?.plus(UNKNOWN_AS_FEED_MS)

    fun onDmNotification(now: Long) {
        dmNotificationAt = now
    }

    /**
     * [screen] is null when it is not recognised (share sheet, loading, a page without tabs): for a short while
     * nothing changes and there is no verdict. [reel] identifies the reel on screen, or null while that is not
     * known (loading, mid-swipe). [now] is a monotonic clock in ms. [guessed]: [screen] was assumed, not seen.
     * [dmVisible]: an id that only messages have is on the unrecognised screen.
     */
    fun onScreen(
        screen: Screen?,
        guardOn: Boolean,
        reel: String? = null,
        now: Long = 0,
        guessed: Boolean = false,
        dmVisible: Boolean = false
    ): Verdict? {
        if (screen == null) return onUnknown(guardOn, now, dmVisible)
        unknownSince = if (guessed) unknownSince ?: now else null
        if (screen != Screen.OTHER_APP) dmNotificationAt = null
        this.screen = screen
        if (screen != Screen.DM_REEL_VIEWER) {
            firstReel = null
            swiped = false
        } else if (reel != null) {
            if (firstReel == null) firstReel = reel else if (reel != firstReel) swiped = true
        }

        val inDm = screen == Screen.DM_LIST || screen == Screen.DM_THREAD || screen == Screen.DM_REEL_VIEWER
        val leftDm = cameFromDm && !inDm && screen != Screen.OTHER_APP && !guardOn
        cameFromDm = inDm
        if (inDm || screen == Screen.OTHER_APP || guardOn) countingAfterDm = false else if (leftDm) countingAfterDm = true

        val reels = screen == Screen.REELS_TAB || screen == Screen.REELS_VIEWER
        return when {
            guardOn ->
                if (screen == Screen.DM_LIST || screen == Screen.DM_THREAD || screen == Screen.OTHER_APP) {
                    Verdict.NOT_COUNTED
                } else {
                    Verdict.COVER
                }
            leftDm -> Verdict.WARN_THEN_COUNT
            reels || swiped || countingAfterDm || screen == Screen.FEED -> Verdict.COUNT
            else -> Verdict.NOT_COUNTED
        }
    }

    private fun onUnknown(guardOn: Boolean, now: Long, dmVisible: Boolean): Verdict? {
        // Instagram just came up, right after a DM notification: the user is on the way out of a message.
        val opening = screen == null || screen == Screen.OTHER_APP
        if (opening && dmNotificationAt?.let { now - it <= NOTIFICATION_MEMORY_MS } == true) cameFromDm = true
        // The guard never covers a screen it cannot name: a story opened from messages is one.
        if (guardOn || !cameFromDm || dmVisible) {
            unknownSince = null
            return null
        }
        val since = unknownSince ?: now.also { unknownSince = it }
        return if (now - since < UNKNOWN_AS_FEED_MS) null else onScreen(Screen.FEED, guardOn, now = now)
    }

    /** The visit was ended from outside (locked phone, "Gata, ies"): the screen stays known, counting does not. */
    fun stopCounting() {
        countingAfterDm = false
        unknownSince = null
    }

    private companion object {
        const val UNKNOWN_AS_FEED_MS = 2_000L
        const val NOTIFICATION_MEMORY_MS = 15_000L
    }
}
