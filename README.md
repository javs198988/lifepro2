# Health Pro

App de Android con los datos de tu Garmin: recuperación, sueño, esfuerzo, edad física y laboratorios.
Es un proyecto independiente. Esta rama no comparte código ni historial con `main`.

## Cómo funciona

- El móvil lee la API personal de Garmin directamente, sin servidor.
- Las cuentas y los datos están en Firebase (`lifepro-609ed`), dentro de `healthpro/{uid}`. Cada usuario solo accede a lo suyo.
- La clave de Garmin se guarda en ese documento privado.
- El código y las fuentes van dentro del APK.

| Carpeta | Contenido |
| --- | --- |
| `web/` | Pantallas, notas, edad física y lectura de Garmin |
| `android/` | Contenedor nativo y puente de red, limitado a Garmin |
| `scripts/` | Empaquetado, compilación y firma |
| `test/` | Pruebas |

La figura (`web/cuerpo.webp` y `web/m/`) sale de la malla de MakeHuman, publicada como CC0. La letra es Urbanist, con licencia OFL.

El mapa de las rutas usa imágenes de OpenStreetMap, con sus normas de uso (`Mapa.java`).

## Regla de Firestore

```
match /healthpro/{userId}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

## Generar el APK

Hacen falta Linux o WSL, Node 20 o posterior, Java 17 o posterior, `curl`, `zip` y `unzip`.

1. Copia `health-pro.jks` y `firma.properties` en esta carpeta. **No los subas nunca al repositorio.**
2. Sube la versión en `package.json`.
3. Ejecuta `npm install`, `npm test` y `npm run apk`. El resultado queda en `build/health-pro.apk`.

Sin esos dos archivos de firma, Android no permite actualizar la app instalada.

`vercel.json` desactiva los despliegues de esta rama.
