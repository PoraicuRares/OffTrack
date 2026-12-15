package com.watermelonwere.offtrack  // package of this file

import android.Manifest  // import Manifest
import android.annotation.SuppressLint  // import SuppressLint
import android.content.ComponentName  // import ComponentName
import android.content.Intent  // import Intent
import android.content.pm.PackageManager  // import PackageManager
import android.content.res.Configuration  // import Configuration
import android.os.Build  // import Build
import android.os.Bundle  // import Bundle
import android.provider.Settings  // import Settings
import android.webkit.JavascriptInterface  // import JavascriptInterface
import android.webkit.WebResourceRequest  // import WebResourceRequest
import android.webkit.WebResourceResponse  // import WebResourceResponse
import android.webkit.WebView  // import WebView
import android.webkit.WebViewClient  // import WebViewClient
import androidx.activity.ComponentActivity  // import ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts  // import ActivityResultContracts
import androidx.core.app.NotificationManagerCompat  // import NotificationManagerCompat
import androidx.core.content.ContextCompat  // import ContextCompat
import androidx.webkit.WebViewAssetLoader  // import WebViewAssetLoader
import org.json.JSONArray  // import JSONArray
import org.json.JSONObject  // import JSONObject

class MainActivity : ComponentActivity() {  // the only screen of the app: a web page in a WebView

    private lateinit var webView: WebView  // the view that shows the web app
    private var pageReady = false  // true once the page is listening
    /** Set by "Alege timpul" over Instagram; sent to the page once it listens. */
    private var openGuardRequested = false  // asks the page to open the Mod calm tab

    private val assetLoader by lazy {  // serves files from the APK as https
        WebViewAssetLoader.Builder()  // builder for the loader
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))  // everything under /assets/ comes from the APK
            .build()  // create it on first use
    }  // end of: private val assetLoader by lazy

    private var openedNotificationsFromUi = false  // true when the user tapped the notification button

    private val requestNotifications = registerForActivityResult(  // permission dialog for notifications
        ActivityResultContracts.RequestPermission()  // standard "request one permission" contract
    ) { granted ->
        val fromUi = openedNotificationsFromUi  // remember whether the user asked for it
        openedNotificationsFromUi = false  // reset for the next attempt
        if (!granted && fromUi && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
        ) {
            openNotificationSettings()  // "Don't ask again" was chosen earlier: send the user to system settings
        }
    }

    @SuppressLint("SetJavaScriptEnabled")  // the JavaScript warning is intentional
    override fun onCreate(savedInstanceState: Bundle?) {  // called when the screen is created
        super.onCreate(savedInstanceState)  // default Android setup

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&  // Android 13+ needs to ask for notifications
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)  // check whether we already have it
            != PackageManager.PERMISSION_GRANTED  // we do not
        ) {  // start of the body of: if (Build.VERSION.SDK_INT >= Build.VERSION_CO
            requestNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)  // show the system dialog
        }  // end of: if (Build.VERSION.SDK_INT >= Build.VERSION_CO

        openGuardRequested = savedInstanceState == null && intent.getBooleanExtra(EXTRA_OPEN_GUARD, false)  // opened from "Alege timpul", first launch only

        webView = WebView(this).apply {  // creates the web view
            val night = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
            setBackgroundColor(if (night) 0xFF161A18.toInt() else 0xFFFAF8F3.toInt())  // match theme while page loads
            settings.javaScriptEnabled = true  // the app is written in JavaScript
            settings.domStorageEnabled = true  // allows localStorage
            webViewClient = object : WebViewClient() {  // controls what the page may load
                override fun shouldInterceptRequest(  // called for every request
                    view: WebView,  // the web view
                    request: WebResourceRequest  // the request
                ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)  // local files are answered from the APK

                override fun shouldOverrideUrlLoading(  // called when the page navigates
                    view: WebView,  // the web view
                    request: WebResourceRequest  // the request
                ): Boolean = request.url.host != ASSET_HOST  // block leaving our own address
            }  // end of: webViewClient = object : WebViewClient()
            addJavascriptInterface(Bridge(), "AndroidBridge")  // exposes Kotlin to JavaScript as AndroidBridge
            loadUrl("$ASSET_ORIGIN/assets/web/index.html")  // loads the app
        }  // end of: webView = WebView(this).apply

        setContentView(webView)  // shows the web view full screen
    }  // end of: override fun onCreate(savedInstanceState: Bun

    override fun onNewIntent(intent: Intent) {  // the activity was already open and got a new intent
        super.onNewIntent(intent)  // default handling
        if (intent.getBooleanExtra(EXTRA_OPEN_GUARD, false)) openGuardRequested = true  // remember the request to open calm mode
    }  // end of: override fun onNewIntent(intent: Intent)

    override fun onResume() {  // every time the user comes back
        super.onResume()  // default handling
        isForeground = true  // MainActivity is now in the foreground
        InstagramInterceptorService.onAppForegrounded()  // close any open Instagram visit or overlay before reading events
        AccessibilitySelfHeal.heal(this)  // turn the service back on if permitted
        pushEvents()  // send fresh data to the page
    }  // end of: override fun onResume()

    override fun onPause() {  // the user is leaving our screen
        isForeground = false  // no longer in the foreground
        super.onPause()  // default handling
    }  // end of: override fun onPause()

    private fun pushEvents() {  // sends visits, decisions and guard state to the page
        GuardStore.settle(this)  // record a finished guard first
        val sessions = ReelsEventStore.sessions(this)  // all Reels visits
        val payload = JSONArray().apply {  // JSON array for them
            sessions.forEach { session ->  // for each visit
                put(JSONObject().apply {  // one object
                    put("start", session.start)  // start time
                    put("end", session.end ?: JSONObject.NULL)  // end time or null
                })  // end of: put(JSONObject().apply
            }  // end of: sessions.forEach { session
        }  // end of: val payload = JSONArray().apply
        val decisions = JSONArray().apply {  // JSON array for decisions
            DecisionStore.decisions(this@MainActivity).forEach { decision ->  // for each decision
                put(JSONObject().apply {  // one object
                    put("at", decision.at)  // time
                    put("kind", decision.kind)  // kind
                })  // end of: put(JSONObject().apply
            }  // end of: DecisionStore.decisions(this@MainActivity).fo
        }  // end of: val decisions = JSONArray().apply
        val open = openGuardRequested && pageReady  // open the tab only when the page can hear it
        if (open) openGuardRequested = false  // ask only once
        val guard = JSONObject().apply {  // guard state object
            put("until", GuardStore.of(this@MainActivity).until(System.currentTimeMillis()))  // when the guard ends, 0 if none
            put("open", open)  // whether to show the Mod calm tab
        }  // end of: val guard = JSONObject().apply
        webView.post {  // run on the web view's thread
            // Decisions first: the page counts both together.
            webView.evaluateJavascript(  // fire an event in the page
                "window.dispatchEvent(new CustomEvent('offtrack-decisions', { detail: $decisions }))",  // the decisions event
                null  // no result needed
            )  // end of: webView.evaluateJavascript
            webView.evaluateJavascript(  // fire an event in the page
                "window.dispatchEvent(new CustomEvent('reels-events', { detail: $payload }))",  // the visits event
                null  // no result needed
            )  // end of: webView.evaluateJavascript
            webView.evaluateJavascript(  // fire an event in the page
                "window.dispatchEvent(new CustomEvent('offtrack-guard', { detail: $guard }))",  // the guard event
                null  // no result needed
            )  // end of: webView.evaluateJavascript
        }  // end of: webView.post
    }  // end of: private fun pushEvents()

    private inner class Bridge {  // functions the web page can call
        @JavascriptInterface  // callable from JavaScript
        fun onAppReady() {  // the page finished loading
            runOnUiThread {  // switch to the UI thread
                pageReady = true  // remember that it listens
                pushEvents()  // send the data
            }  // end of: runOnUiThread
        }  // end of: fun onAppReady()

        /** Starts "Mod calm" for [minutes] (at most 4 h); does nothing while one is running. */
        @JavascriptInterface  // callable from JavaScript
        fun startGuard(minutes: Int) {  // starts the block
            GuardStore.settle(this@MainActivity)  // record an old finished guard first
            GuardStore.of(this@MainActivity).start(minutes, System.currentTimeMillis())  // start a new one
            runOnUiThread { pushEvents() }  // refresh the page
        }  // end of: fun startGuard(minutes: Int)

        /** Dev tab only (testing): ends the running guard now; it counts as a good decision, as when it runs out. */
        @JavascriptInterface  // callable from JavaScript
        fun stopGuard() {  // testing only: stop the block
            GuardStore.of(this@MainActivity).finish(System.currentTimeMillis())  // end it now
            GuardStore.settle(this@MainActivity)  // count it as a good decision
            runOnUiThread { pushEvents() }  // refresh the page
        }  // end of: fun stopGuard()

        /** Dev tab only (testing): forgets the phone's Reels visits and decisions, so the city starts over. */
        @JavascriptInterface  // callable from JavaScript
        fun clearHistory() {  // testing only: wipe the history
            ReelsEventStore.clear(this@MainActivity)  // the visits
            DecisionStore.clear(this@MainActivity)  // the decisions
            runOnUiThread { pushEvents() }  // send the empty lists to the page
        }  // end of: fun clearHistory()

        /** When the running guard ends, epoch ms; 0 = none. */
        @JavascriptInterface  // callable from JavaScript
        fun guardUntil(): Long {  // returns the end time of the block
            if (GuardStore.settle(this@MainActivity)) runOnUiThread { pushEvents() }  // if one just finished, refresh the page
            return GuardStore.of(this@MainActivity).until(System.currentTimeMillis())  // the end time or 0
        }  // end of: fun guardUntil(): Long

        /** The city's numbers in words for the "Ai terminat?" card (see [CityNumbers.save]). */
        @JavascriptInterface  // callable from JavaScript
        fun onCardInfo(json: String) {  // receives the city's numbers
            CityNumbers.save(this@MainActivity, json)  // store them for the card
        }  // end of: fun onCardInfo(json: String)

        /** `{"accessibility": bool, "notifications": bool}`: what the start screen still asks for. */
        @JavascriptInterface  // callable from JavaScript
        fun permissions(): String = JSONObject().apply {  // tells the page which permissions are on
            put("accessibility", accessibilityOn())  // is the service on
            put("notifications", notificationsOn())  // are notifications on
        }.toString()  // as text

        /** Opens the system screen for "accessibility" or "notifications". */
        @JavascriptInterface  // callable from JavaScript
        fun openSettings(which: String) {  // opens a settings screen
            runOnUiThread {  // UI work on the UI thread
                if (which == "notifications" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&  // notifications on Android 13+
                    ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS)  // and not granted yet
                    != PackageManager.PERMISSION_GRANTED  // checks the permission result
                ) {  // start of the body of: if (which == "notifications" && Build.VERSION
                    openedNotificationsFromUi = true  // fall back to settings if the dialog is permanently blocked
                    requestNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)  // show the dialog
                } else if (which == "notifications") {  // otherwise, for notifications
                    openNotificationSettings()  // end of: startActivity
                } else {  // anything else means accessibility
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))  // the accessibility settings
                }  // end of: if (which == "notifications" && Build.VERSION
            }  // end of: runOnUiThread
        }  // end of: fun openSettings(which: String)
    }  // end of: private inner class Bridge

    private fun accessibilityOn(): Boolean {  // is our service switched on
        val enabled = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""  // list of enabled services
        val me = ComponentName(this, InstagramInterceptorService::class.java)  // our service's identifier
        return enabled.split(':').any { ComponentName.unflattenFromString(it) == me }  // is it in the list
    }  // end of: private fun accessibilityOn(): Boolean

    private fun notificationsOn(): Boolean =  // are our notifications allowed
        NotificationManagerCompat.from(this).areNotificationsEnabled()  // asks the system

    private fun openNotificationSettings() {  // opens this app's system notification settings
        startActivity(  // launch settings
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)  // the notification settings
                .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)  // of our app
        )  // end of: startActivity
    }  // end of: private fun openNotificationSettings()

    companion object {  // constants
        const val EXTRA_OPEN_GUARD = "open_guard"  // intent flag that opens calm mode
        @Volatile
        var isForeground = false  // true while MainActivity is resumed
            private set
        private const val ASSET_HOST = "appassets.androidplatform.net"  // fake host for local files
        private const val ASSET_ORIGIN = "https://appassets.androidplatform.net"  // base address of the app
    }  // end of: companion object
}  // end of: class MainActivity : ComponentActivity()
