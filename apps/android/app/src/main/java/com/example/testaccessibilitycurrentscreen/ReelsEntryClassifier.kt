package com.example.testaccessibilitycurrentscreen

enum class Screen {
    FEED, DM_LIST, SEARCH, PROFILE, OTHER_TAB, REELS_TAB, REELS_VIEWER, DM_THREAD, DM_REEL_VIEWER, OTHER_APP
}

/** [WARN_THEN_COUNT] is returned once, on the step out of messages: warn the user, then count like [COUNT]. */
enum class Verdict { NOT_COUNTED, COUNT, WARN_THEN_COUNT, COVER }

/**
 * The entry rules, pure Kotlin:
 * - Reels tab and reels outside messages count at once.
 * - Messages are not counted, except a DM reel from the second one on (ARCHITECTURE §7).
 * - Stepping out of messages warns once, then everything counts until messages or another app.
 * - Calm mode covers Reels, and a DM reel from the second one on; the rest of messages stays free. Never warns.
 */
class ReelsEntryClassifier {

    var screen: Screen? = null
        private set
    private var firstReel: String? = null
    private var swiped = false
    var cameFromDm = false
        private set
    private var countingAfterDm = false

    /**
     * [screen] is null when it is not recognised (share sheet, loading, a page without tabs): nothing changes, so
     * "was in messages" survives it, and there is no verdict. [reel] identifies the reel on screen, or null while
     * that is not known (loading, mid-swipe).
     */
    fun onScreen(screen: Screen?, calmOn: Boolean, reel: String? = null): Verdict? {
        if (screen == null) return null
        this.screen = screen
        if (screen != Screen.DM_REEL_VIEWER) {
            firstReel = null
            swiped = false
        } else if (reel != null) {
            if (firstReel == null) firstReel = reel else if (reel != firstReel) swiped = true
        }

        val inDm = screen == Screen.DM_LIST || screen == Screen.DM_THREAD || screen == Screen.DM_REEL_VIEWER
        val leftDm = cameFromDm && !inDm && screen != Screen.OTHER_APP && !calmOn
        cameFromDm = inDm
        if (inDm || screen == Screen.OTHER_APP || calmOn) countingAfterDm = false else if (leftDm) countingAfterDm = true

        val reels = screen == Screen.REELS_TAB || screen == Screen.REELS_VIEWER
        return when {
            calmOn -> if (reels || swiped) Verdict.COVER else Verdict.NOT_COUNTED
            leftDm -> Verdict.WARN_THEN_COUNT
            reels || swiped || countingAfterDm -> Verdict.COUNT
            else -> Verdict.NOT_COUNTED
        }
    }

    /** The visit was ended from outside (locked phone, "Gata, ies"): the screen stays known, counting does not. */
    fun stopCounting() {
        countingAfterDm = false
    }
}
