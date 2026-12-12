package com.example.testaccessibilitycurrentscreen

import org.junit.Assert.assertEquals
import org.junit.Test

class CityNumbersTest {
    private val now = 1_000_000_000L

    @Test
    fun saysWhatStayingCostsAndWhatLeavingBrings() {
        assertEquals(
            "Încă ~12 min pe Reels și cade o clădire din orașul tău.\n„Gata, ies” acum = decizia 2 din 3 pentru o clădire nouă.",
            CityNumbers.cardBody(12, 1, 3, 0, now)
        )
        assertEquals(
            "Orașul tău se strică cât stai aici.\n„Gata, ies” acum ridică o clădire nouă!",
            CityNumbers.cardBody(null, 2, 3, 0, now)
        )
    }

    @Test
    fun saysWhenAGoodDecisionCountsAgain() {
        assertEquals(
            "Încă ~30 min pe Reels și cade o clădire din orașul tău.\n„Gata, ies” contează din nou ca decizie bună peste 18 min.",
            CityNumbers.cardBody(30, 0, 3, now + 17 * 60_000 + 1, now)
        )
    }

    @Test
    fun ignoresAWaitLongerThanTheGap() {
        assertEquals(
            "Încă ~30 min pe Reels și cade o clădire din orașul tău.\n„Gata, ies” acum = decizia 1 din 3 pentru o clădire nouă.",
            CityNumbers.cardBody(30, 0, 3, now + 772L * 60_000, now)
        )
    }
}
