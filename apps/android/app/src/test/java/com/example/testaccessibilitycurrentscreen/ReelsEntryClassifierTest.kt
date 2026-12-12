package com.example.testaccessibilitycurrentscreen

import org.junit.Assert.assertEquals
import org.junit.Test

class ReelsEntryClassifierTest {

    private val classifier = ReelsEntryClassifier()

    private fun viewer(reel: String?, calmOn: Boolean = false) =
        classifier.onScreen(Screen.DM_REEL_VIEWER, calmOn, reel)

    private fun see(screen: Screen, calmOn: Boolean = false) = classifier.onScreen(screen, calmOn)

    @Test
    fun firstReelFromDmIsNotCounted() {
        classifier.onScreen(Screen.DM_THREAD, false)
        assertEquals(Verdict.NOT_COUNTED, viewer(null))
        assertEquals(Verdict.NOT_COUNTED, viewer("a"))
        assertEquals(Verdict.NOT_COUNTED, viewer("a"))
    }

    @Test
    fun secondReelIsCountedAndSoIsEveryReelAfterIt() {
        viewer("a")
        assertEquals(Verdict.COUNT, viewer("b"))
        assertEquals(Verdict.COUNT, viewer(null))
        assertEquals(Verdict.COUNT, viewer("a"))
    }

    @Test
    fun backToTheThreadResets() {
        viewer("a")
        viewer("b")
        assertEquals(Verdict.NOT_COUNTED, classifier.onScreen(Screen.DM_THREAD, false))
        assertEquals(Verdict.NOT_COUNTED, viewer("b"))
    }

    @Test
    fun calmAllowsTheFirstDmReel() {
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_LIST, calmOn = true))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_THREAD, calmOn = true))
        assertEquals(Verdict.NOT_COUNTED, viewer(null, calmOn = true))
        assertEquals(Verdict.NOT_COUNTED, viewer("a", calmOn = true))
    }

    @Test
    fun calmCoversASwipeInADmReelAndFreesTheThread() {
        viewer("a", calmOn = true)
        assertEquals(Verdict.COVER, viewer("b", calmOn = true))
        assertEquals(Verdict.COVER, viewer(null, calmOn = true))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_THREAD, calmOn = true))
        assertEquals(Verdict.NOT_COUNTED, viewer("b", calmOn = true))
    }

    @Test
    fun calmCoversTheFeedButNotAnUnknownScreen() {
        assertEquals(Verdict.COVER, see(Screen.FEED, calmOn = true))
        see(Screen.DM_THREAD, calmOn = true)
        assertEquals(null, classifier.onScreen(null, true, now = 1_000))
        assertEquals(null, classifier.onScreen(null, true, now = 4_000))
    }

    @Test
    fun calmNeverWarns() {
        see(Screen.DM_THREAD, calmOn = true)
        assertEquals(Verdict.COVER, see(Screen.FEED, calmOn = true))
        assertEquals(Verdict.COVER, see(Screen.REELS_VIEWER, calmOn = true))
        see(Screen.DM_LIST, calmOn = true)
        assertEquals(Verdict.COVER, see(Screen.REELS_TAB, calmOn = true))
    }

    @Test
    fun anUnrecognisedScreenKeepsTheMessagesInMind() {
        see(Screen.DM_THREAD)
        assertEquals(null, classifier.onScreen(null, false))
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.FEED))
    }

    private fun unknown(now: Long, dmVisible: Boolean = false) =
        classifier.onScreen(null, false, now = now, dmVisible = dmVisible)

    @Test
    fun unknownForThreeSecondsAfterMessagesWarnsOnceThenCounts() {
        see(Screen.DM_THREAD)
        assertEquals(null, unknown(1_000))
        assertEquals(Verdict.WARN_THEN_COUNT, unknown(4_000))
        assertEquals(null, unknown(5_000))
        assertEquals(Verdict.COUNT, see(Screen.FEED))
    }

    @Test
    fun shortUnknownThenMessagesAgainDoesNotWarn() {
        see(Screen.DM_THREAD)
        unknown(1_000)
        unknown(2_000)
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_THREAD))
        // The timer starts again: the earlier null does not add up.
        assertEquals(null, unknown(3_500))
    }

    @Test
    fun aMessagesIdOnAnUnknownScreenStopsTheTimer() {
        see(Screen.DM_LIST)
        unknown(1_000)
        assertEquals(null, unknown(4_000, dmVisible = true))
        assertEquals(null, classifier.unknownDeadline)
    }

    @Test
    fun anAssumedConversationStillTimesOut() {
        viewer("a")
        classifier.onScreen(Screen.DM_THREAD, false, now = 1_000, guessed = true)
        assertEquals(Verdict.WARN_THEN_COUNT, unknown(3_000))
    }

    @Test
    fun unknownAfterADmNotificationWarnsAfterTwoSeconds() {
        see(Screen.OTHER_APP)
        classifier.onDmNotification(0)
        assertEquals(null, unknown(5_000))
        assertEquals(null, unknown(6_000))
        assertEquals(Verdict.WARN_THEN_COUNT, unknown(7_000))
    }

    @Test
    fun anOldDmNotificationIsForgotten() {
        classifier.onDmNotification(0)
        assertEquals(null, unknown(16_000))
        assertEquals(null, unknown(20_000))
    }

    @Test
    fun aSecondMessagesVisitWarnsAgainOnTheFeed() {
        see(Screen.DM_LIST)
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.FEED))
        see(Screen.DM_LIST)
        see(Screen.DM_THREAD)
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.FEED))
    }

    @Test
    fun dmReelThenReelsTabWarnsOnceThenCounts() {
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_LIST))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_THREAD))
        assertEquals(Verdict.NOT_COUNTED, viewer("a"))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_THREAD))
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.REELS_TAB))
        assertEquals(Verdict.COUNT, see(Screen.REELS_TAB))
    }

    @Test
    fun feedAfterMessagesWarnsAndKeepsCounting() {
        see(Screen.DM_LIST)
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.REELS_VIEWER))
        assertEquals(Verdict.COUNT, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.PROFILE))
    }

    @Test
    fun backInMessagesEndsTheVisitAndWarnsAgainNextTime() {
        see(Screen.DM_THREAD)
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.REELS_TAB))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.DM_LIST))
        assertEquals(Verdict.WARN_THEN_COUNT, see(Screen.REELS_TAB))
    }

    @Test
    fun anotherAppForgetsTheMessages() {
        see(Screen.DM_THREAD)
        assertEquals(Verdict.NOT_COUNTED, see(Screen.OTHER_APP))
        assertEquals(Verdict.COUNT, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.REELS_TAB))
    }

    @Test
    fun stoppedCountingDoesNotResumeOnTheFeed() {
        see(Screen.DM_THREAD)
        see(Screen.FEED)
        classifier.stopCounting()
        assertEquals(Verdict.NOT_COUNTED, see(Screen.PROFILE))
    }

    @Test
    fun normalEntryCountsTheFeedAndReelsOnly() {
        assertEquals(Verdict.COUNT, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.REELS_TAB))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.OTHER_TAB))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.PROFILE))
    }

    @Test
    fun leavingInstagramResets() {
        viewer("a")
        viewer("b")
        assertEquals(Verdict.NOT_COUNTED, classifier.onScreen(Screen.OTHER_APP, false))
        assertEquals(Verdict.NOT_COUNTED, viewer("b"))
    }

    @Test
    fun reelsTabCountsAtOnce() {
        assertEquals(Verdict.COUNT, classifier.onScreen(Screen.REELS_TAB, false))
        assertEquals(Verdict.COVER, classifier.onScreen(Screen.REELS_TAB, true))
    }

    @Test
    fun reelOpenedFromTheFeedCountsAtOnce() {
        classifier.onScreen(Screen.FEED, false)
        assertEquals(Verdict.COUNT, classifier.onScreen(Screen.REELS_VIEWER, false))
        assertEquals(Verdict.COVER, classifier.onScreen(Screen.REELS_VIEWER, true))
    }

    @Test
    fun reelOpenedFromTheFeedForgetsTheDmFirstReelRule() {
        viewer("a")
        classifier.onScreen(Screen.REELS_VIEWER, false)
        assertEquals(Verdict.NOT_COUNTED, viewer("a"))
    }
}
