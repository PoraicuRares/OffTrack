package com.watermelonwere.offtrack  // package of this file

import android.content.Context  // import Context
import java.text.SimpleDateFormat  // import SimpleDateFormat
import java.util.Date  // import Date
import java.util.Locale  // import Locale

/**
 * "Mod calm": a block that ends only when its time passes. The end time is all the state there is, so it survives
 * Instagram, the app and the service being closed. [load] and [save] hold it (0 = none).
 */
class GuardStore(private val load: () -> Long, private val save: (Long) -> Unit) {  // the guard logic, storage is passed in so tests can fake it

    /** When the running guard ends, epoch ms; 0 when none is running. */
    fun until(now: Long): Long = load().takeIf { it > now } ?: 0L  // the end time only if it is still in the future

    /** A running guard is never changed: it can be neither shortened nor pushed past [MAX_MINUTES]. */
    fun start(minutes: Int, now: Long) = synchronized(LOCK) {  // starts a guard of the given length
        if (minutes > 0 && until(now) == 0L) save(now + minutes.coerceAtMost(MAX_MINUTES) * 60_000L)  // only if none runs, capped at the maximum, converted to ms
    }  // end of: fun start(minutes: Int, now: Long) = synchron

    /** Dev tab only: a running guard ends at [now], so it settles like one that ran out. */
    fun finish(now: Long) = synchronized(LOCK) {  // ends the running guard now
        if (until(now) != 0L) save(now)  // moves the end time to now
    }  // end of: fun finish(now: Long) = synchronized(LOCK)

    /** The end time of a guard that has run out, returned once. */
    fun takeFinished(now: Long): Long? = synchronized(LOCK) {  // hands out a finished guard exactly once
        val end = load()  // the stored end time
        if (end == 0L || end > now) return null  // none stored, or still running
        save(0L)  // clears it so it is not counted twice
        end  // returns when it ended
    }  // end of: fun takeFinished(now: Long): Long? = synchron

    companion object {  // shared constants and helpers
        const val MAX_MINUTES = 240  // longest guard, 4 hours
        private const val PREFS = "guard"  // name of the preferences file
        private const val KEY = "guardUntilMs"  // key of the end time
        private val LOCK = Any()  // lock shared by all instances

        fun of(context: Context): GuardStore {  // builds a store backed by the phone's preferences
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)  // opens the private preferences
            return GuardStore({ prefs.getLong(KEY, 0L) }, { prefs.edit().putLong(KEY, it).apply() })  // wires reading and writing of the end time
        }  // end of: fun of(context: Context): GuardStore

        /** A finished guard is one good decision, dated when it ran out. True when one was just recorded. */
        fun settle(context: Context): Boolean {  // records a finished guard as a decision
            val end = of(context).takeFinished(System.currentTimeMillis()) ?: return false  // takes the finished guard, stops if there is none
            DecisionStore.add(context, "calm", end)  // adds a "calm" decision dated at the end time
            return true  // something was recorded
        }  // end of: fun settle(context: Context): Boolean

        fun blockedText(until: Long): String =  // text shown on the blocking screen
            "Mod calm activ până ${SimpleDateFormat("HH:mm", Locale.ROOT).format(Date(until))}. Mesajele rămân libere."  // includes the end time as hours and minutes
    }  // end of: companion object
}  // end of: class GuardStore(private val load: () -> Long
