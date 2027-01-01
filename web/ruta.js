// Ruta GPS de una actividad: compresión, ritmo por tramo y mapa sin librerías.
// Punto: [latitud, longitud, segundos, metros]
const E = [1e5, 1e5, 1, 1];
/** Texto corto para guardar la ruta (codificación de polilínea con cuatro canales). */
export function comprime(P) {
  let o = ''; const u = [0, 0, 0, 0];
  for (const p of P) for (let k = 0; k < 4; k++) { const q = Math.round(p[k] * E[k]), d = q - u[k]; u[k] = q; let v = d < 0 ? ~(d << 1) : d << 1; while (v >= 32) { o += String.fromCharCode((32 | (v & 31)) + 63); v >>>= 5; } o += String.fromCharCode(v + 63); }
  return o;
}
export function expande(s) {
  const P = [], u = [0, 0, 0, 0]; let i = 0;
  while (i < s.length) { const p = []; for (let k = 0; k < 4; k++) { let b, r = 0, d = 0; do { b = s.charCodeAt(i++) - 63; if (!(b >= 0)) return P; r |= (b & 31) << d; d += 5; } while (b >= 32); u[k] += r & 1 ? ~(r >> 1) : r >> 1; p.push(u[k] / E[k]); } P.push(p); }
  return P;
}
/** Hasta n puntos repartidos, siempre con el primero y el último. */
export const reparte = (P, n = 600) => (P.length <= n ? P : Array.from({ length: n }, (_, i) => P[Math.round((i * (P.length - 1)) / (n - 1))]));
/** Velocidad de cada tramo, de 0 (lo más lento de la actividad) a 1 (lo más rápido). Suaviza unos 120 m para quitar ruido del GPS. */
export function ritmos(P) {
  const v = P.slice(1).map((_, i) => { let a = i, b = i + 1; while (P[b][3] - P[a][3] < 120 && (a > 0 || b < P.length - 1)) { if (a > 0) a--; if (b < P.length - 1) b++; } const t = P[b][2] - P[a][2]; return t > 0 ? (P[b][3] - P[a][3]) / t : 0; });
  const o = [...v].sort((a, b) => a - b), lo = o[Math.floor(o.length * 0.08)], hi = o[Math.floor(o.length * 0.92)];
  return { lo, hi, r: v.map((x) => (hi - lo < 0.05 ? 0.5 : Math.max(0, Math.min(1, (x - lo) / (hi - lo))))) };
}
/** Puntos de cada kilómetro: [lat, lon, km]. */
export function hitos(P) {
  const km = P.at(-1)[3] / 1000, paso = km <= 12 ? 1 : km <= 25 ? 2 : 5, o = [];
  for (let k = paso, i = 1; k < km - 0.15; k += paso) { while (i < P.length && P[i][3] < k * 1000) i++; if (i >= P.length) break; const a = P[i - 1], b = P[i], f = (k * 1000 - a[3]) / (b[3] - a[3] || 1); o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, k]); }
  return o;
}
// Mercator: el mundo entero va de 0 a 1.
export const mX = (lon) => (lon + 180) / 360;
export const mY = (lat) => { const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
/** Centro y zoom para que la ruta quepa con margen. */
export function encuadra(P, w, h, m = 30) {
  const x = P.map((p) => mX(p[1])), y = P.map((p) => mY(p[0])), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y);
  return { x: (a + b) / 2, y: (c + d) / 2, z: Math.max(3, Math.min(17, Math.log2(Math.min((w - 2 * m) / (256 * Math.max(b - a, 1e-7)), (h - 2 * m) / (256 * Math.max(d - c, 1e-7)))))) };
}
/** Imágenes que cubren la vista. Se usa el zoom entero superior, reducido, para que se vea nítido. */
export function losetas(v, w, h) {
  const z = Math.min(19, Math.ceil(v.z - 0.15)), n = 2 ** z, t = 256 * 2 ** (v.z - z), x0 = v.x * n - w / 2 / t, y0 = v.y * n - h / 2 / t, L = [];
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(n, y0 + h / t); y++) for (let x = Math.floor(x0); x < x0 + w / t; x++) L.push({ k: `${z}/${((x % n) + n) % n}/${y}`, x: (x - x0) * t, y: (y - y0) * t, t });
  return L;
}

const COL = ['#62e3ea', '#9be2dc', '#cfe1c6', '#ffe0b0', '#ffc083', '#ff9f6b', '#ff7a6b'];
export const LEYENDA = `linear-gradient(90deg,${COL.join(',')})`;
/** Dibuja el mapa en el. Con movil = true se puede arrastrar y ampliar. */
export function mapa(el, P, movil = false) {
  const R = ritmos(P), K = hitos(P), X = P.map((p) => mX(p[1])), Y = P.map((p) => mY(p[0])), puestas = new Map();
  el.innerHTML = '<div class="los"></div><svg class="tra" aria-hidden="true"></svg>';
  const los = el.firstChild, svg = el.lastChild; let w = el.clientWidth, h = el.clientHeight, v = encuadra(P, w, h), pide = 0;
  function dibuja() {
    pide = 0; const L = losetas(v, w, h), vale = new Set(L.map((l) => l.k + l.x));
    for (const [k, i] of puestas) if (!L.some((l) => l.k === k)) { i.remove(); puestas.delete(k); }
    for (const l of L) { let i = puestas.get(l.k); if (!i) { i = new Image(); i.alt = ''; i.draggable = false; i.onload = () => { i.style.opacity = 1; el.classList.add('con'); }; i.onerror = () => { i.style.display = 'none'; }; i.src = `mapa/${l.k}.png`; puestas.set(l.k, i); los.append(i); } i.style.transform = `translate(${l.x}px,${l.y}px)`; i.style.width = i.style.height = `${l.t + 0.6}px`; } void vale;
    const e = 256 * 2 ** v.z, x = (i) => ((X[i] - v.x) * e + w / 2).toFixed(1), y = (i) => ((Y[i] - v.y) * e + h / 2).toFixed(1), g = COL.map(() => '');
    let base = ''; for (let i = 0; i < P.length; i++) { base += `${i ? 'L' : 'M'}${x(i)} ${y(i)}`; if (i) g[Math.round(R.r[i - 1] * (COL.length - 1))] += `M${x(i - 1)} ${y(i - 1)}L${x(i)} ${y(i)}`; }
    const u = P.length - 1, px = (a) => ((mX(a) - v.x) * e + w / 2).toFixed(1), py = (a) => ((mY(a) - v.y) * e + h / 2).toFixed(1), usados = [[+x(0), +y(0)], [+x(u), +y(u)]];
    const km = K.map(([la, lo, n]) => { const a = +px(lo), b = +py(la); if (usados.some((q) => Math.hypot(q[0] - a, q[1] - b) < 21)) return ''; usados.push([a, b]); return `<circle cx="${a}" cy="${b}" r="8.5" fill="#06202e" stroke="#eaf6fa" stroke-width="1.2"/><text x="${a}" y="${b + 3.6}" text-anchor="middle" font-family="Urbanist,sans-serif" font-size="10.5" font-weight="600" fill="#eaf6fa">${n}</text>`; }).join('');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${base}" stroke="#03101a" stroke-opacity=".75" stroke-width="8"/>${g.map((d, i) => (d ? `<path d="${d}" stroke="${COL[i]}" stroke-width="4.2"/>` : '')).join('')}</g>${km}<circle cx="${x(u)}" cy="${y(u)}" r="7" fill="#ff7a6b" stroke="#fff" stroke-width="2.4"/><circle cx="${x(0)}" cy="${y(0)}" r="7" fill="#74f0b4" stroke="#fff" stroke-width="2.4"/>`;
  }
  const luego = () => { pide ||= requestAnimationFrame(dibuja); };
  const zoom = (d, px = w / 2, py = h / 2) => { const z = Math.max(3, Math.min(18.5, v.z + d)), a = 256 * 2 ** v.z, b = 256 * 2 ** z; v = { x: v.x + (px - w / 2) * (1 / a - 1 / b), y: v.y + (py - h / 2) * (1 / a - 1 / b), z }; luego(); };
  const mide = () => { const a = el.clientWidth, b = el.clientHeight; if (!a || (a === w && b === h)) return; w = a; h = b; if (!movil) v = encuadra(P, w, h); luego(); };
  const ob = new ResizeObserver(mide); ob.observe(el); dibuja();
  if (movil) {
    const D = new Map(); let toque = 0; const q = (ev) => { const r = el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    el.addEventListener('pointerdown', (ev) => { el.setPointerCapture(ev.pointerId); D.set(ev.pointerId, q(ev)); if (D.size === 1) { const t = Date.now(); if (t - toque < 300) { zoom(1, ...q(ev)); toque = 0; } else toque = t; } else toque = 0; });
    el.addEventListener('pointermove', (ev) => {
      const a = D.get(ev.pointerId); if (!a) return; const b = q(ev), e = 256 * 2 ** v.z;
      if (D.size === 1) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) toque = 0; v.x -= (b[0] - a[0]) / e; v.y -= (b[1] - a[1]) / e; D.set(ev.pointerId, b); luego(); } else if (D.size === 2) {
        const o = [...D].find(([k]) => k !== ev.pointerId)[1], da = Math.hypot(a[0] - o[0], a[1] - o[1]), db = Math.hypot(b[0] - o[0], b[1] - o[1]); v.x -= (b[0] - a[0]) / 2 / e; v.y -= (b[1] - a[1]) / 2 / e; if (da > 10 && db > 10) zoom(Math.log2(db / da), (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); D.set(ev.pointerId, b); luego();
      }
    });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (ev) => D.delete(ev.pointerId));
    el.addEventListener('wheel', (ev) => { ev.preventDefault(); zoom(-ev.deltaY / 300, ...q(ev)); }, { passive: false });
  }
  return { zoom, centra: () => { v = encuadra(P, w, h); luego(); }, fin: () => ob.disconnect(), R };
}
