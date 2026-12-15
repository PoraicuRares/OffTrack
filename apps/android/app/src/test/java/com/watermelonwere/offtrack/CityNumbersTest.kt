package com.watermelonwere.offtrack

import org.junit.Assert.assertEquals
import org.junit.Test

class CityNumbersTest {
    private val now = 1_000_000_000L

    @Test
    fun saysWhatStayingCostsAndWhatLeavingBrings() {
        assertEquals(
            "~12 more min on the feed and a building in your city falls.\n“Done, I'm out” now = decision 2 of 3 for a new building.",
            CityNumbers.cardBody(12, 1, 3, 0, now)
        )
        assertEquals(
            "Your city gets damaged while you stay here.\n“Done, I'm out” now builds a new building!",
            CityNumbers.cardBody(null, 2, 3, 0, now)
        )
    }

    @Test
    fun saysWhenAGoodDecisionCountsAgain() {
        assertEquals(
            "~30 more min on the feed and a building in your city falls.\n“Done, I'm out” counts as a good decision again in 18 min.",
            CityNumbers.cardBody(30, 0, 3, now + 17 * 60_000 + 1, now)
        )
    }

    @Test
    fun ignoresAWaitLongerThanTheGap() {
        assertEquals(
            "~30 more min on the feed and a building in your city falls.\n“Done, I'm out” now = decision 1 of 3 for a new building.",
            CityNumbers.cardBody(30, 0, 3, now + 772L * 60_000, now)
        )
    }
}
