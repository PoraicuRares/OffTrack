package com.watermelonwere.offtrack

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class GuardStoreTest {

    private var saved = 0L
    private fun store() = GuardStore({ saved }, { saved = it })
    private val minute = 60_000L

    @Test
    fun aRunningGuardSurvivesARestart() {
        store().start(30, now = 1_000)
        assertEquals(1_000 + 30 * minute, store().until(2_000))
    }

    @Test
    fun itIsOverWhenItsTimePasses() {
        store().start(15, now = 0)
        assertEquals(0L, store().until(15 * minute))
    }

    @Test
    fun itIsCappedAtFourHoursAndNeedsAPositiveDuration() {
        store().start(0, now = 0)
        assertEquals(0L, store().until(0))
        store().start(10_000, now = 0)
        assertEquals(240 * minute, store().until(0))
    }

    @Test
    fun aRunningGuardCannotBeChanged() {
        store().start(60, now = 0)
        store().start(1, now = minute)
        store().start(240, now = minute)
        assertEquals(60 * minute, store().until(minute))
    }

    @Test
    fun aFinishedGuardIsReportedOnce() {
        store().start(15, now = 0)
        assertNull(store().takeFinished(minute))
        assertEquals(15 * minute, store().takeFinished(20 * minute))
        assertNull(store().takeFinished(21 * minute))
    }

    @Test
    fun finishingEndsItNowAndItSettlesOnce() {
        store().start(60, now = 0)
        store().finish(now = 5 * minute)
        assertEquals(0L, store().until(5 * minute))
        assertEquals(5 * minute, store().takeFinished(5 * minute))
        assertNull(store().takeFinished(5 * minute))
        store().finish(now = 6 * minute) // nothing running: nothing changes
        assertEquals(0L, saved)
    }
}
