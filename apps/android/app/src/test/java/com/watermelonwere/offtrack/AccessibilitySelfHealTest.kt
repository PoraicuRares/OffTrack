package com.watermelonwere.offtrack

import com.watermelonwere.offtrack.AccessibilitySelfHeal.withService
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AccessibilitySelfHealTest {

    private val me = "com.example.app/com.example.app.Service"
    private val other = "com.other/com.other.Reader"

    @Test
    fun appendsToAnEmptyList() {
        assertEquals(me, withService(null, me))
        assertEquals(me, withService("", me))
        assertEquals(me, withService(":", me))
    }

    @Test
    fun keepsOtherServices() {
        val second = "com.third/.Switch"
        assertEquals("$other:$second:$me", withService("$other:$second", me))
    }

    @Test
    fun neverAddsADuplicate() {
        assertNull(withService(me, me))
        assertNull(withService("$other:$me", me))
        assertNull(withService("com.example.app/.Service:$other", me))
        assertNull(withService(withService(other, me), me))
    }

    @Test
    fun sameClassInAnotherPackageIsNotOurs() {
        val lookalike = "com.other/com.example.app.Service"
        assertEquals("$lookalike:$me", withService(lookalike, me))
    }
}
