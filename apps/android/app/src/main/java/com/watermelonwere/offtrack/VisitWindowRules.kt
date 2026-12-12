package com.watermelonwere.offtrack  // package of this file

/**
 * Windows that open over Instagram without the user leaving it: our own overlay, the keyboard and Android's
 * System UI (volume panel, status bar, notification shade). The visit goes on underneath, so a 15-minute scroll
 * with the volume panel opened twice stays one interval instead of three (ARCHITECTURE §7: one visit = one session).
 * A locked phone is ended by its own `ACTION_SCREEN_OFF` broadcast, not by these events.
 */
object VisitWindowRules {  // rules about windows that do not end a visit

    const val SYSTEM_UI_PACKAGE = "com.android.systemui"  // package name of Android's System UI

    fun isOverlay(  // true if this window only sits on top of Instagram
        packageName: String,  // app that owns the window
        ownPackage: String,  // our own package
        overlaysShowing: Boolean,  // whether one of our overlays is on screen
        keyboardPackage: String?  // app of the current keyboard, if known
    ): Boolean = (packageName == ownPackage && overlaysShowing) ||  // it is our window while our overlay is shown
        (keyboardPackage != null && packageName == keyboardPackage) ||  // or it is the keyboard
        packageName == SYSTEM_UI_PACKAGE  // or it is System UI
}  // end of: object VisitWindowRules
