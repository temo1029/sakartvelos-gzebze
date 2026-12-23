package ge.gzebze.game;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Updates only the game page (about 1 MB). The player's progress lives elsewhere and is not touched.
 * A page is used only if it is signed with the author's key and is newer than the one inside the app.
 */
class Updater {
    private static final Pattern VERSION = Pattern.compile("\"version\"\\s*:\\s*(\\d{1,9})");
    private static final Pattern SIG = Pattern.compile("\"sig\"\\s*:\\s*\"([A-Za-z0-9+/=]+)\"");
    private final File dir;
    private final int builtIn;
    private final String feed;
    private final byte[] key;

    Updater(File dir, int builtIn, String feed, byte[] key) {
        this.dir = dir;
        this.builtIn = builtIn;
        this.feed = feed;
        this.key = key;
    }

    /** The downloaded page to show now, or null for the one inside the app. */
    byte[] page() {
        try {
            String info = new String(read(new File(dir, "latest.json")), "UTF-8");
            byte[] page = read(new File(dir, "index.html"));
            int v = version(info);
            if (v <= builtIn || !signed(v, info, page)) return null;
            int n = 0;
            File tries = new File(dir, "tries");
            if (tries.exists()) {
                String[] t = new String(read(tries), "UTF-8").split(":");
                if (t.length == 2 && t[0].equals(String.valueOf(v))) n = Integer.parseInt(t[1]);
            }
            if (n >= 2) return null; // it failed to start twice: stay on the built-in page until a newer one
            write(tries, (v + ":" + (n + 1)).getBytes("UTF-8"));
            return page;
        } catch (Exception e) {
            return null;
        }
    }

    void started() {
        new File(dir, "tries").delete();
    }

    /** Looks for a newer page; it is used from the next launch. Call it off the main thread. */
    String check() throws Exception {
        if (feed.isEmpty()) return "off";
        byte[] raw = get("latest.json", 4096);
        String info = new String(raw, "UTF-8");
        int v = version(info);
        int have = builtIn;
        File latest = new File(dir, "latest.json");
        if (latest.exists()) have = Math.max(have, version(new String(read(latest), "UTF-8")));
        if (v <= have) return "none";
        byte[] page = get("index.html", 20000000);
        if (!signed(v, info, page)) return "bad signature";
        dir.mkdirs();
        File fresh = new File(dir, "new");
        write(fresh, page);
        latest.delete(); // a half-finished swap leaves no valid pair, so the built-in page is used
        if (!fresh.renameTo(new File(dir, "index.html"))) return "not saved";
        write(latest, raw);
        return "ready " + v;
    }

    private static int version(String info) {
        Matcher m = VERSION.matcher(info);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    private boolean signed(int v, String info, byte[] page) {
        try {
            Matcher m = SIG.matcher(info);
            if (!m.find()) return false;
            PublicKey pub = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(key));
            Signature s = Signature.getInstance("SHA256withECDSA");
            s.initVerify(pub);
            s.update((v + "\n").getBytes("UTF-8"));
            s.update(page);
            return s.verify(MainActivity.base64(m.group(1)));
        } catch (Exception e) {
            return false;
        }
    }

    private byte[] get(String name, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(feed + name).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException(name + " " + c.getResponseCode());
            return all(c.getInputStream(), max);
        } finally {
            c.disconnect();
        }
    }

    private static byte[] read(File f) throws IOException {
        return all(new FileInputStream(f), 30000000);
    }

    static byte[] all(InputStream in, int max) throws IOException {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) {
                out.write(b, 0, n);
                if (out.size() > max) throw new IOException("too large");
            }
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private static void write(File f, byte[] b) throws IOException {
        FileOutputStream out = new FileOutputStream(f);
        try {
            out.write(b);
        } finally {
            out.close();
        }
    }
}
