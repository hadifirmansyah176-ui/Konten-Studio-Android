package id.hadi.kontenstudio;

import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.*;
import com.arthenica.ffmpegkit.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

public class MainActivity extends Activity {
    private WebView web;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private int pickId = -1;
    private int songsId = -1;

    private String audioPermission() {
        return Build.VERSION.SDK_INT >= 33 ? "android.permission.READ_MEDIA_AUDIO" : "android.permission.READ_EXTERNAL_STORAGE";
    }

    private void sendSongs(int id) {
        try {
            JSONArray list = new JSONArray();
            String[] cols = {MediaStore.MediaColumns.DATA, MediaStore.MediaColumns.DISPLAY_NAME};
            try (Cursor c = getContentResolver().query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, cols, null, null,
                    MediaStore.MediaColumns.DATE_ADDED + " DESC")) {
                while (c != null && c.moveToNext()) {
                    String p = c.getString(0);
                    if (p != null) list.put(new JSONObject().put("path", p).put("name", c.getString(1)).put("url", url(new File(p))));
                }
            }
            reply(id, true, list);
        } catch (Exception e) { reply(id, false, e.toString()); }
    }

    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        int id = songsId;
        songsId = -1;
        if (id < 0) return;
        if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) pool.execute(() -> sendSongs(id));
        else reply(id, false, "Izin membaca musik ditolak. Aktifkan di Pengaturan > Aplikasi > Konten Studio > Izin.");
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        // Catat penyebab force close, lalu tampilkan saat dibuka lagi
        final File crash = new File(getFilesDir(), "crash.txt");
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try (PrintWriter w = new PrintWriter(crash)) { e.printStackTrace(w); } catch (Exception ignored) { }
            if (prev != null) prev.uncaughtException(t, e);
        });
        if (crash.exists()) {
            android.widget.TextView tv = new android.widget.TextView(this);
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                copy(new FileInputStream(crash), out);
                tv.setText("Screenshot layar ini, lalu tutup dan buka lagi.\n\n" + out.toString("UTF-8"));
            } catch (IOException e) { tv.setText(e.toString()); }
            crash.delete();
            tv.setTextIsSelectable(true);
            tv.setPadding(32, 80, 32, 32);
            android.widget.ScrollView sv = new android.widget.ScrollView(this);
            sv.addView(tv);
            setContentView(sv);
            return;
        }
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(this, "Native");
        setContentView(web);
        web.setFitsSystemWindows(true);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void reply(int id, boolean ok, Object v) {
        try {
            String js = "__cb(" + new JSONObject().put("id", id).put("ok", ok).put("v", v == null ? JSONObject.NULL : v) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (JSONException e) { throw new RuntimeException(e); }
    }

    @JavascriptInterface public void call(int id, String method, String json) {
        pool.execute(() -> {
            try { handle(id, method, new JSONObject(json)); }
            catch (Throwable e) { reply(id, false, e.toString()); }
        });
    }

    private File libDir() {
        File d = new File(getExternalFilesDir(Environment.DIRECTORY_MOVIES), "Konten Studio");
        d.mkdirs();
        return d;
    }

    private String url(File f) { return "file://" + Uri.encode(f.getAbsolutePath(), "/"); }

    private JSONObject item(File f) throws JSONException {
        return new JSONObject().put("name", f.getName()).put("path", f.getAbsolutePath())
            .put("url", url(f)).put("size", f.length()).put("mtime", f.lastModified());
    }

    private File inLib(String p) throws IOException {
        File f = new File(p);
        if (!f.getCanonicalPath().startsWith(libDir().getCanonicalPath() + File.separator) || !f.exists())
            throw new IOException("File tidak ditemukan.");
        return f;
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        try (InputStream i = in; OutputStream o = out) {
            byte[] buf = new byte[65536];
            for (int n; (n = i.read(buf)) > 0; ) o.write(buf, 0, n);
        }
    }

    // Salin ke Galeri: Movies/Konten Studio
    private String publish(File src, String name) throws IOException {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "video/mp4");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Movies/Konten Studio");
            Uri u = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new IOException("Gagal menyimpan ke Galeri.");
            copy(new FileInputStream(src), getContentResolver().openOutputStream(u));
        } else {
            throw new IOException("Simpan ke Galeri membutuhkan Android 10 ke atas.");
        }
        return "Galeri: Movies/Konten Studio/" + name;
    }

    private HttpURLConnection open(String u, JSONObject headers) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(60000);
        c.setRequestProperty("User-Agent", "KontenStudio/1.0");
        if (headers != null) for (Iterator<String> it = headers.keys(); it.hasNext(); ) {
            String k = it.next();
            c.setRequestProperty(k, headers.getString(k));
        }
        return c;
    }

    private void handle(int id, String m, JSONObject a) throws Exception {
        switch (m) {
            case "http": {
                HttpURLConnection c = open(a.getString("url"), a.optJSONObject("headers"));
                int status = c.getResponseCode();
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                InputStream in = status < 400 ? c.getInputStream() : c.getErrorStream();
                if (in != null) copy(in, out);
                reply(id, true, new JSONObject().put("status", status).put("body", out.toString("UTF-8")));
                break;
            }
            case "download": {
                String u = a.getString("url");
                String path = Uri.parse(u).getLastPathSegment();
                String ext = path != null && path.matches(".*\\.[A-Za-z0-9]{2,4}") ? path.substring(path.lastIndexOf('.')) : ".bin";
                HttpURLConnection c = open(u, null);
                if (c.getResponseCode() >= 400) throw new IOException("Gagal mengunduh (" + c.getResponseCode() + ")");
                File f = new File(getCacheDir(), "dl-" + a.getString("name") + ext);
                copy(c.getInputStream(), new FileOutputStream(f));
                reply(id, true, f.getAbsolutePath());
                break;
            }
            case "writePng": {
                File f = new File(getCacheDir(), a.optString("name", "card") + ".png");
                copy(new ByteArrayInputStream(Base64.decode(a.getString("data"), Base64.DEFAULT)), new FileOutputStream(f));
                reply(id, true, f.getAbsolutePath());
                break;
            }
            case "hasAudio": {
                MediaInformation info = FFprobeKit.getMediaInformation(a.getString("path")).getMediaInformation();
                boolean found = false;
                if (info != null) for (StreamInformation st : info.getStreams()) if ("audio".equals(st.getType())) found = true;
                reply(id, true, found);
                break;
            }
            case "ffmpeg": {
                JSONArray j = a.getJSONArray("args");
                String[] args = new String[j.length()];
                for (int i = 0; i < args.length; i++) args[i] = j.getString(i);
                double dur = a.getDouble("duration");
                File out = new File(a.getString("out"));
                FFmpegKit.executeWithArgumentsAsync(args, session -> {
                    if (ReturnCode.isSuccess(session.getReturnCode())) { reply(id, true, true); return; }
                    out.delete();
                    String log = String.valueOf(session.getAllLogsAsString()).trim();
                    reply(id, false, ReturnCode.isCancel(session.getReturnCode()) ? "Dibatalkan"
                        : "ffmpeg gagal: " + log.substring(Math.max(0, log.length() - 300)));
                }, null, stats -> {
                    double pct = Math.max(0, Math.min(99, (double) stats.getTime() / 10.0 / dur));
                    runOnUiThread(() -> web.evaluateJavascript("__progress({stage:'Merender video…',pct:" + pct + "})", null));
                });
                break;
            }
            case "cancel": FFmpegKit.cancel(); reply(id, true, null); break;
            case "tempPath": {
                File[] old = getCacheDir().listFiles();
                if (old != null) for (File f : old) if (f.getName().startsWith("hasil-")) f.delete();
                reply(id, true, new File(getCacheDir(), "hasil-" + System.currentTimeMillis() + ".mp4").getAbsolutePath());
                break;
            }
            case "url": reply(id, true, url(new File(a.getString("path")))); break;
            case "saveAs": reply(id, true, publish(new File(a.getString("src")), a.getString("name"))); break;
            case "libInfo": reply(id, true, new JSONObject().put("dir", "Daftar di aplikasi (salinan ada di Galeri: Movies/Konten Studio)")); break;
            case "libList": {
                File[] files = libDir().listFiles();
                if (files == null) files = new File[0];
                Arrays.sort(files, (x, y) -> Long.compare(y.lastModified(), x.lastModified()));
                JSONArray list = new JSONArray();
                for (File f : files) list.put(item(f));
                reply(id, true, list);
                break;
            }
            case "libSave": {
                File src = new File(a.getString("src"));
                File dst = new File(libDir(), "konten-" + System.currentTimeMillis() + ".mp4");
                copy(new FileInputStream(src), new FileOutputStream(dst));
                if (Build.VERSION.SDK_INT >= 29) publish(dst, dst.getName());
                reply(id, true, item(dst));
                break;
            }
            case "libRename": {
                File f = inLib(a.getString("path"));
                String n = a.getString("name").trim().replaceAll("(?i)\\.mp4$", "");
                if (n.isEmpty() || n.matches(".*[\\\\/:*?\"<>|].*")) throw new IOException("Nama tidak valid.");
                File dst = new File(libDir(), n + ".mp4");
                if (dst.exists() || !f.renameTo(dst)) throw new IOException("Gagal mengubah nama (mungkin sudah ada).");
                reply(id, true, item(dst));
                break;
            }
            case "libDelete":
                if (!inLib(a.getString("path")).delete()) throw new IOException("Gagal menghapus.");
                reply(id, true, true);
                break;
            case "open":
                String link = a.getString("url");
                if (link.startsWith("https://")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(link)));
                reply(id, true, null);
                break;
            case "songs":
                if (checkSelfPermission(audioPermission()) == android.content.pm.PackageManager.PERMISSION_GRANTED) sendSongs(id);
                else {
                    songsId = id;
                    runOnUiThread(() -> requestPermissions(new String[]{audioPermission()}, 2));
                }
                break;
            case "pick": {
                if (pickId >= 0) reply(pickId, true, null);
                pickId = id;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                i.putExtra(Intent.EXTRA_MIME_TYPES, "audio".equals(a.getString("type"))
                    ? new String[]{"audio/*"} : new String[]{"video/*", "image/*"});
                startActivityForResult(i, 1);
                break;
            }
            default: throw new IOException("Perintah tidak dikenal: " + m);
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        int id = pickId;
        pickId = -1;
        if (id < 0) return;
        if (res != RESULT_OK || data == null) { reply(id, true, null); return; }
        Uri u = data.getData();
        pool.execute(() -> {
            try {
                String name = "file";
                try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                    if (c != null && c.moveToFirst()) name = c.getString(0);
                }
                int dot = name.lastIndexOf('.');
                File f = new File(getCacheDir(), "pick-" + System.currentTimeMillis() + (dot >= 0 ? name.substring(dot) : ""));
                copy(getContentResolver().openInputStream(u), new FileOutputStream(f));
                reply(id, true, new JSONObject().put("path", f.getAbsolutePath()).put("url", url(f)).put("name", name));
            } catch (Exception e) { reply(id, false, String.valueOf(e.getMessage())); }
        });
    }
}
