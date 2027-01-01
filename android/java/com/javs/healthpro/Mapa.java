package com.javs.healthpro;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Imágenes del mapa de OpenStreetMap, según sus normas de uso: la app se identifica, no envía Referer,
 * guarda cada imagen al menos 7 días y solo pide las que se están viendo.
 */
final class Mapa {
    static final String BASE = "https://tile.openstreetmap.org";
    private static final Pattern RUTA = Pattern.compile("/mapa/(\\d{1,2})/(\\d{1,6})/(\\d{1,6})\\.png");
    private static final long SEMANA = 7L * 24 * 3600 * 1000;
    private static final int MAX = 1024 * 1024, TOPE = 2000;

    /** Nombre del archivo en caché, o null si la ruta no es una imagen válida del mapa. */
    static String nombre(String ruta) {
        Matcher m = RUTA.matcher(ruta);
        if (!m.matches()) return null;
        int z = Integer.parseInt(m.group(1)), x = Integer.parseInt(m.group(2)), y = Integer.parseInt(m.group(3));
        return z <= 19 && x < (1 << z) && y < (1 << z) ? z + "-" + x + "-" + y : null;
    }

    static byte[] pedir(String base, File carpeta, String nombre, String version) throws IOException {
        File f = new File(carpeta, nombre + ".png"), e = new File(carpeta, nombre + ".etag");
        boolean hay = f.isFile();
        if (hay && System.currentTimeMillis() - f.lastModified() < SEMANA) return leer(new FileInputStream(f));
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(base + "/" + nombre.replace('-', '/') + ".png").openConnection();
            try {
                c.setConnectTimeout(10000);
                c.setReadTimeout(15000);
                c.setInstanceFollowRedirects(false);
                c.setRequestProperty("User-Agent", "HealthPro/" + version + " (Android; com.javs.healthpro; +https://github.com/javs198988/lifepro2)");
                if (hay && e.isFile()) c.setRequestProperty("If-None-Match", new String(leer(new FileInputStream(e)), "US-ASCII"));
                int estado = c.getResponseCode();
                if (estado == 304 && hay) { f.setLastModified(System.currentTimeMillis()); return leer(new FileInputStream(f)); }
                if (estado != 200) throw new IOException("Mapa " + estado);
                byte[] b = leer(c.getInputStream());
                if (b.length < 8 || b[0] != (byte) 0x89 || b[1] != 'P') throw new IOException("No es una imagen");
                if (carpeta.isDirectory() || carpeta.mkdirs()) {
                    escribir(f, b);
                    String t = c.getHeaderField("ETag");
                    if (t != null && t.length() < 200) escribir(e, t.getBytes("US-ASCII")); else e.delete();
                }
                return b;
            } finally { c.disconnect(); }
        } catch (IOException x) {
            if (hay) return leer(new FileInputStream(f)); // sin conexión vale la guardada
            throw x;
        }
    }

    /** Si la caché crece demasiado, borra la mitad más antigua. */
    static void limpiar(File carpeta) {
        File[] l = carpeta.listFiles();
        if (l == null || l.length < TOPE) return;
        Arrays.sort(l, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        for (int i = 0; i < l.length / 2; i++) l[i].delete();
    }

    private static void escribir(File f, byte[] b) throws IOException {
        File t = File.createTempFile("loseta", ".tmp", f.getParentFile());
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); }
        if (!t.renameTo(f)) t.delete();
    }

    private static byte[] leer(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = i.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > MAX) throw new IOException("Imagen demasiado grande"); }
            return o.toByteArray();
        }
    }
}
