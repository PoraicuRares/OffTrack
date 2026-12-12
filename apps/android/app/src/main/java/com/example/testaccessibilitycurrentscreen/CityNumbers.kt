package com.example.testaccessibilitycurrentscreen

import android.content.Context

/** The city's numbers as the web last reported them (`AndroidBridge.onCityChanged`), for the "Ai terminat?" text. */
object CityNumbers {

    private const val PREFS = "city_numbers"
    private const val POINTS = "points"
    private const val BUILDINGS = "buildings"
    private const val POINTS_PER_RUIN = 10
    private const val MINUTES_PER_POINT = 2 // by day; at night a point comes faster, so this is the safe upper bound

    fun save(context: Context, points: Int, buildings: Int) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putInt(POINTS, points)
            .putInt(BUILDINGS, buildings)
            .apply()
    }

    /** Minutes of aimless time until the next building falls, or null while unknown or when everything has fallen. */
    fun minutesToNextRuin(context: Context): Int? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!prefs.contains(POINTS) || !prefs.contains(BUILDINGS)) return null
        val points = prefs.getInt(POINTS, 0)
        if (points >= prefs.getInt(BUILDINGS, 0) * POINTS_PER_RUIN) return null
        return (POINTS_PER_RUIN - points % POINTS_PER_RUIN) * MINUTES_PER_POINT
    }
}
