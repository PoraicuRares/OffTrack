package com.example.testaccessibilitycurrentscreen

import org.junit.Assert.assertEquals
import org.junit.Test

class ReelsEntryClassifierTest {

    private val classifier = ReelsEntryClassifier()

    private fun viewer(reel: String?, calmOn: Boolean = false) =
        classifier.onScreen(Screen.DM_REEL_VIEWER, calmOn, reel)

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
    fun calmAllowsTheFirstReelAndCoversTheSecond() {
        assertEquals(Verdict.NOT_COUNTED, viewer("a", calmOn = true))
        assertEquals(Verdict.COVER, viewer("b", calmOn = true))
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
        classifier.onScreen(Screen.OTHER_TAB, false)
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
