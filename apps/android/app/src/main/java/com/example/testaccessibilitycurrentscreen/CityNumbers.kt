package com.example.testaccessibilitycurrentscreen

import android.content.Context
import org.json.JSONObject

/**
 * What the web last told about the city (`AndroidBridge.onCardInfo`), for the "Ai terminat?" text. The web owns the
 * rules, so nothing here computes them: it only words the numbers it got.
 */
object CityNumbers {

    private const val PREFS = "city_numbers"
    private const val MINUTES = "minutes_to_ruin"
    private const val DECISIONS = "decisions"
    private const val PER_BUILDING = "per_building"
    private const val NEXT_GOOD_AT = "next_good_at"
    private const val MAX_WAIT_MIN = 30

    /** `{ minutesToRuin: number | null, decisions: number, perBuilding: number, nextGoodAt: number }` */
    fun save(context: Context, json: String) {
        val info = runCatching { JSONObject(json) }.getOrNull() ?: return
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putInt(MINUTES, if (info.isNull("minutesToRuin")) -1 else info.optInt("minutesToRuin", -1))
            .putInt(DECISIONS, info.optInt("decisions", 0))
            .putInt(PER_BUILDING, info.optInt("perBuilding", 3))
            .putLong(NEXT_GOOD_AT, info.optLong("nextGoodAt", 0))
            .apply()
    }

    /** Minutes of Reels until the next building falls, or null while unknown or when everything has fallen. */
    fun minutesToNextRuin(context: Context): Int? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(MINUTES, -1).takeIf { it >= 0 }

    /** The card's text: what staying costs and what "Gata, ies" brings right now. */
    fun cardBody(context: Context, minutes: Int?, now: Long = System.currentTimeMillis()): String {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        return cardBody(
            minutes,
            prefs.getInt(DECISIONS, 0),
            prefs.getInt(PER_BUILDING, 3),
            prefs.getLong(NEXT_GOOD_AT, 0),
            now
        )
    }

    fun cardBody(minutes: Int?, decisions: Int, perBuilding: Int, nextGoodAt: Long, now: Long): String {
        val cost = if (minutes == null) {
            "Orașul tău se strică cât stai aici."
        } else {
            "Încă ~$minutes min pe Reels și cade o clădire din orașul tău."
        }
        // A wait is never longer than the 30-min gap; anything else is a clock mix-up and is ignored.
        val waitMin = ((nextGoodAt - now + 59_999) / 60_000).toInt().takeIf { it <= MAX_WAIT_MIN } ?: 0
        val gain = when {
            waitMin > 0 -> "„Gata, ies” contează din nou ca decizie bună peste $waitMin min."
            decisions + 1 >= perBuilding -> "„Gata, ies” acum ridică o clădire nouă!"
            else -> "„Gata, ies” acum = decizia ${decisions + 1} din $perBuilding pentru o clădire nouă."
        }
        return "$cost\n$gain"
    }
}
