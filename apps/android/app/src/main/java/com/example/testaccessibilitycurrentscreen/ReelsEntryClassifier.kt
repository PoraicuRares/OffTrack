package com.example.testaccessibilitycurrentscreen

enum class Screen {
    FEED, DM_LIST, SEARCH, PROFILE, REELS_TAB, REELS_VIEWER, DM_THREAD, DM_REEL_VIEWER, OTHER_APP
}

enum class Verdict { NOT_COUNTED, COUNT, COVER }

/**
 * ARCHITECTURE §7: a reel opened from a DM is allowed; from the next one on it counts like Reels.
 * Pure Kotlin. Any screen other than the DM reel viewer forgets the first reel.
 */
class ReelsEntryClassifier {

    var screen: Screen? = null
        private set
    private var firstReel: String? = null
    private var swiped = false

    /** [reel] identifies the reel on screen, or null while that is not known (loading, mid-swipe). */
    fun onScreen(screen: Screen, calmOn: Boolean, reel: String? = null): Verdict {
        this.screen = screen
        if (screen != Screen.DM_REEL_VIEWER) {
            firstReel = null
            swiped = false
        } else if (reel != null) {
            if (firstReel == null) firstReel = reel else if (reel != firstReel) swiped = true
        }
        val counted = screen == Screen.REELS_TAB || screen == Screen.REELS_VIEWER || swiped
        return when {
            !counted -> Verdict.NOT_COUNTED
            calmOn -> Verdict.COVER
            else -> Verdict.COUNT
        }
    }
}
