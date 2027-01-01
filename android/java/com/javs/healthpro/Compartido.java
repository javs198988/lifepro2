package com.javs.healthpro;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Entrega a otra app, solo para leer, el archivo de rutina que el usuario decide compartir. */
public final class Compartido extends ContentProvider {
    private static final String NOMBRE = "[a-z0-9-]{1,80}\\.json";

    /** Guarda el archivo en la caché (sustituye al anterior) y devuelve su dirección. */
    static Uri guardar(Context c, String nombre, String texto) throws IOException {
        if (nombre == null || !nombre.matches(NOMBRE) || texto == null) throw new IOException("nombre");
        File d = carpeta(c);
        if (!d.isDirectory() && !d.mkdirs()) throw new IOException("carpeta");
        File[] viejos = d.listFiles();
        if (viejos != null) for (File f : viejos) f.delete();
        try (FileOutputStream o = new FileOutputStream(new File(d, nombre))) { o.write(texto.getBytes(StandardCharsets.UTF_8)); }
        return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".compartido").appendPath(nombre).build();
    }

    private static File carpeta(Context c) { return new File(c.getCacheDir(), "compartir"); }

    private File archivo(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (u.getPathSegments().size() != 1 || n == null || !n.matches(NOMBRE)) throw new FileNotFoundException();
        File f = new File(carpeta(getContext()), n);
        if (!f.isFile()) throw new FileNotFoundException();
        return f;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "application/json"; }

    @Override public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        if (!"r".equals(modo)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(archivo(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        String[] col = p == null ? new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : p;
        MatrixCursor c = new MatrixCursor(col, 1);
        try {
            File f = archivo(u);
            MatrixCursor.RowBuilder r = c.newRow();
            for (String n : col) r.add(OpenableColumns.DISPLAY_NAME.equals(n) ? f.getName() : OpenableColumns.SIZE.equals(n) ? (Object) f.length() : null);
        } catch (FileNotFoundException e) { /* sin filas */ }
        return c;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
