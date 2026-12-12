package com.watermelonwere.offtrack

import android.Manifest
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import android.util.Log

/**
 * Turns our Accessibility service back on when it dropped out of the system's list. Does nothing unless someone
 * granted WRITE_SECURE_SETTINGS over adb (see README). While granted, it also undoes a switch-off by the user.
 */
object AccessibilitySelfHeal {

    fun heal(context: Context) {
        if (context.checkSelfPermission(Manifest.permission.WRITE_SECURE_SETTINGS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        val resolver = context.contentResolver
        val me = ComponentName(context, InstagramInterceptorService::class.java).flattenToString()
        val enabled = Settings.Secure.getString(resolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
        val healed = withService(enabled, me) ?: return
        Settings.Secure.putString(resolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, healed)
        Settings.Secure.putInt(resolver, Settings.Secure.ACCESSIBILITY_ENABLED, 1)
        Log.d("AccessibilitySelfHeal", "service turned back on")
    }

    /**
     * The colon separated list [enabled] with [service] ("package/class") appended, or null when it is already
     * there, in full or short ("package/.Class") form.
     */
    fun withService(enabled: String?, service: String): String? {
        val entries = enabled.orEmpty().split(':').filter { it.isNotBlank() }
        if (entries.any { fullName(it) == fullName(service) }) return null
        return (entries + service).joinToString(":")
    }

    private fun fullName(component: String): String {
        val packageName = component.substringBefore('/')
        val className = component.substringAfter('/')
        return if (className.startsWith('.')) "$packageName/$packageName$className" else component
    }
}

/** Self-heal right after a reboot, before anyone opens the app. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) AccessibilitySelfHeal.heal(context)
    }
}
