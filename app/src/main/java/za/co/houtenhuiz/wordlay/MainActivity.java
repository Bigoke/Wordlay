package za.co.houtenhuiz.wordlay;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Wordlay by Houtenhuiz Development Studio. Shows the game from the app's own files and gives it the phone's radio. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";
    private static final int ASK = 7;
    private WebView web;
    private Radio radio;
    private Runnable afterPermission;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        radio = new Radio(this, this::tell);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.paper));
        root.setOnApplyWindowInsetsListener((v, in) -> { inset(v, in); return in; });
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Phone(), "WordlayPhone");
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        web.loadUrl(START);
    }

    /** Keep the game clear of the status bar, camera cut-out, gesture bar and keyboard. */
    @SuppressWarnings("deprecation")
    private static void inset(View v, WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
        } else {
            v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
        }
    }

    /** Sends a radio event to the page. */
    private void tell(String event, String endpoint, String text, String code) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.onPhone&&onPhone(" + JSONObject.quote(event) + "," + JSONObject.quote(endpoint) + "," + JSONObject.quote(text) + "," + JSONObject.quote(code) + ")", null);
        });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.phoneBack?phoneBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override protected void onDestroy() {
        if (radio != null) radio.stop();
        if (web != null) { ViewGroup p = (ViewGroup) web.getParent(); if (p != null) p.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    /* ---------- permissions for phone-to-phone play, asked only when somebody hosts or joins ---------- */
    private void withPermission(Runnable then) {
        List<String> need = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 31) {
            need.add(Manifest.permission.BLUETOOTH_ADVERTISE);
            need.add(Manifest.permission.BLUETOOTH_CONNECT);
            need.add(Manifest.permission.BLUETOOTH_SCAN);
        }
        if (Build.VERSION.SDK_INT >= 33) need.add(Manifest.permission.NEARBY_WIFI_DEVICES);
        else {
            need.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            if (Build.VERSION.SDK_INT >= 29) need.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        need.removeIf(p -> checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED);
        if (need.isEmpty()) { then.run(); return; }
        afterPermission = then;
        requestPermissions(need.toArray(new String[0]), ASK);
    }

    @Override public void onRequestPermissionsResult(int request, String[] names, int[] results) {
        super.onRequestPermissionsResult(request, names, results);
        if (request != ASK) return;
        Runnable then = afterPermission;
        afterPermission = null;
        boolean ok = results.length > 0;
        for (int r : results) ok &= r == PackageManager.PERMISSION_GRANTED;
        if (ok && then != null) then.run();
        else tell("error", "", "Wordlay needs the Nearby devices permission" + (Build.VERSION.SDK_INT <= 32 ? " and precise location" : "") + " to find other phones. If the phone no longer asks, allow it under Settings, Apps, Wordlay, Permissions.", "");
    }

    /* ---------- what the page may ask of the phone ---------- */
    private final class Phone {
        @JavascriptInterface public void host(String name) { runOnUiThread(() -> withPermission(() -> radio.host(name))); }
        @JavascriptInterface public void find(String name) { runOnUiThread(() -> withPermission(() -> radio.find(name))); }
        @JavascriptInterface public void ask(String endpoint) { runOnUiThread(() -> radio.ask(endpoint)); }
        @JavascriptInterface public void accept(String endpoint) { runOnUiThread(() -> radio.accept(endpoint)); }
        @JavascriptInterface public void reject(String endpoint) { runOnUiThread(() -> radio.reject(endpoint)); }
        @JavascriptInterface public void send(String endpoint, String text) { runOnUiThread(() -> radio.send(endpoint, text)); }
        @JavascriptInterface public void drop(String endpoint) { runOnUiThread(() -> radio.drop(endpoint)); }
        @JavascriptInterface public void quiet() { runOnUiThread(() -> radio.quiet()); }
        @JavascriptInterface public void stop() { runOnUiThread(() -> { afterPermission = null; radio.stop(); }); }

        @JavascriptInterface public void awake(boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }

        /** Matches the strips behind the status and gesture bars to the chosen colours. */
        @JavascriptInterface public void tint(String colour) {
            if (colour == null || !colour.matches("#[0-9a-fA-F]{6}")) return;
            runOnUiThread(() -> { if (web != null && web.getParent() != null) ((View) web.getParent()).setBackgroundColor(Color.parseColor(colour)); });
        }

        @JavascriptInterface public void buzz(int ms) {
            Vibrator v = getSystemService(Vibrator.class);
            if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(200, ms)), VibrationEffect.DEFAULT_AMPLITUDE));
        }

        @JavascriptInterface public void share(String png, String text) { shareFile(png, "wordlay.png", "image/png", text); }

        @JavascriptInterface public void shareFile(String data, String name, String type, String text) {
            final String safe = name.replaceAll("[^A-Za-z0-9._-]", ""), kind = type.startsWith("video/") ? type : "image/png";
            runOnUiThread(() -> {
                try {
                    File dir = new File(getCacheDir(), "share");
                    if (!dir.exists() && !dir.mkdirs()) throw new IOException("no folder");
                    File file = new File(dir, safe);
                    try (FileOutputStream out = new FileOutputStream(file)) { out.write(Base64.decode(data, Base64.DEFAULT)); }
                    Uri uri = FileProvider.getUriForFile(MainActivity.this, "za.co.houtenhuiz.wordlay.files", file);
                    Intent send = new Intent(Intent.ACTION_SEND).setType(kind).putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(android.content.ClipData.newRawUri("", uri));
                    startActivity(Intent.createChooser(send, "Share"));
                } catch (IOException | IllegalArgumentException e) {
                    android.widget.Toast.makeText(MainActivity.this, "This could not be shared", android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    /* ---------- serves the game from the app itself ---------- */
    private final class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null ? "" : u.getPath().substring(1);
            try {
                if (path.contains("..")) throw new IOException("bad path");
                String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".csv") ? "text/csv" : path.endsWith(".woff2") ? "font/woff2" : "text/plain";
                return new WebResourceResponse(type, path.endsWith(".woff2") ? null : "utf-8", getAssets().open("web/" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (HOST.equals(request.getUrl().getHost())) return false;
            try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); } catch (ActivityNotFoundException ignored) { }
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // the game itself is saved after every move
            return true;
        }
    }
}
