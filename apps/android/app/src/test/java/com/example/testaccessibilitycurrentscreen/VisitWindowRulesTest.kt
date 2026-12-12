package com.example.testaccessibilitycurrentscreen

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class VisitWindowRulesTest {

    private val own = "com.example.testaccessibilitycurrentscreen"

    private fun overlay(pkg: String, overlaysShowing: Boolean = false, keyboard: String? = null) =
        VisitWindowRules.isOverlay(pkg, own, overlaysShowing, keyboard)

    @Test
    fun volumePanelAndNotificationShadeKeepTheVisitOpen() {
        assertTrue(overlay(VisitWindowRules.SYSTEM_UI_PACKAGE))
    }

    @Test
    fun systemUiStaysOverlayEvenWithoutOurOverlayOnScreen() {
        assertTrue(overlay(VisitWindowRules.SYSTEM_UI_PACKAGE, overlaysShowing = false))
    }

    @Test
    fun ourOwnOverlayKeepsTheVisitOpenOnlyWhileItIsShowing() {
        assertTrue(overlay(own, overlaysShowing = true))
        assertFalse(overlay(own, overlaysShowing = false))
    }

    @Test
    fun theKeyboardKeepsTheVisitOpen() {
        assertTrue(overlay("com.google.android.inputmethod.latin", keyboard = "com.google.android.inputmethod.latin"))
    }

    @Test
    fun anotherAppEndsTheVisit() {
        assertFalse(overlay("com.zhiliaoapp.musically"))
        assertFalse(overlay("com.sec.android.app.launcher"))
    }
}
