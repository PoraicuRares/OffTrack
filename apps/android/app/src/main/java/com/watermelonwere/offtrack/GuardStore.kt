package com.watermelonwere.offtrack

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * "Paza": a block that ends only when its time passes. The end time is all the state there is, so it survives
 * Instagram, the app and the service being closed. [load] and [save] hold it (0 = none).
 */
class GuardStore(private val load: () -> Long, private val save: (Long) -> Unit) {

    /** When the running guard ends, epoch ms; 0 when none is running. */
    fun until(now: Long): Long = load().takeIf { it > now } ?: 0L

    /** A running guard is never changed: it can be neither shortened nor pushed past [MAX_MINUTES]. */
    fun start(minutes: Int, now: Long) = synchronized(LOCK) {
        if (minutes > 0 && until(now) == 0L) save(now + minutes.coerceAtMost(MAX_MINUTES) * 60_000L)
    }

    /** Dev tab only: a running guard ends at [now], so it settles like one that ran out. */
    fun finish(now: Long) = synchronized(LOCK) {
        if (until(now) != 0L) save(now)
    }

    /** The end time of a guard that has run out, returned once. */
    fun takeFinished(now: Long): Long? = synchronized(LOCK) {
        val end = load()
        if (end == 0L || end > now) return null
        save(0L)
        end
    }

    companion object {
        const val MAX_MINUTES = 240
        private const val PREFS = "guard"
        private const val KEY = "guardUntilMs"
        private val LOCK = Any()

        fun of(context: Context): GuardStore {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            return GuardStore({ prefs.getLong(KEY, 0L) }, { prefs.edit().putLong(KEY, it).apply() })
        }

        /** A finished guard is one good decision, dated when it ran out. True when one was just recorded. */
        fun settle(context: Context): Boolean {
            val end = of(context).takeFinished(System.currentTimeMillis()) ?: return false
            DecisionStore.add(context, "calm", end)
            return true
        }

        fun blockedText(until: Long): String =
            "Paza activă până ${SimpleDateFormat("HH:mm", Locale.ROOT).format(Date(until))}. Mesajele rămân libere."
    }
}
