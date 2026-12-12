package com.example.testaccessibilitycurrentscreen

/**
 * Windows that open over Instagram without the user leaving it: our own overlay, the keyboard and Android's
 * System UI (volume panel, status bar, notification shade). The visit goes on underneath, so a 15-minute scroll
 * with the volume panel opened twice stays one interval instead of three (ARCHITECTURE §7: one visit = one session).
 * A locked phone is ended by its own `ACTION_SCREEN_OFF` broadcast, not by these events.
 */
object VisitWindowRules {

    const val SYSTEM_UI_PACKAGE = "com.android.systemui"

    fun isOverlay(
        packageName: String,
        ownPackage: String,
        overlaysShowing: Boolean,
        keyboardPackage: String?
    ): Boolean = (packageName == ownPackage && overlaysShowing) ||
        (keyboardPackage != null && packageName == keyboardPackage) ||
        packageName == SYSTEM_UI_PACKAGE
}
