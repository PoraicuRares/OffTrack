package com.example.testaccessibilitycurrentscreen

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** A button pressed on "Ai terminat?": `kind` is "leave" or "calm"; `at` is epoch milliseconds. */
data class Decision(val at: Long, val kind: String)

/** Persists the decisions the user made, so the city (web) can count them. Same style as [ReelsEventStore]. */
object DecisionStore {

    private const val FILE_NAME = "decisions.json"

    @Synchronized
    fun decisions(context: Context): List<Decision> {
        val file = File(context.filesDir, FILE_NAME)
        if (!file.exists()) return emptyList()
        return try {
            val array = JSONArray(file.readText())
            List(array.length()) { index ->
                val item = array.getJSONObject(index)
                Decision(at = item.getLong("at"), kind = item.getString("kind"))
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    @Synchronized
    fun add(context: Context, kind: String, at: Long = System.currentTimeMillis()) {
        val array = JSONArray()
        (decisions(context) + Decision(at, kind)).forEach { decision ->
            array.put(JSONObject().apply {
                put("at", decision.at)
                put("kind", decision.kind)
            })
        }
        File(context.filesDir, FILE_NAME).writeText(array.toString())
    }
}
