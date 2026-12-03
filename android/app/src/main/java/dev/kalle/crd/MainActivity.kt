package dev.kalle.crd

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Log
import android.view.Gravity
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.ByteArrayInputStream

/** The current web game, packaged locally. No separate game state or rules. */
class MainActivity : ComponentActivity() {
    companion object {
        // Keep the published origin so room invitations and relay origin checks
        // continue to use CRD's existing public URL. These paths are served from
        // this APK, including on the very first launch without networking.
        private const val ORIGIN = "https://ka2le.github.io"
        private const val GAME_URL = "$ORIGIN/CRD/"
        private const val BACK_SCRIPT = """
            (() => {
              const inspect = document.querySelector('.card-inspect');
              if (inspect) {
                inspect.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
                inspect.click();
                return true;
              }
              const close = [...document.querySelectorAll('.sheet')].at(-1)?.querySelector('button[aria-label="Close"]');
              if (close) {
                close.click();
                return true;
              }
              if (document.querySelector('.screen-menu__popover')) {
                document.querySelector('[aria-label="Open menu"]')?.click();
                return true;
              }
              return false;
            })()
        """
        private const val NATIVE_SCRIPT = """
            (() => {
              if (!window.CRDAndroid || window.__crdNativeReady) return;
              window.__crdNativeReady = true;
              let sequence = 0;
              const pending = new Map();
              CRDAndroid.onmessage = ({ data }) => {
                const message = JSON.parse(data);
                const callback = pending.get(message.id);
                if (!callback) return;
                pending.delete(message.id);
                message.error ? callback.reject(new Error(message.error)) : callback.resolve();
              };
              const send = (type, text) => new Promise((resolve, reject) => {
                const id = ++sequence;
                pending.set(id, { resolve, reject });
                CRDAndroid.postMessage(JSON.stringify({ id, type, text }));
              });
              Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
                writeText: text => send('copy', String(text))
              }});
              window.print = () => { send('print').catch(console.error); };
            })();
        """
    }

    private var gameView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        createGameView()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val view = gameView
                if (view == null) { moveTaskToBack(true); return }
                view.evaluateJavascript(BACK_SCRIPT) { handled ->
                    if (handled != "true") moveTaskToBack(true)
                }
            }
        })
        enterFullscreen()
    }

    private fun isGame(uri: Uri): Boolean = uri.scheme == "https" &&
        uri.host == "ka2le.github.io" && uri.port == -1 && uri.path?.startsWith("/CRD/") == true

    @SuppressLint("SetJavaScriptEnabled")
    private fun createGameView() {
        val view = WebView(this)
        gameView = view
        view.setBackgroundColor(Color.rgb(13, 22, 38))
        view.overScrollMode = WebView.OVER_SCROLL_NEVER
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
        }
        val assets = WebViewAssetLoader.AssetsPathHandler(this)
        val loader = WebViewAssetLoader.Builder().setDomain("ka2le.github.io")
            .addPathHandler("/CRD/") { path -> assets.handle(path.ifEmpty { "index.html" }) }
            .build()
        view.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (!isGame(request.url)) return null
                return loader.shouldInterceptRequest(request.url) ?: WebResourceResponse(
                    "text/plain", "UTF-8", 404, "Not Found", emptyMap(),
                    ByteArrayInputStream("Missing bundled game asset".toByteArray()))
            }
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (isGame(request.url)) return false
                if (request.isForMainFrame && request.url.scheme in setOf("https", "http", "mailto")) {
                    try { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                    catch (_: ActivityNotFoundException) {
                        Toast.makeText(this@MainActivity, "No app can open this link", Toast.LENGTH_SHORT).show()
                    }
                }
                return request.isForMainFrame
            }
            override fun onPageFinished(view: WebView, url: String) {
                if (isGame(Uri.parse(url))) view.evaluateJavascript(NATIVE_SCRIPT, null)
            }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) showRecovery("CRD could not open the bundled game.")
            }
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                showRecovery("CRD's game view stopped. Reopen your saved game.")
                return true
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                if (BuildConfig.DEBUG) Log.d("CRDWeb", "${message.message()} (${message.sourceId()}:${message.lineNumber()})")
                return true
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(view, "CRDAndroid", setOf(ORIGIN)) { _, message, origin, mainFrame, reply ->
                if (!mainFrame || origin.toString().trimEnd('/') != ORIGIN || !isGame(Uri.parse(view.url ?: ""))) return@addWebMessageListener
                val command = runCatching { JSONObject(message.data ?: "") }.getOrNull() ?: return@addWebMessageListener
                val result = JSONObject().put("id", command.optInt("id"))
                try {
                    when (command.optString("type")) {
                        "copy" -> getSystemService(ClipboardManager::class.java)
                            .setPrimaryClip(ClipData.newPlainText("CRD", command.optString("text")))
                        "print" -> getSystemService(PrintManager::class.java).print("CRD collection",
                            view.createPrintDocumentAdapter("CRD collection"), PrintAttributes.Builder().build())
                        else -> result.put("error", "Unknown game action")
                    }
                } catch (error: Exception) {
                    result.put("error", error.message ?: "Android could not complete this action")
                }
                reply.postMessage(result.toString())
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                WebViewCompat.addDocumentStartJavaScript(view, NATIVE_SCRIPT, setOf(ORIGIN))
            }
        }
        val surface = FrameLayout(this).apply {
            setBackgroundColor(Color.rgb(13, 22, 38))
            addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        }
        setContentView(surface)
        // Protect the game's existing edge controls from cutouts, window captions
        // and the keyboard. Hidden system bars reserve no extra empty space.
        ViewCompat.setOnApplyWindowInsetsListener(surface) { target, insets ->
            val safe = insets.getInsets(WindowInsetsCompat.Type.displayCutout() or
                WindowInsetsCompat.Type.captionBar() or WindowInsetsCompat.Type.ime())
            target.setPadding(safe.left, safe.top, safe.right, safe.bottom)
            insets
        }
        ViewCompat.requestApplyInsets(surface)
        view.loadUrl(GAME_URL)
    }

    private fun showRecovery(message: String) {
        val old = gameView
        gameView = null
        (old?.parent as? ViewGroup)?.removeView(old)
        old?.destroy()
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(32, 32, 32, 32)
            setBackgroundColor(Color.rgb(13, 22, 38))
            addView(TextView(context).apply { text = message; setTextColor(Color.rgb(216, 188, 131)); textSize = 18f })
            addView(Button(context).apply { text = "Reopen game"; setOnClickListener { createGameView(); enterFullscreen() } })
        }
        setContentView(panel)
    }

    private fun enterFullscreen() {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }
    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterFullscreen()
    }
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        enterFullscreen()
        gameView?.let { ViewCompat.requestApplyInsets(it.parent as android.view.View) }
    }
    override fun onResume() { super.onResume(); gameView?.onResume() }
    override fun onPause() { gameView?.onPause(); super.onPause() }
    override fun onDestroy() {
        gameView?.let { (it.parent as? ViewGroup)?.removeView(it); it.destroy() }
        gameView = null
        super.onDestroy()
    }
}
