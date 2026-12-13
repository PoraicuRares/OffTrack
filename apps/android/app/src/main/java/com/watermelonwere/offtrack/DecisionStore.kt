package com.watermelonwere.offtrack  // package of this file

import android.content.Context  // import Context
import org.json.JSONArray  // import JSONArray
import org.json.JSONObject  // import JSONObject
import java.io.File  // import File

/** A button pressed on "Ai terminat?": `kind` is "leave" or "calm"; `at` is epoch milliseconds. */
data class Decision(val at: Long, val kind: String)  // one decision: when and which button

/** Persists the decisions the user made, so the city (web) can count them. Same style as [ReelsEventStore]. */
object DecisionStore {  // reads and writes decisions on the phone

    private const val FILE_NAME = "decisions.json"  // file in the app's private storage

    @Synchronized  // one thread at a time
    fun decisions(context: Context): List<Decision> {  // returns all saved decisions
        val file = File(context.filesDir, FILE_NAME)  // points to the file
        if (!file.exists()) return emptyList()  // nothing saved yet
        return try {  // reading may fail on a damaged file
            val array = JSONArray(file.readText())  // parses the file as a JSON array
            List(array.length()) { index ->  // builds a list with one entry per element
                val item = array.getJSONObject(index)  // the JSON object at this position
                Decision(at = item.getLong("at"), kind = item.getString("kind"))  // turns it into a Decision
            }  // end of: List(array.length()) { index
        } catch (e: Exception) {  // the file could not be read or parsed
            emptyList()  // treat it as empty
        }  // end of: return try
    }  // end of: fun decisions(context: Context): List<Decisio

    @Synchronized  // one thread at a time
    fun add(context: Context, kind: String, at: Long = System.currentTimeMillis()) {  // saves a new decision, by default dated now
        val array = JSONArray()  // new JSON array to write
        (decisions(context) + Decision(at, kind)).forEach { decision ->  // old decisions plus the new one
            array.put(JSONObject().apply {  // adds one JSON object
                put("at", decision.at)  // stores the time
                put("kind", decision.kind)  // stores the kind
            })  // end of: array.put(JSONObject().apply
        }  // end of: (decisions(context) + Decision(at, kind)).for
        File(context.filesDir, FILE_NAME).writeText(array.toString())  // overwrites the file with the new list
    }  // end of: fun add(context: Context, kind: String, at: L

    /** Dev tab only (testing): forgets every decision. */
    @Synchronized  // one thread at a time
    fun clear(context: Context) {  // deletes all decisions
        File(context.filesDir, FILE_NAME).delete()  // no file = no decisions
    }  // end of: fun clear(context: Context)
}  // end of: object DecisionStore
