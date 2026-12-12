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
    fun calmNeverWarns() {
        see(Screen.DM_THREAD, calmOn = true)
        assertEquals(Verdict.NOT_COUNTED, see(Screen.FEED, calmOn = true))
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
        assertEquals(Verdict.NOT_COUNTED, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.REELS_TAB))
    }

    @Test
    fun stoppedCountingDoesNotResumeOnTheFeed() {
        see(Screen.DM_THREAD)
        see(Screen.FEED)
        classifier.stopCounting()
        assertEquals(Verdict.NOT_COUNTED, see(Screen.FEED))
    }

    @Test
    fun normalEntryCountsReelsOnly() {
        assertEquals(Verdict.NOT_COUNTED, see(Screen.FEED))
        assertEquals(Verdict.COUNT, see(Screen.REELS_TAB))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.OTHER_TAB))
        assertEquals(Verdict.NOT_COUNTED, see(Screen.FEED))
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
