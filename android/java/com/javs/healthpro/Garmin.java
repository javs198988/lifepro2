package com.javs.healthpro;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Única salida de red nativa: solo la API personal de Garmin y solo las rutas que usa la app. */
final class Garmin {
    static final String BASE = "https://personal.connectapi.garmin.com";
    static final String TOKEN = "/personalapitoken-service/personal-api/personal-api-key/token";
    private static final int MAX = 40 * 1024 * 1024;

    static final class Respuesta {
        final int estado;
        final byte[] cuerpo;
        Respuesta(int estado, byte[] cuerpo) { this.estado = estado; this.cuerpo = cuerpo; }
    }

    static boolean permitida(String metodo, String ruta) {
        if ("POST".equals(metodo)) return TOKEN.equals(ruta);
        return "GET".equals(metodo) && ruta != null && ruta.matches("/[a-z0-9]+-service/[A-Za-z0-9/_?=&%.:-]*");
    }

    static Respuesta pedir(String base, String metodo, String ruta, String auth) throws IOException {
        if (!permitida(metodo, ruta)) throw new IOException("Ruta no permitida");
        HttpURLConnection c = (HttpURLConnection) new URL(base + ruta).openConnection();
        try {
            c.setRequestMethod(metodo);
            c.setInstanceFollowRedirects(false); // la clave no sale de este dominio
            c.setConnectTimeout(20000);
            c.setReadTimeout(45000);
            c.setRequestProperty("Accept", "*/*");
            c.setRequestProperty("Authorization", auth);
            if ("POST".equals(metodo)) { c.setDoOutput(true); c.setFixedLengthStreamingMode(0); c.getOutputStream().close(); }
            int estado = c.getResponseCode();
            InputStream in = estado >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            if (in != null) {
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) {
                    out.write(b, 0, n);
                    if (out.size() > MAX) throw new IOException("Respuesta demasiado grande");
                }
                in.close();
            }
            return new Respuesta(estado, out.toByteArray());
        } finally { c.disconnect(); }
    }
}
