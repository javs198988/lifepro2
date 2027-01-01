// Empaqueta web/ en dist/, con Firebase y las fuentes dentro: la app no descarga código de internet.
import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
await build({ entryPoints: { app: 'web/app.js' }, bundle: true, splitting: true, minify: true, format: 'esm', chunkNames: 'c/[name]-[hash]', target: 'chrome103', outdir: 'dist', legalComments: 'eof' });
await build({ entryPoints: { app: 'web/estilos.css' }, bundle: true, minify: true, target: 'chrome103', outdir: 'dist', loader: { '.woff2': 'file', '.woff': 'empty' }, assetNames: 'f/[name]' });
for (const f of ['index.html', 'icono.svg', 'cuerpo.webp', 'firebase-config.js']) cpSync(`web/${f}`, `dist/${f}`);
cpSync('web/m', 'dist/m', { recursive: true });
