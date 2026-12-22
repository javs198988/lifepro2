// Texto de un PDF, por filas y celdas. Se carga solo al adjuntar un archivo.
import * as trabajador from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
globalThis.pdfjsWorker = trabajador; // sin hilo aparte: así no depende del navegador interno del móvil
const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');

export function enFilas(items) {
  const it = items.filter((i) => i.str.trim() && Math.abs(i.transform[1]) < 0.01).map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 9 }));
  it.sort((a, b) => b.y - a.y || a.x - b.x);
  const filas = [];
  for (const t of it) { const f = filas.at(-1); if (f && Math.abs(f.y - t.y) < Math.max(2, t.h * 0.4)) f.t.push(t); else filas.push({ y: t.y, t: [t] }); }
  return filas.map(({ t }) => {
    t.sort((a, b) => a.x - b.x);
    const celdas = []; let fin = null;
    for (const p of t) { const hueco = fin === null ? Infinity : p.x - fin; if (hueco > p.h * 0.9) celdas.push(p.s); else celdas[celdas.length - 1] += (hueco > p.h * 0.12 && !/\s$/.test(celdas.at(-1)) ? ' ' : '') + p.s; fin = p.x + p.w; }
    return { celdas: celdas.map((c) => c.replace(/\s+/g, ' ').trim()).filter(Boolean) };
  });
}
export async function leerPdf(datos, password) {
  const doc = await getDocument({ data: datos, password, isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise;
  try {
    const filas = [];
    for (let i = 1; i <= Math.min(doc.numPages, 40); i++) filas.push(...enFilas((await (await doc.getPage(i)).getTextContent()).items));
    return filas;
  } finally { doc.destroy(); }
}
