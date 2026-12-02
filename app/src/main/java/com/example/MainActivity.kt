package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color as ComposeColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.IOException

class MainActivity : ComponentActivity() {

  private var webView: WebView? = null
  private var loadError by mutableStateOf<String?>(null)
  private val localHost = "felixgames.local"
  private val entryUrl = "https://$localHost/index.html"

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    applyImmersiveFullscreen()

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          val wv = webView
          if (wv != null) {
            wv.evaluateJavascript(
              "(function(){ return (window.onFelixBackPressed ? window.onFelixBackPressed() : 'default'); })()"
            ) { result ->
              val cleaned = result?.replace("\"", "") ?: "default"
              if (cleaned == "exit") {
                finish()
              } else if (cleaned == "default" && wv.canGoBack()) {
                wv.goBack()
              }
            }
          } else {
            finish()
          }
        }
      },
    )

    setContent {
      FelixGamesHostScreen(
        errorText = loadError,
        onRetry = {
          loadError = null
          webView?.loadUrl(entryUrl)
        },
        createWebView = { context -> createConfiguredWebView(context) },
      )
    }
  }

  override fun onResume() {
    super.onResume()
    applyImmersiveFullscreen()
    webView?.onResume()
  }

  override fun onPause() {
    webView?.onPause()
    super.onPause()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      applyImmersiveFullscreen()
    }
  }

  override fun onDestroy() {
    webView?.apply {
      stopLoading()
      destroy()
    }
    webView = null
    super.onDestroy()
  }

  private fun applyImmersiveFullscreen() {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      val lp = window.attributes
      lp.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
      window.attributes = lp
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.hide(WindowInsetsCompat.Type.systemBars())
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE

    @Suppress("DEPRECATION")
    window.decorView.systemUiVisibility =
      (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
        View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
        View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
        View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
        View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
        View.SYSTEM_UI_FLAG_FULLSCREEN)
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun createConfiguredWebView(context: Context): WebView {
    webView?.let { existing ->
      (existing.parent as? ViewGroup)?.removeView(existing)
      return existing
    }

    val wv =
      WebView(context).apply {
        layoutParams =
          ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
          )
        setBackgroundColor(Color.parseColor("#060D17"))
        setLayerType(View.LAYER_TYPE_HARDWARE, null)
        isHorizontalScrollBarEnabled = false
        isVerticalScrollBarEnabled = false
        overScrollMode = View.OVER_SCROLL_NEVER

        settings.apply {
          javaScriptEnabled = true
          domStorageEnabled = true
          databaseEnabled = true
          mediaPlaybackRequiresUserGesture = false
          useWideViewPort = true
          loadWithOverviewMode = true
          setSupportZoom(false)
          builtInZoomControls = false
          displayZoomControls = false
          allowFileAccess = false
          allowContentAccess = false
          mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
          cacheMode = WebSettings.LOAD_DEFAULT
        }

        addJavascriptInterface(FelixNativeBridge(), "FelixNative")

        webChromeClient =
          object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
              return true
            }
          }

        webViewClient =
          object : WebViewClient() {
            override fun shouldInterceptRequest(
              view: WebView?,
              request: WebResourceRequest?,
            ): WebResourceResponse? {
              val uri = request?.url ?: return null
              if (uri.host != localHost) return null
              return serveLocalAsset(uri)
            }

            override fun shouldOverrideUrlLoading(
              view: WebView?,
              request: WebResourceRequest?,
            ): Boolean {
              val uri = request?.url ?: return false
              return uri.host != localHost
            }

            override fun onReceivedError(
              view: WebView?,
              request: WebResourceRequest?,
              error: WebResourceError?,
            ) {
              if (request?.isForMainFrame == true) {
                loadError = error?.description?.toString() ?: "Erro ao carregar felixGames."
              }
            }
          }

        loadUrl(entryUrl)
      }

    webView = wv
    return wv
  }

  private fun serveLocalAsset(uri: Uri): WebResourceResponse {
    var path = uri.path?.trimStart('/') ?: "index.html"
    if (path.isEmpty() || path.endsWith("/")) {
      path += "index.html"
    }
    val assetPath = "www/$path"
    return try {
      val stream = assets.open(assetPath)
      val mime = guessMimeType(path)
      val headers =
        mapOf(
          "Access-Control-Allow-Origin" to "*",
          "Cache-Control" to "no-cache",
        )
      WebResourceResponse(mime, "UTF-8", 200, "OK", headers, stream)
    } catch (_: IOException) {
      WebResourceResponse(
        "text/plain",
        "UTF-8",
        404,
        "Not Found",
        mapOf("Access-Control-Allow-Origin" to "*"),
        "".byteInputStream(),
      )
    }
  }

  private fun guessMimeType(path: String): String {
    val lower = path.lowercase()
    return when {
      lower.endsWith(".html") -> "text/html"
      lower.endsWith(".js") || lower.endsWith(".mjs") -> "application/javascript"
      lower.endsWith(".css") -> "text/css"
      lower.endsWith(".json") -> "application/json"
      lower.endsWith(".wasm") -> "application/wasm"
      lower.endsWith(".glb") -> "model/gltf-binary"
      lower.endsWith(".gltf") -> "model/gltf+json"
      lower.endsWith(".png") -> "image/png"
      lower.endsWith(".jpg") || lower.endsWith(".jpeg") -> "image/jpeg"
      lower.endsWith(".svg") -> "image/svg+xml"
      lower.endsWith(".webp") -> "image/webp"
      lower.endsWith(".wav") -> "audio/wav"
      lower.endsWith(".ogg") -> "audio/ogg"
      lower.endsWith(".mp3") -> "audio/mpeg"
      else -> "application/octet-stream"
    }
  }

  inner class FelixNativeBridge {
    @JavascriptInterface fun isAndroidApp(): Boolean = true

    @JavascriptInterface
    fun enterImmersive() {
      runOnUiThread { applyImmersiveFullscreen() }
    }

    @JavascriptInterface
    fun setOrientation(mode: String) {
      runOnUiThread {
        requestedOrientation =
          when (mode.lowercase()) {
            "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
            else -> ActivityInfo.SCREEN_ORIENTATION_FULL_USER
          }
        applyImmersiveFullscreen()
      }
    }

    @JavascriptInterface
    fun vibrate(durationMs: Long) {
      val clamped = durationMs.coerceIn(10L, 400L)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
          vm?.defaultVibrator?.vibrate(
            VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE)
          )
        } else {
          @Suppress("DEPRECATION")
          val vib = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vib?.vibrate(
              VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE)
            )
          } else {
            @Suppress("DEPRECATION") vib?.vibrate(clamped)
          }
        }
      } catch (_: Exception) {}
    }

    @JavascriptInterface
    fun exitApp() {
      runOnUiThread { finish() }
    }
  }
}

@Composable
fun FelixGamesHostScreen(
  errorText: String?,
  onRetry: () -> Unit,
  createWebView: (Context) -> WebView,
) {
  Box(
    modifier =
      Modifier.fillMaxSize().background(ComposeColor(0xFF060D17)).testTag("felix_webview_container")
  ) {
    AndroidView(
      factory = { ctx -> createWebView(ctx) },
      modifier = Modifier.fillMaxSize(),
    )

    if (errorText != null) {
      Column(
        modifier =
          Modifier.fillMaxSize()
            .background(ComposeColor(0xFF060D17))
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
      ) {
        Text(
          text = "felixGames",
          color = ComposeColor.White,
          fontSize = 26.sp,
          fontWeight = FontWeight.Bold,
        )
        Spacer(modifier = Modifier.height(12.dp))
        Text(
          text = errorText,
          color = ComposeColor(0xFFFF7A59),
          fontSize = 14.sp,
          textAlign = TextAlign.Center,
          style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(modifier = Modifier.height(20.dp))
        Button(
          onClick = onRetry,
          colors = ButtonDefaults.buttonColors(containerColor = ComposeColor(0xFFFF5A1F)),
          modifier = Modifier.testTag("retry_load_button"),
        ) {
          Text("Tentar Novamente", color = ComposeColor.White)
        }
      }
    }
  }
}
