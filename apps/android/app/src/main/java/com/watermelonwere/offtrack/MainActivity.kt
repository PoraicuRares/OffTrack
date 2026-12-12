package com.watermelonwere.offtrack

import android.Manifest
import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private var pageReady = false
    /** Set by "Alege timpul" over Instagram; sent to the page once it listens. */
    private var openGuardRequested = false

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    private val requestNotifications = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            requestNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }

        openGuardRequested = savedInstanceState == null && intent.getBooleanExtra(EXTRA_OPEN_GUARD, false)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean = request.url.host != ASSET_HOST
            }
            addJavascriptInterface(Bridge(), "AndroidBridge")
            loadUrl("$ASSET_ORIGIN/assets/web/index.html")
        }

        setContentView(webView)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.getBooleanExtra(EXTRA_OPEN_GUARD, false)) openGuardRequested = true
    }

    override fun onResume() {
        super.onResume()
        AccessibilitySelfHeal.heal(this)
        pushEvents()
    }

    private fun pushEvents() {
        GuardStore.settle(this)
        val sessions = ReelsEventStore.sessions(this)
        val payload = JSONArray().apply {
            sessions.forEach { session ->
                put(JSONObject().apply {
                    put("start", session.start)
                    put("end", session.end ?: JSONObject.NULL)
                })
            }
        }
        val decisions = JSONArray().apply {
            DecisionStore.decisions(this@MainActivity).forEach { decision ->
                put(JSONObject().apply {
                    put("at", decision.at)
                    put("kind", decision.kind)
                })
            }
        }
        val open = openGuardRequested && pageReady
        if (open) openGuardRequested = false
        val guard = JSONObject().apply {
            put("until", GuardStore.of(this@MainActivity).until(System.currentTimeMillis()))
            put("open", open)
        }
        webView.post {
            // Decisions first: the page counts both together.
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('busola-decisions', { detail: $decisions }))",
                null
            )
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('reels-events', { detail: $payload }))",
                null
            )
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('busola-guard', { detail: $guard }))",
                null
            )
        }
    }

    private inner class Bridge {
        @JavascriptInterface
        fun onAppReady() {
            runOnUiThread {
                pageReady = true
                pushEvents()
            }
        }

        /** Starts "Paza" for [minutes] (at most 4 h); does nothing while one is running. */
        @JavascriptInterface
        fun startGuard(minutes: Int) {
            GuardStore.settle(this@MainActivity)
            GuardStore.of(this@MainActivity).start(minutes, System.currentTimeMillis())
            runOnUiThread { pushEvents() }
        }

        /** Dev tab only (testing): ends the running guard now; it counts as a good decision, as when it runs out. */
        @JavascriptInterface
        fun stopGuard() {
            GuardStore.of(this@MainActivity).finish(System.currentTimeMillis())
            GuardStore.settle(this@MainActivity)
            runOnUiThread { pushEvents() }
        }

        /** When the running guard ends, epoch ms; 0 = none. */
        @JavascriptInterface
        fun guardUntil(): Long {
            if (GuardStore.settle(this@MainActivity)) runOnUiThread { pushEvents() }
            return GuardStore.of(this@MainActivity).until(System.currentTimeMillis())
        }

        /** The city's numbers in words for the "Ai terminat?" card (see [CityNumbers.save]). */
        @JavascriptInterface
        fun onCardInfo(json: String) {
            CityNumbers.save(this@MainActivity, json)
        }

        /** `{"accessibility": bool, "notifications": bool}`: what the start screen still asks for. */
        @JavascriptInterface
        fun permissions(): String = JSONObject().apply {
            put("accessibility", accessibilityOn())
            put("notifications", notificationsOn())
        }.toString()

        /** Opens the system screen for "accessibility" or "notifications". */
        @JavascriptInterface
        fun openSettings(which: String) {
            runOnUiThread {
                if (which == "notifications" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED
                ) {
                    requestNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else if (which == "notifications") {
                    startActivity(
                        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    )
                } else {
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                }
            }
        }
    }

    private fun accessibilityOn(): Boolean {
        val enabled = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
        val me = ComponentName(this, InstagramInterceptorService::class.java)
        return enabled.split(':').any { ComponentName.unflattenFromString(it) == me }
    }

    private fun notificationsOn(): Boolean =
        NotificationManagerCompat.from(this).areNotificationsEnabled()

    companion object {
        const val EXTRA_OPEN_GUARD = "open_guard"
        private const val ASSET_HOST = "appassets.androidplatform.net"
        private const val ASSET_ORIGIN = "https://appassets.androidplatform.net"
    }
}
