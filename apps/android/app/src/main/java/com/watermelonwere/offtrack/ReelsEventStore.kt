package com.watermelonwere.offtrack  // package of this file

import android.content.Context  // import Context
import org.json.JSONArray  // import JSONArray
import org.json.JSONObject  // import JSONObject
import java.io.File  // import File

data class ReelsSession(val start: Long, val end: Long?)  // one visit: start time and end time (null while open)

/** Persists Reels visits as {start, end} epoch-millisecond pairs. `end == null` means ongoing. */
object ReelsEventStore {  // reads and writes visits on the phone

    private const val FILE_NAME = "reels_events.json"  // file in the app's private storage

    @Synchronized  // one thread at a time
    fun sessions(context: Context): List<ReelsSession> {  // returns all saved visits
        val file = File(context.filesDir, FILE_NAME)  // points to the file
        if (!file.exists()) return emptyList()  // nothing saved yet
        return try {  // reading may fail on a damaged file
            val array = JSONArray(file.readText())  // parses the file as a JSON array
            List(array.length()) { index ->  // goes through every element
                when (val item = array.opt(index)) {  // checks what kind of element it is
                    is JSONObject -> ReelsSession(  // the normal format, an object
                        start = item.getLong("start"),  // reads the start time
                        end = if (item.isNull("end")) null else item.getLong("end")  // reads the end time, keeping null as null
                    )  // end of: is JSONObject -> ReelsSession
                    // Legacy format: a bare timestamp means a zero-length visit.
                    is Number -> ReelsSession(item.toLong(), item.toLong())  // old number format
                    else -> null  // anything else is skipped
                }  // end of: when (val item = array.opt(index))
            }.filterNotNull()  // removes the skipped elements
        } catch (e: Exception) {  // the file could not be read or parsed
            emptyList()  // treat it as empty
        }  // end of: return try
    }  // end of: fun sessions(context: Context): List<ReelsSes

    @Synchronized  // one thread at a time
    fun openSession(context: Context): ReelsSession? = sessions(context).lastOrNull { it.end == null }  // the latest visit that has no end yet

    /** Closes any stale open session, then records a new one starting now. */
    @Synchronized  // one thread at a time
    fun start(context: Context, start: Long) {  // starts a new visit
        val closed = sessions(context).map { if (it.end == null) it.copy(end = start) else it }  // gives any forgotten open visit an end
        write(context, closed + ReelsSession(start, null))  // saves them with the new open visit
    }  // end of: fun start(context: Context, start: Long)

    @Synchronized  // one thread at a time
    fun closeOpen(context: Context, end: Long) {  // ends the open visit
        val current = sessions(context)  // loads the visits
        if (current.none { it.end == null }) return  // nothing is open
        write(context, current.map { if (it.end == null) it.copy(end = end) else it })  // sets the end time and saves
    }  // end of: fun closeOpen(context: Context, end: Long)

    /** Dev tab only (testing): forgets every visit. */
    @Synchronized  // one thread at a time
    fun clear(context: Context) {  // deletes all visits
        File(context.filesDir, FILE_NAME).delete()  // no file = no visits
    }  // end of: fun clear(context: Context)

    private fun write(context: Context, sessions: List<ReelsSession>) {  // writes the whole list to disk
        val array = JSONArray()  // new JSON array
        sessions.forEach { session ->  // one object per visit
            array.put(JSONObject().apply {  // adds it to the array
                put("start", session.start)  // stores the start
                put("end", session.end ?: JSONObject.NULL)  // stores the end, or JSON null
            })  // end of: array.put(JSONObject().apply
        }  // end of: sessions.forEach { session
        File(context.filesDir, FILE_NAME).writeText(array.toString())  // overwrites the file
    }  // end of: private fun write(context: Context, sessions:
}  // end of: object ReelsEventStore
