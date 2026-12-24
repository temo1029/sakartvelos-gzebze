package ge.gzebze.game;

import android.app.Activity;
import android.os.Bundle;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.content.pm.ActivityInfo;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import org.json.JSONObject;

/** Shows the offline game full screen. The page itself never goes online; only the updater does. */
public class MainActivity extends Activity {
    // A fixed address keeps the player's progress between launches and updates. Never change it.
    private static final String HOME = "https://game.invalid/index.html";
    private WebView web;
    private Updater updater;
    private byte[] page;
    private boolean checked;

    static byte[] base64(String s) {
        return Base64.decode(s, Base64.DEFAULT);
    }

    private byte[] asset(String name) throws IOException {
        return Updater.all(getAssets().open(name), 30000000);
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            JSONObject source = new JSONObject(new String(asset("update-source.json"), "UTF-8"));
            int builtIn = Integer.parseInt(new String(asset("version.txt"), "UTF-8").trim());
            updater = new Updater(new File(getFilesDir(), "update"), builtIn, source.getString("feed"), base64(source.getString("key")));
            page = updater.page();
            if (page == null) page = asset("index.html");
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFF0D0F12);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                boolean home = HOME.equals(r.getUrl().toString());
                return new WebResourceResponse(home ? "text/html" : "text/plain", "utf-8",
                    new ByteArrayInputStream(home ? page : new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                waitForGarage();
            }
        });
        web.addJavascriptInterface(new Object() {
            /** Holds the screen in one direction; an empty name lets it turn with the phone again. */
            @JavascriptInterface
            public void turn(String way) {
                final int o = "portrait-primary".equals(way) ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                    : "portrait-secondary".equals(way) ? ActivityInfo.SCREEN_ORIENTATION_REVERSE_PORTRAIT
                    : "landscape-primary".equals(way) ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
                    : "landscape-secondary".equals(way) ? ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        setRequestedOrientation(o);
                    }
                });
            }
        }, "GZ");
        setContentView(web);
        web.loadUrl(HOME);
    }

    /** Once the garage is up, this page is known to work; then look for a newer one. */
    private void waitForGarage() {
        if (checked || isDestroyed()) return;
        web.evaluateJavascript("!!document.getElementById('load').hidden", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String up) {
                if (checked || isDestroyed()) return;
                if (!"true".equals(up)) {
                    web.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            waitForGarage();
                        }
                    }, 1000);
                    return;
                }
                checked = true;
                updater.started();
                new Thread() {
                    @Override
                    public void run() {
                        try {
                            Log.i("gzebze", "update: " + updater.check());
                        } catch (Exception e) {
                            Log.i("gzebze", "update: " + e);
                        }
                    }
                }.start();
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** Back closes the save window, pauses a drive, and in the garage leaves the game. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){var g=function(i){return document.getElementById(i)};"
            + "if(!g('save').hidden){g('svx').click();return 'stay'}if(!g('menu').hidden)return 'exit';"
            + "if(!g('end').hidden){var b=g('end').querySelector('[data-garage]');if(b){b.click();return 'stay'}return 'exit'}"
            + "dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return 'stay'})()",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String r) {
                    if (r == null || !r.contains("stay")) finish();
                }
            });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
