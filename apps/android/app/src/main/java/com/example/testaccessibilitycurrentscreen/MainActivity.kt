package com.example.testaccessibilitycurrentscreen

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView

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

    override fun onResume() {
        super.onResume()
        pushEvents()
    }

    private fun pushEvents() {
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
        }
    }

    private inner class Bridge {
        @JavascriptInterface
        fun onAppReady() {
            runOnUiThread { pushEvents() }
        }

        /** The city's numbers, so the "Ai terminat?" card can say how long until the next building falls. */
        @JavascriptInterface
        fun onCityChanged(points: Int, buildings: Int) {
            CityNumbers.save(this@MainActivity, points, buildings)
        }
    }

    companion object {
        private const val ASSET_HOST = "appassets.androidplatform.net"
        private const val ASSET_ORIGIN = "https://appassets.androidplatform.net"
    }
}
