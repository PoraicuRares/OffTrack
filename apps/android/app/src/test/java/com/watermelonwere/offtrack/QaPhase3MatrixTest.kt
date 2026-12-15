package com.watermelonwere.offtrack

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class QaPhase3MatrixTest {

    @Test
    fun fullTransitionMatrixAcrossAllScreensAndGuardStates() {
        val allScreens = Screen.entries
        for (prev in allScreens) {
            for (next in allScreens) {
                for (guardOn in listOf(false, true)) {
                    val c = ReelsEntryClassifier()
                    c.onScreen(prev, guardOn = false, reel = if (prev == Screen.DM_REEL_VIEWER) "r1" else null, now = 1_000)
                    val verdict = c.onScreen(
                        next,
                        guardOn = guardOn,
                        reel = if (next == Screen.DM_REEL_VIEWER) "r1" else null,
                        now = 2_000
                    )
                    assertNotNull("Non-null screen $prev -> $next (guard=$guardOn) must yield a verdict", verdict)

                    if (guardOn) {
                        val expected = if (next == Screen.DM_LIST || next == Screen.DM_THREAD || next == Screen.OTHER_APP) {
                            Verdict.NOT_COUNTED
                        } else {
                            Verdict.COVER
                        }
                        assertEquals("Guard transition $prev -> $next", expected, verdict)
                    } else {
                        val prevInDm = prev == Screen.DM_LIST || prev == Screen.DM_THREAD || prev == Screen.DM_REEL_VIEWER
                        val nextInDm = next == Screen.DM_LIST || next == Screen.DM_THREAD || next == Screen.DM_REEL_VIEWER
                        val expected = when {
                            prevInDm && !nextInDm && next != Screen.OTHER_APP -> Verdict.WARN_THEN_COUNT
                            next == Screen.REELS_TAB || next == Screen.REELS_VIEWER || next == Screen.FEED -> Verdict.COUNT
                            else -> Verdict.NOT_COUNTED
                        }
                        assertEquals("Normal transition $prev -> $next", expected, verdict)
                    }
                }
            }
        }
    }

    @Test
    fun fullDmToSwipeToBackToThreadToListToFeedJourney() {
        val c = ReelsEntryClassifier()
        assertEquals(Verdict.NOT_COUNTED, c.onScreen(Screen.DM_LIST, false, now = 100))
        assertEquals(Verdict.NOT_COUNTED, c.onScreen(Screen.DM_THREAD, false, now = 200))
        assertEquals(Verdict.NOT_COUNTED, c.onScreen(Screen.DM_REEL_VIEWER, false, reel = "a", now = 300))
        assertEquals(Verdict.COUNT, c.onScreen(Screen.DM_REEL_VIEWER, false, reel = "b", now = 400))
        // Back to thread resets swipe and stays uncounted
        assertEquals(Verdict.NOT_COUNTED, c.onScreen(Screen.DM_THREAD, false, now = 500))
        assertEquals(Verdict.NOT_COUNTED, c.onScreen(Screen.DM_LIST, false, now = 600))
        // Leaving DM list to feed warns once then counts
        assertEquals(Verdict.WARN_THEN_COUNT, c.onScreen(Screen.FEED, false, now = 700))
        assertEquals(Verdict.COUNT, c.onScreen(Screen.FEED, false, now = 800))
    }

    @Test
    fun notificationAndRapidDuplicateAndReversedEvents() {
        // Notification -> unknown -> 2 s -> WARN_THEN_COUNT
        val c1 = ReelsEntryClassifier()
        c1.onDmNotification(1_000)
        assertNull(c1.onScreen(null, false, now = 2_000))
        assertNull(c1.onScreen(null, false, now = 3_999))
        assertEquals(Verdict.WARN_THEN_COUNT, c1.onScreen(null, false, now = 4_000))

        // Notification -> Reel directly (no DM) counts immediately
        val c2 = ReelsEntryClassifier()
        c2.onDmNotification(1_000)
        assertEquals(Verdict.COUNT, c2.onScreen(Screen.REELS_VIEWER, false, now = 1_500))

        // Rapid duplicate events every 5 ms after DM: warning fires only once
        val c3 = ReelsEntryClassifier()
        c3.onScreen(Screen.DM_THREAD, false, now = 100)
        assertEquals(Verdict.WARN_THEN_COUNT, c3.onScreen(Screen.FEED, false, now = 105))
        assertEquals(Verdict.COUNT, c3.onScreen(Screen.FEED, false, now = 110))
        assertEquals(Verdict.COUNT, c3.onScreen(Screen.REELS_TAB, false, now = 115))

        // Null screen in every state never throws
        for (s in Screen.entries) {
            val c4 = ReelsEntryClassifier()
            c4.onScreen(s, false, now = 100)
            c4.onScreen(null, false, now = 200)
            c4.onScreen(null, false, now = 5_000)
        }
    }

    @Test
    fun unknownAtExactTwoSecondBoundaryAfterDm() {
        val c = ReelsEntryClassifier()
        c.onScreen(Screen.DM_THREAD, false, now = 1_000)
        assertNull(c.onScreen(null, false, now = 2_000))
        assertNull(c.onScreen(null, false, now = 3_999))
        assertEquals(Verdict.WARN_THEN_COUNT, c.onScreen(null, false, now = 4_000))
    }

    @Test
    fun guardStoreBoundaryClockAndRestartCases() {
        var persisted = 0L
        val s1 = GuardStore({ persisted }, { persisted = it })
        val min = 60_000L

        // Negative and zero ignored
        s1.start(-10, now = 10_000)
        s1.start(0, now = 10_000)
        assertEquals(0L, persisted)

        // Start 30 min -> survives new GuardStore instance
        s1.start(30, now = 10_000)
        val s2 = GuardStore({ persisted }, { persisted = it })
        assertEquals(10_000 + 30 * min, s2.until(10_000 + 29 * min))
        // Cannot extend or shorten while active
        s2.start(240, now = 10_000 + min)
        s2.start(1, now = 10_000 + min)
        assertEquals(10_000 + 30 * min, s2.until(10_000 + min))

        // Boundary: 1 ms before expiry active, at expiry inactive
        val end = 10_000 + 30 * min
        assertEquals(end, s2.until(end - 1))
        assertEquals(0L, s2.until(end))
        // Settle once
        assertEquals(end, s2.takeFinished(end))
        assertNull(s2.takeFinished(end + 1000))

        // Clock jump backwards keeps guard running until wall clock passes end
        s2.start(15, now = 100_000)
        assertEquals(100_000 + 15 * min, s2.until(50_000))
    }

    @Test
    fun accessibilitySelfHealEdgeCases() {
        val me = "com.watermelonwere.offtrack/com.watermelonwere.offtrack.InstagramInterceptorService"
        val shortMe = "com.watermelonwere.offtrack/.InstagramInterceptorService"
        assertEquals(me, AccessibilitySelfHeal.withService(null, me))
        assertEquals(me, AccessibilitySelfHeal.withService("", me))
        assertEquals(me, AccessibilitySelfHeal.withService(":::", me))
        assertNull(AccessibilitySelfHeal.withService("$me:$me", me))
        assertNull(AccessibilitySelfHeal.withService(shortMe, me))
        // Different casing is treated as a distinct component name
        val upper = "COM.WATERMELONWERE.OFFTRACK/.InstagramInterceptorService"
        assertEquals("$upper:$me", AccessibilitySelfHeal.withService(upper, me))
    }

    @Test
    fun visitWindowRulesAndCityNumbersBoundaries() {
        val own = "com.watermelonwere.offtrack"
        assertTrue(VisitWindowRules.isOverlay(VisitWindowRules.SYSTEM_UI_PACKAGE, own, false, null))
        assertTrue(VisitWindowRules.isOverlay(own, own, true, null))
        assertFalse(VisitWindowRules.isOverlay(own, own, false, null))
        assertFalse(VisitWindowRules.isOverlay("com.whatsapp", own, true, "com.gboard"))

        val now = 1_000_000_000L
        assertTrue(CityNumbers.cardBody(0, 0, 3, now, now).contains("~0 more min"))
        assertTrue(CityNumbers.cardBody(10, 0, 3, now + 30 * 60_000, now).contains("in 30 min"))
        // 30 min + 1 ms -> waitMin rounds up to 31 (> MAX_WAIT_MIN = 30), treated as 0 (ready now)
        assertTrue(CityNumbers.cardBody(10, 0, 3, now + 30 * 60_000 + 1, now).contains("decision 1 of 3"))
    }

    @Test
    fun phase7FuzzEntryClassifierRandomSequences() {
        val rng = java.util.Random(20261214L)
        val screens: List<Screen?> = Screen.entries + listOf(null, null)
        val reels = listOf(null, "a", "b", "c")

        for (seq in 0 until 200) {
            val c = ReelsEntryClassifier()
            var now = 1_000L
            var inDmZone = false
            var warnedSinceLastDm = false

            for (step in 0 until 50) {
                now += rng.nextInt(4_000)
                val s = screens[rng.nextInt(screens.size)]
                val guardOn = rng.nextInt(5) == 0
                val reel = if (s == Screen.DM_REEL_VIEWER) reels[rng.nextInt(reels.size)] else null
                val dmVisible = s == null && rng.nextInt(6) == 0

                val v = c.onScreen(s, guardOn, reel, now, guessed = false, dmVisible = dmVisible)

                if (s == Screen.DM_LIST || s == Screen.DM_THREAD) {
                    assertEquals(Verdict.NOT_COUNTED, v)
                    inDmZone = true
                    warnedSinceLastDm = false
                } else if (s == Screen.DM_REEL_VIEWER) {
                    if (guardOn) assertEquals(Verdict.COVER, v)
                    inDmZone = true
                    warnedSinceLastDm = false
                } else if (s == Screen.OTHER_APP) {
                    assertEquals(Verdict.NOT_COUNTED, v)
                    inDmZone = false
                    warnedSinceLastDm = false
                } else if (v == Verdict.WARN_THEN_COUNT) {
                    assertTrue("Warning can only fire once per DM exit", inDmZone && !warnedSinceLastDm && !guardOn)
                    warnedSinceLastDm = true
                    inDmZone = false
                } else if (v == Verdict.COUNT) {
                    inDmZone = false
                }
            }
        }
    }
}
