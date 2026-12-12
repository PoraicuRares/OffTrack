package com.example.testaccessibilitycurrentscreen

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

data class ReelsSession(val start: Long, val end: Long?)

/** Persists Reels visits as {start, end} epoch-millisecond pairs. `end == null` means ongoing. */
object ReelsEventStore {

    private const val FILE_NAME = "reels_events.json"

    @Synchronized
    fun sessions(context: Context): List<ReelsSession> {
        val file = File(context.filesDir, FILE_NAME)
        if (!file.exists()) return emptyList()
        return try {
            val array = JSONArray(file.readText())
            List(array.length()) { index ->
                when (val item = array.opt(index)) {
                    is JSONObject -> ReelsSession(
                        start = item.getLong("start"),
                        end = if (item.isNull("end")) null else item.getLong("end")
                    )
                    // Legacy format: a bare timestamp means a zero-length visit.
                    is Number -> ReelsSession(item.toLong(), item.toLong())
                    else -> null
                }
            }.filterNotNull()
        } catch (e: Exception) {
            emptyList()
        }
    }

    @Synchronized
    fun openSession(context: Context): ReelsSession? = sessions(context).lastOrNull { it.end == null }

    /** Closes any stale open session, then records a new one starting now. */
    @Synchronized
    fun start(context: Context, start: Long) {
        val closed = sessions(context).map { if (it.end == null) it.copy(end = start) else it }
        write(context, closed + ReelsSession(start, null))
    }

    @Synchronized
    fun closeOpen(context: Context, end: Long) {
        val current = sessions(context)
        if (current.none { it.end == null }) return
        write(context, current.map { if (it.end == null) it.copy(end = end) else it })
    }

    private fun write(context: Context, sessions: List<ReelsSession>) {
        val array = JSONArray()
        sessions.forEach { session ->
            array.put(JSONObject().apply {
                put("start", session.start)
                put("end", session.end ?: JSONObject.NULL)
            })
        }
        File(context.filesDir, FILE_NAME).writeText(array.toString())
    }
}
