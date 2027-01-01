package com.javs.healthpro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String HOST = "localhost";
    private static final int PDF = 1;
    private WebView web;
    private ValueCallback<Uri[]> archivo;
    private final ExecutorService red = Executors.newFixedThreadPool(4), mapa = Executors.newFixedThreadPool(4);

    @Override protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(4, 11, 19));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebChromeClient(new Selector());
        web.setWebViewClient(new Cliente());
        web.addJavascriptInterface(new Puente(), "HealthProNative");

        FrameLayout marco = new FrameLayout(this);
        marco.setBackgroundColor(Color.rgb(4, 11, 19));
        marco.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 30) { // Android 15 dibuja detrás de las barras y del teclado
            getWindow().setDecorFitsSystemWindows(false);
            marco.setOnApplyWindowInsetsListener((v, i) -> {
                Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(marco);
        mapa.execute(() -> Mapa.limpiar(new java.io.File(getCacheDir(), "mapa")));
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** PDF para las analíticas. Las rutinas llegan con tipos muy distintos según la app de origen: se muestran todos. */
    static String tipoPedido(WebChromeClient.FileChooserParams p) {
        String[] t = p == null ? null : p.getAcceptTypes();
        if (t != null) for (String x : t) if (x != null && x.contains("json")) return "*/*";
        return "application/pdf";
    }

    /** Botones «Adjuntar PDF» e «Importar»: abre el selector de archivos del sistema. La app solo ve el archivo elegido. */
    private final class Selector extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> respuesta, FileChooserParams p) {
            if (archivo != null) archivo.onReceiveValue(null);
            archivo = respuesta;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipoPedido(p));
            try { startActivityForResult(i, PDF); return true; } catch (ActivityNotFoundException e) { archivo = null; return false; }
        }
    }

    @Override protected void onActivityResult(int codigo, int resultado, Intent datos) {
        super.onActivityResult(codigo, resultado, datos);
        if (codigo != PDF || archivo == null) return;
        Uri u = resultado == RESULT_OK && datos != null ? datos.getData() : null;
        archivo.onReceiveValue(u == null ? null : new Uri[] {u});
        archivo = null;
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.__atras && window.__atras())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override protected void onDestroy() {
        red.shutdownNow();
        mapa.shutdownNow();
        web.destroy();
        super.onDestroy();
    }

    /** Sirve los archivos incluidos en el APK. Cualquier otra dirección se abre en el navegador. */
    private final class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
            String m = Mapa.nombre(p);
            if (m != null) return imagen(m);
            try {
                return new WebResourceResponse(tipo(p), p.endsWith(".woff2") || p.endsWith(".webp") ? null : "utf-8", getAssets().open("www" + p));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            }
            return true;
        }

        /** La descarga va en paralelo: esta función no puede esperar a la red. */
        private WebResourceResponse imagen(String n) {
            java.io.File d = new java.io.File(getCacheDir(), "mapa");
            java.util.concurrent.Future<byte[]> f = mapa.submit(() -> Mapa.pedir(Mapa.BASE, d, n, version()));
            WebResourceResponse r = new WebResourceResponse("image/png", null, new java.io.InputStream() {
                private java.io.InputStream i;
                private java.io.InputStream ya() throws IOException {
                    if (i == null) try { i = new ByteArrayInputStream(f.get()); } catch (InterruptedException | java.util.concurrent.ExecutionException | java.util.concurrent.CancellationException e) { throw new IOException(e); }
                    return i;
                }
                @Override public int read() throws IOException { return ya().read(); }
                @Override public int read(byte[] b, int o, int l) throws IOException { return ya().read(b, o, l); }
                @Override public int available() { return 1; }
            });
            r.setResponseHeaders(java.util.Collections.singletonMap("Cache-Control", "max-age=86400"));
            return r;
        }

        private String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (android.content.pm.PackageManager.NameNotFoundException e) { return "1"; }
        }

        private String tipo(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".svg")) return "image/svg+xml";
            if (p.endsWith(".webp")) return "image/webp";
            if (p.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
    }

    private final class Puente {
        /** Abre el menú de compartir de Android con el archivo de la rutina. */
        @JavascriptInterface public void compartir(String nombre, String texto) {
            if (texto == null || texto.length() > 2_000_000) return;
            runOnUiThread(() -> {
                try {
                    Uri u = Compartido.guardar(MainActivity.this, nombre, texto);
                    Intent i = new Intent(Intent.ACTION_SEND).setType("application/json").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(android.content.ClipData.newRawUri(nombre, u));
                    startActivity(Intent.createChooser(i, "Compartir rutina").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                } catch (IOException | ActivityNotFoundException e) { android.widget.Toast.makeText(MainActivity.this, "No se pudo compartir.", android.widget.Toast.LENGTH_LONG).show(); }
            });
        }

        /** Mantiene la pantalla encendida mientras hay una sesión de gym abierta. */
        @JavascriptInterface public void pantalla(boolean encendida) {
            runOnUiThread(() -> {
                int f = android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON;
                if (encendida) getWindow().addFlags(f); else getWindow().clearFlags(f);
            });
        }

        @JavascriptInterface public void pedir(String id, String metodo, String ruta, String auth) {
            if (id == null || !id.matches("\\d{1,9}") || red.isShutdown()) return;
            red.execute(() -> {
                Garmin.Respuesta r;
                try { r = Garmin.pedir(Garmin.BASE, metodo, ruta, auth); } catch (IOException | RuntimeException e) { r = new Garmin.Respuesta(0, new byte[0]); }
                String js = "window.__hp&&window.__hp('" + id + "'," + r.estado + ",'" + Base64.encodeToString(r.cuerpo, Base64.NO_WRAP) + "')";
                runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); });
            });
        }
    }
}
