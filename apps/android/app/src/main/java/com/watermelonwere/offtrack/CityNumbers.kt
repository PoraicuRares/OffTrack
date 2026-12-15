package com.watermelonwere.offtrack  // package of this file

import android.content.Context  // import Context
import org.json.JSONObject  // import JSONObject

/**
 * What the web last told about the city (`AndroidBridge.onCardInfo`), for the "Ai terminat?" text. The web owns the
 * rules, so nothing here computes them: it only words the numbers it got.
 */
object CityNumbers {  // keeps the city's numbers for the card text

    private const val PREFS = "city_numbers"  // name of the preferences file
    private const val MINUTES = "minutes_to_ruin"  // key: minutes until a building falls
    private const val DECISIONS = "decisions"  // key: good decisions so far
    private const val PER_BUILDING = "per_building"  // key: decisions needed per building
    private const val NEXT_GOOD_AT = "next_good_at"  // key: when the next decision counts again
    private const val MAX_WAIT_MIN = 30  // longest believable wait, in minutes

    /** `{ minutesToRuin: number | null, decisions: number, perBuilding: number, nextGoodAt: number }` */
    fun save(context: Context, json: String) {  // saves the numbers sent by the web page
        val info = runCatching { JSONObject(json) }.getOrNull() ?: return  // parses the JSON, ignores bad input
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()  // opens the preferences for editing
            .putInt(MINUTES, if (info.isNull("minutesToRuin")) -1 else info.optInt("minutesToRuin", -1))  // minutes to ruin, -1 when unknown
            .putInt(DECISIONS, info.optInt("decisions", 0))  // decisions made
            .putInt(PER_BUILDING, info.optInt("perBuilding", 3))  // decisions per building, 3 by default
            .putLong(NEXT_GOOD_AT, info.optLong("nextGoodAt", 0))  // time of the next counting decision
            .apply()  // writes in the background
    }  // end of: fun save(context: Context, json: String)

    /** Minutes of Reels until the next building falls, or null while unknown or when everything has fallen. */
    fun minutesToNextRuin(context: Context): Int? =  // reads the minutes to ruin
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(MINUTES, -1).takeIf { it >= 0 }  // returns null for the "unknown" value

    /** The card's text: what staying costs and what "Gata, ies" brings right now. */
    fun cardBody(context: Context, minutes: Int?, now: Long = System.currentTimeMillis()): String {  // builds the card text from the saved numbers
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)  // opens the preferences
        return cardBody(  // calls the pure version below
            minutes,  // minutes to ruin
            prefs.getInt(DECISIONS, 0),  // decisions made
            prefs.getInt(PER_BUILDING, 3),  // decisions per building
            prefs.getLong(NEXT_GOOD_AT, 0),  // next counting time
            now  // current time
        )  // end of: return cardBody
    }  // end of: fun cardBody(context: Context, minutes: Int?,

    fun cardBody(minutes: Int?, decisions: Int, perBuilding: Int, nextGoodAt: Long, now: Long): String {  // pure version of the text, easy to test
        val cost = if (minutes == null) {  // first sentence: the cost of staying
            "Your city gets damaged while you stay here."  // unknown number of minutes
        } else {  // otherwise say how many minutes are left
            "~$minutes more min on the feed and a building in your city falls."  // otherwise say how many minutes are left before a building falls
        }  // end of: val cost = if (minutes == null)
        // A wait is never longer than the 30-min gap; anything else is a clock mix-up and is ignored.
        val waitMin = ((nextGoodAt - now + 59_999) / 60_000).toInt().takeIf { it <= MAX_WAIT_MIN } ?: 0  // minutes to wait, rounded up, 0 if implausible
        val gain = when {  // second sentence: the gain of leaving
            waitMin > 0 -> "“Done, I'm out” counts as a good decision again in $waitMin min."  // leaving now does not count yet
            decisions + 1 >= perBuilding -> "“Done, I'm out” now builds a new building!"  // this decision completes a building
            else -> "“Done, I'm out” now = decision ${decisions + 1} of $perBuilding for a new building."  // show the progress towards the next building
        }  // end of: val gain = when
        return "$cost\n$gain"  // the two sentences on two lines
    }  // end of: fun cardBody(minutes: Int?, decisions: Int, p
}  // end of: object CityNumbers
