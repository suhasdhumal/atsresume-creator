package com.example.aligncv.ui.main

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.print.PrintAttributes
import android.print.PrintManager
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.navigation3.runtime.NavKey

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MainScreen(
  onItemClick: (NavKey) -> Unit,
  modifier: Modifier = Modifier,
) {
  AndroidView(
    modifier = Modifier.fillMaxSize(),
    factory = { context ->
      WebView(context).apply {
        layoutParams = ViewGroup.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
        webViewClient = WebViewClient()
        
        settings.apply {
          javaScriptEnabled = true
          domStorageEnabled = true
          allowFileAccess = true
          allowContentAccess = true
          allowFileAccessFromFileURLs = true
          allowUniversalAccessFromFileURLs = true
          databaseEnabled = true
          
          displayZoomControls = false
          builtInZoomControls = true
          supportZoom()
        }

        // Add native print interface
        addJavascriptInterface(WebAppInterface(context, this), "AndroidInterface")

        loadUrl("file:///android_asset/index.html")
      }
    }
  )
}

class WebAppInterface(private val context: Context, private val webView: WebView) {
    @JavascriptInterface
    fun printResume() {
        (context as? Activity)?.runOnUiThread {
            val printManager = context.getSystemService(Context.PRINT_SERVICE) as PrintManager
            val printAdapter = webView.createPrintDocumentAdapter("Suhas_Dhumal_CV")
            val jobName = "Suhas Dhumal CV Print Job"
            printManager.print(jobName, printAdapter, PrintAttributes.Builder().build())
        }
    }
}
