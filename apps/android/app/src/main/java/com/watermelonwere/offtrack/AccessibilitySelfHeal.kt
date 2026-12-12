package com.watermelonwere.offtrack  // package of this file

import android.Manifest  // import Manifest
import android.content.BroadcastReceiver  // import BroadcastReceiver
import android.content.ComponentName  // import ComponentName
import android.content.Context  // import Context
import android.content.Intent  // import Intent
import android.content.pm.PackageManager  // import PackageManager
import android.provider.Settings  // import Settings
import android.util.Log  // import Log

/**
 * Turns our Accessibility service back on when it dropped out of the system's list. Does nothing unless someone
 * granted WRITE_SECURE_SETTINGS over adb (see README). While granted, it also undoes a switch-off by the user.
 */
object AccessibilitySelfHeal {  // single object, no instances needed

    fun heal(context: Context) {  // turns the service back on if allowed
        if (context.checkSelfPermission(Manifest.permission.WRITE_SECURE_SETTINGS)  // asks whether adb granted us the secure settings permission
            != PackageManager.PERMISSION_GRANTED  // it was not granted
        ) {  // start of the body of: if (context.checkSelfPermission(Manifest.perm
            return  // so do nothing
        }  // end of: if (context.checkSelfPermission(Manifest.perm
        val resolver = context.contentResolver  // handle to the system settings database
        val me = ComponentName(context, InstagramInterceptorService::class.java).flattenToString()  // our service written as "package/class"
        val enabled = Settings.Secure.getString(resolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)  // the list of services currently switched on
        val healed = withService(enabled, me) ?: return  // builds the new list, stops if we are already in it
        Settings.Secure.putString(resolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, healed)  // saves the list with our service added
        Settings.Secure.putInt(resolver, Settings.Secure.ACCESSIBILITY_ENABLED, 1)  // switches accessibility on globally
        Log.d("AccessibilitySelfHeal", "service turned back on")  // writes a line in logcat
    }  // end of: fun heal(context: Context)

    /**
     * The colon separated list [enabled] with [service] ("package/class") appended, or null when it is already
     * there, in full or short ("package/.Class") form.
     */
    fun withService(enabled: String?, service: String): String? {  // returns the new list, or null if nothing changes
        val entries = enabled.orEmpty().split(':').filter { it.isNotBlank() }  // splits the list on ":" and drops empty pieces
        if (entries.any { fullName(it) == fullName(service) }) return null  // already listed, so no duplicate
        return (entries + service).joinToString(":")  // appends our service and joins the list again
    }  // end of: fun withService(enabled: String?, service: St

    private fun fullName(component: String): String {  // expands the short "package/.Class" form
        val packageName = component.substringBefore('/')  // text before the slash
        val className = component.substringAfter('/')  // text after the slash
        return if (className.startsWith('.')) "$packageName/$packageName$className" else component  // a leading dot means "inside the package"
    }  // end of: private fun fullName(component: String): Stri
}  // end of: object AccessibilitySelfHeal

/** Self-heal right after a reboot, before anyone opens the app. */
class BootReceiver : BroadcastReceiver() {  // receiver the system calls after a reboot
    override fun onReceive(context: Context, intent: Intent) {  // runs when the broadcast arrives
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) AccessibilitySelfHeal.heal(context)  // only for the boot event, try the self-heal
    }  // end of: override fun onReceive(context: Context, inte
}  // end of: class BootReceiver : BroadcastReceiver()
