import * as D from './datos.js';
import { leerFilas, estado, escrito, marcador, clave as claveLab, GRUPOS } from './labs.js';
import { leerDias, leerActividad } from './garmin.js';
import { sueno, recuperacion, esfuerzo, carga, aNota, rango, baseline, addDays } from './notas.js';
import { crearGym } from './gym.js';
import { expande, mapa, LEYENDA } from './ruta.js';
import { physiologicalAge, inputsFromHistory, vo2Median, zonesToMinutes } from './edad-fisiologica.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ok = (x) => typeof x === 'number' && Number.isFinite(x);
const f0 = (v) => (ok(v) ? Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }) : '–');
const f1 = (v) => (ok(v) ? v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : '–');
const hm = (m) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(Math.round(m) / 60)} h ${String(Math.round(m) % 60).padStart(2, '0')}`);
const ritmo = (x) => { const s = Math.round(x * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const fecha = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', o);
const nume = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return ok(n) ? n : null; };
const aviso = (t) => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), 3500); };

/* ---------- piezas ---------- */
const P = { amp: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>', cen: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>', comp: '<path d="M12 14V4M8 7.5L12 4l4 3.5M6 11H5v9h14v-9h-1"/>', plus: '<path d="M12 5v14M5 12h14"/>', hecho: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', menos: '<path d="M5 12h14"/>', sube: '<path d="M12 19V6M6 11l6-6 6 6"/>', baja: '<path d="M12 5v13M6 13l6 6 6-6"/>', lapiz: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', casa: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>', pdf: '<path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M12 17v-6M9.5 13.5L12 11l2.5 2.5"/>', rec: '<path d="M12 20s-8-5-8-11a4.3 4.3 0 0 1 8-2 4.3 4.3 0 0 1 8 2c0 6-8 11-8 11z"/>', moon: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', age: '<circle cx="12" cy="5" r="2.2"/><path d="M6 9l6 1 6-1M12 10v5M12 15l-3 6M12 15l3 6"/>', ir: '<path d="M8 16l8-8M9 8h7v7"/>', lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9"/>', heart: '<path d="M12 20s-8-5-8-11a4.3 4.3 0 0 1 8-2 4.3 4.3 0 0 1 8 2c0 6-8 11-8 11z"/>', trend: '<path d="M3 16l5-5 4 3 8-9M15 5h5v5"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', run: '<path d="M3 12h4l3-7 4 14 3-7h4"/>', set: '<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16" r="3"/>', strength: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', walk: '<path d="M8 20l3-6-2-4 4-3 3 3M11 14l4 6M13 4h.01"/>', ride: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8"/>', swim: '<path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2.5-1.5 4.5-1.5S19 17 21 17M6 12l5-5 6 5"/>', other: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>' };
const ic = (n, s = 15) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const hd = (i, t, r = '') => `<div class="hd"><h2>${t}</h2><span>${esc(r)}</span></div>`;
const card = (...x) => `<section class="card">${x.join('')}</section>`;
const tile = (n, v, u = '', s = '') => `<div class="tile"><span>${n}</span><span class="n">${v} <small>${u}</small></span>${s ? `<small>${s}</small>` : ''}</div>`;
const RAMP = {
  rec: [[[0, '#8aa6ad'], [33, '#5cc3d6'], [66, '#62e3c8'], [100, '#7df7ae']]],
  sue: [[[0, '#9a9fc0'], [33, '#8f95ea'], [66, '#a59aff'], [100, '#cdb8ff']]],
  esf: [[[0, '#ffe0b0'], [40, '#ffb978'], [62, '#ff9a5c'], [85, '#ff6b5e']]],
};
const mix = (s, v) => {
  v = Math.max(s[0][0], Math.min(s.at(-1)[0], v));
  const i = Math.max(1, s.findIndex((x) => v <= x[0])), [a, b] = [s[i - 1], s[i]], t = (v - a[0]) / (b[0] - a[0]);
  return '#' + [1, 3, 5].map((k) => Math.round(parseInt(a[1].slice(k, k + 2), 16) * (1 - t) + parseInt(b[1].slice(k, k + 2), 16) * t).toString(16).padStart(2, '0')).join('');
};
let cabecera = ''; // segunda línea del encabezado: la pone cada pantalla al dibujarse
function hero(tipo, nota, arriba, titulo, sub, extra = '', banda = null) {
  const c = mix(RAMP[tipo][0], nota), pt = (x, r) => { const a = Math.PI * (1 - x / 100); return `${(162 + r * Math.cos(a)).toFixed(1)} ${(160 - r * Math.sin(a)).toFixed(1)}`; };
  let t = ''; cabecera = arriba;
  for (let i = 0; i <= 60; i++) { const p = (i / 60) * 100, on = nota > 0 && p <= nota, b = banda && p >= banda[0] && p <= banda[1]; t += `<path d="M${pt(p, 150)}L${pt(p, on ? 133 : 139)}" stroke="${on ? c : b ? '#fff' : '#9cc6d8'}" stroke-opacity="${on ? (0.45 + (0.55 * p) / nota).toFixed(2) : b ? 0.65 : 0.22}"/>`; }
  const [x, y] = pt(nota, 152).split(' ');
  return `<section class="medidor"><svg class="gauge" viewBox="0 0 324 176" role="img" aria-label="${nota} de 100${banda ? `. Rango de hoy: ${banda[0]} a ${banda[1]}` : ''}"><g stroke-width="2.7" stroke-linecap="round">${t}</g><circle cx="${x}" cy="${y}" r="4.8" fill="#fff"/><text x="${nota > 99 ? 156 : 159}" y="158" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="200" font-size="100" letter-spacing="-5" fill="#fff">${nota}</text></svg>
<div class="cen"><h1>${esc(titulo)}</h1><p class="sub" style="font-size:15px">${esc(sub)}</p></div></section>${extra ? card(extra) : ''}`;
}
const barras = (tipo, parts) => `<div style="display:grid;gap:7px">${parts.map((p) => `<div class="fila"><span>${p.name}</span><span class="pista"><i style="width:${Math.max(2, p.score)}%;background:${mix(RAMP[tipo][0], p.score)}"></i></span><b>${p.text}</b></div>`).join('')}</div>`;
function semana(titulo, tipo, fin, valor, tope = 100, txt = f0, k = 1) {
  const v = Array.from({ length: 7 }, (_, i) => { const d = addDays(fin, i - 6); return [d, valor(d)]; }), con = v.filter((x) => ok(x[1]));
  if (!con.length) return '';
  return card(hd('trend', titulo, 'media ' + txt(con.reduce((a, x) => a + x[1], 0) / con.length)), `<div class="sem">${v.map(([d, x]) => `<div><u><i style="height:${ok(x) ? Math.min(100, (x / tope) * 100) : 0}%;background:${ok(x) ? mix(RAMP[tipo][0], x * k) : 'none'}"></i></u>${txt(x)}<br>${fecha(d, { weekday: 'narrow' })}</div>`).join('')}</div>`);
}

/* ---------- estado ---------- */
let U = null, C = null, dias = {}, acts = [], vista = 'hoy', detalle = null, filtro = 'Todas', cuantas = 5, lote = null, edita = null, verLab = 'todos', ocupado = false, fallo = '';
const clave = () => C?.garmin?.clave || '';
const actividades = (o) => Object.values(o).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
const maxHR = () => nume(C.perfil.fcMax) || C.garmin?.maxHR || 190;
const NOMBRE = { run: 'Running', strength: 'Gym', walk: 'Caminata', ride: 'Bicicleta', swim: 'Natación', other: 'Otra actividad' };
const reciente = (k) => { for (let i = 0; i < 90; i++) { const d = addDays(hoy(), -i); if (ok(dias[d]?.[k])) return { v: dias[d][k], d }; } return null; };
const edadDe = (nac) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(nac || '')) return null; const h = hoy(); return +h.slice(0, 4) - +nac.slice(0, 4) - (h.slice(5) < nac.slice(5) ? 1 : 0); };

function edad() {
  const p = C.perfil, age = edadDe(p.nac);
  if (!ok(age) || age < 25 || age > 80 || !p.sexo) return null;
  const ent = inputsFromHistory({
    profile: { age, sex: p.sexo, heightCm: nume(p.estatura) ?? undefined }, today: hoy(),
    days: Object.entries(dias).map(([date, d]) => ({ ...d, date, sleep: d.sleepStartMs ? { start: d.sleepStartMs, end: d.sleepEndMs } : null })),
    activities: acts.map((a) => ({ date: a.date, type: /strength|weight/i.test(a.type) ? 'strength' : a.kind, minutes: a.minutes ?? a.durationMin ?? 0, zones: a.zones && { z1: a.zones[0], z2: a.zones[1], z3: a.zones[2], z4: a.zones[3], z5: a.zones[4] } })),
  });
  if (!ok(ent.vo2max)) ent.vo2max = reciente('vo2max')?.v; // cambia despacio: vale el último de 90 días
  if (ok(nume(p.peso))) ent.weightKg = nume(p.peso);
  if (ok(nume(p.grasa))) ent.bodyFatPct = nume(p.grasa);
  return { ent, real: age, ...physiologicalAge(ent) };
}

/* ---------- sincronizar ---------- */
async function sincronizar(silencio) {
  if (ocupado || !clave()) return;
  const uid = U.uid, T = hoy(); ocupado = true; fallo = ''; if (!silencio) aviso('Sincronizando con Garmin…');
  try {
    const u = C.garmin?.ultima, inicio = addDays(T, -91);
    let desde = u ? addDays(new Date(u).toISOString().slice(0, 10), -3) : inicio;
    if (desde < inicio) desde = inicio;
    const nd = {}, na = {}; let info = {}, errores = [];
    for (let a = desde; a <= T; a = addDays(a, 28)) {
      const b = addDays(a, 27) < T ? addDays(a, 27) : T, r = await leerDias(clave(), a, b);
      Object.assign(nd, r.days); for (const x of r.activities) na[x.id] = x; info = r.garmin; errores = r.errors;
    }
    if (U?.uid !== uid) return; // cambió la sesión
    for (const [d, v] of Object.entries(nd)) dias[d] = { ...dias[d], ...v };
    acts = actividades({ ...Object.fromEntries(acts.map((a) => [a.id, a])), ...na });
    const g = { ...C.garmin, ...Object.fromEntries(Object.entries(info).filter(([, v]) => ok(v))), ultima: Date.now() };
    C.garmin = g;
    const mes = {}, M = (d) => (mes[d.slice(0, 7)] ??= { dias: {}, actividades: {}, notas: {} });
    for (const d of Object.keys(nd)) {
      M(d).dias[d] = nd[d];
      M(d).notas[d] = { recuperacion: recuperacion(dias, d)?.score ?? null, sueno: sueno(dias, d)?.score ?? null, esfuerzo: esfuerzo(dias, acts, d, maxHR())?.score ?? null };
    }
    for (const a of Object.values(na)) M(a.date).actividades[a.id] = a;
    const e = edad(); if (ok(e?.age)) (M(T).notas[T] ??= {}).edadFisica = Math.round(e.age * 10) / 10;
    await D.guardarMeses(uid, mes);
    await D.guardarCuenta(uid, { garmin: g });
    if (errores.length) fallo = 'No llegó todo: ' + errores.join(', ');
    if (!silencio) aviso('Datos actualizados');
  } catch (e) { fallo = D.textoError(e); if (!silencio) aviso(fallo); } finally { ocupado = false; if (U?.uid === uid && vista !== 'set' && !(vista === 'esf' && G.p)) pintar(); }
}

/* ---------- vistas ---------- */
const TABS = [['hoy', 'Inicio', 'casa'], ['rec', 'Recuperación', 'rec'], ['sue', 'Sueño', 'moon'], ['esf', 'Esfuerzo', 'bolt'], ['eda', 'Edad física', 'age'], ['lab', 'Laboratorios', 'lab']];
const LOGO = '<img class="logo" src="icono.svg" alt="">';
const vacio = (t, s, b = '') => card(`<div class="cen" style="display:grid;gap:10px;justify-items:center;padding:28px 8px"><h1>${t}</h1><p class="sub">${esc(s)}</p>${b}</div>`);
const sinDatos = (que) => (!clave() ? vacio('Conecta tu Garmin', `Hace falta para calcular ${que}.`, '<button class="bt p" data-v="set">Ir a configuración</button>')
  : ocupado ? vacio('Leyendo tu Garmin', 'La primera vez se traen 90 días y tarda un poco más.') : vacio('Aún no hay datos', fallo || `Sincroniza el reloj con Garmin Connect para calcular ${que}.`, '<button class="bt b" data-sync>Sincronizar</button>'));
const ultimo = (f) => { for (let i = 0; i < 7; i++) { const d = addDays(hoy(), -i), r = f(d); if (r) return { d, r }; } return null; };
const dia = (d) => (d === hoy() ? 'Hoy' : d === addDays(hoy(), -1) ? 'Ayer' : fecha(d));

function mini(t, n, x) {
  const v = x?.r.score, [ra] = RAMP[t], c = ok(v) ? mix(ra, v) : '#93adbb', w = Math.max(v || 0, 0.5), px = 50 - 40 * Math.cos((Math.PI * w) / 100), py = 50 - 40 * Math.sin((Math.PI * w) / 100);
  return `<button class="mini" data-v="${t}" aria-label="${n}: ${ok(v) ? `${v} de 100` : 'sin datos'}"><svg viewBox="0 0 100 60" aria-hidden="true"><g fill="none" stroke-width="5" stroke-linecap="round"><path d="M10 50A40 40 0 0 1 90 50" stroke="rgba(170,215,235,.16)"/>${ok(v) ? `<path d="M10 50A40 40 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}" stroke="${c}"/>` : ''}</g><text x="50" y="52" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="300" font-size="31" fill="#fff">${ok(v) ? v : '–'}</text></svg><strong style="color:${c}">${n}</strong><small>${x ? (t === 'esf' ? (x.r.n ? `${x.r.n} ${x.r.n === 1 ? 'sesión' : 'sesiones'}` : 'Sin sesiones') : dia(x.d)) : 'Sin datos'}</small></button>`;
}
/* laboratorios */
const EST = { optimo: ['Óptimo', '#74f0b4'], estable: ['Estable', '#ffb26b'], fuera: ['Fuera de rango', '#ff8577'], sin: ['Sin rango', '#93adbb'] };
const labs = () => { const L = [...(C.labs || [])].sort((a, b) => b.fecha.localeCompare(a.fecha)), m = new Map(); for (const x of L) { const k = claveLab(x); if (!m.has(k)) m.set(k, { ...x, grupo: x.grupo || marcador(x.nombre).grupo, antes: null }); else if (!m.get(k).antes) m.get(k).antes = x; } return [...m.values()]; };
const cuenta = (L) => L.reduce((n, x) => { n[estado(x)]++; return n; }, { optimo: 0, estable: 0, fuera: 0, sin: 0 });
const fv = (v) => (ok(v) ? v.toLocaleString('es-ES', { maximumFractionDigits: 3, useGrouping: 'always' }) : '');
const rangoTxt = (x) => (x.texto ? (x.ref ? `Esperado: ${esc(x.ref)}` : '') : x.min !== null && x.max !== null ? `${fv(x.min)} a ${fv(x.max)}` : x.max !== null ? `Hasta ${fv(x.max)}` : x.min !== null ? `Desde ${fv(x.min)}` : 'Sin rango');
function filaLab(suelta) {
  const L = labs(), n = cuenta(L); if (!L.length && !suelta) return '';
  const h = `<button class="act" data-v="lab"><span class="ic2" style="color:var(--a2)">${ic('lab', 21)}</span><span class="tx"><strong>Laboratorios</strong><span>${L.length ? `${L.length} marcadores, ${n.optimo} óptimos` : 'Adjunta tu primera analítica'}</span></span><span style="font-weight:600;color:${n.fuera ? EST.fuera[1] : EST.optimo[1]}">${L.length ? (n.fuera ? `${n.fuera} fuera` : 'Todo en rango') : ''}</span>${ic('next', 18)}</button>`;
  return suelta ? h : `<section class="card" style="padding-top:4px;padding-bottom:4px">${h}</section>`;
}
function barraLab(x) {
  if (x.texto || (x.min === null && x.max === null)) return '';
  const lo = x.min ?? 0, hi = x.max ?? Math.max(x.valor * 1.15, lo * 2), m = (hi - lo) * 0.35 || 1, A = Math.min(x.min ? lo - m : lo, x.valor - m * 0.15), B = Math.max(hi + m, x.valor + m * 0.15), k = (v) => ((v - A) / (B - A)) * 100, b = (hi - lo) * 0.15;
  const o1 = x.min ? (x.max === null ? lo * 1.15 : lo + b) : lo, o2 = x.max === null ? hi : x.min ? hi - b : hi * 0.85, z = (a, c, q) => `<i style="left:${k(a)}%;width:${Math.max(0, k(c) - k(a))}%;background:${q};border-radius:0"></i>`;
  return `<div class="rng">${z(lo, o1, 'rgba(255,178,107,.45)')}${z(o1, o2, 'rgba(116,240,180,.42)')}${z(o2, hi, 'rgba(255,178,107,.45)')}<b style="left:${k(x.valor)}%;background:#fff;box-shadow:0 0 0 2px #0a1a26"></b></div>`;
}
function marcadorHtml(x) {
  const [t, c] = EST[estado(x)], a = x.antes, d = a && ok(a.valor) && ok(x.valor) && a.unidad === x.unidad ? x.valor - a.valor : null;
  return `<button class="mk" data-ed="${esc(x.id)}" aria-label="${esc(x.nombre)}: ${x.texto ? esc(x.texto) : fv(x.valor)} ${esc(x.unidad)}, ${t}. Editar"><div class="l"><strong>${esc(x.nombre)} <span class="lap">${ic('lapiz', 13)}</span></strong><span class="n" style="font-size:24px;color:${c}">${x.texto ? `<span style="font:600 15px Urbanist,sans-serif">${esc(x.texto)}</span>` : `${esc(x.signo || '')}${fv(x.valor)}`} <small>${esc(x.unidad)}</small></span></div>${barraLab(x)}<div class="l sub"><span><span style="color:${c}">${t}</span>${rangoTxt(x) && rangoTxt(x) !== t ? ` · ${rangoTxt(x)}` : ''}</span><span>${d === null ? fecha(x.fecha, { day: 'numeric', month: 'short', year: '2-digit' }) : `${d > 0 ? '+' : d < 0 ? '−' : '='}${d ? fv(Math.abs(Math.round(d * 1000) / 1000)) : ''} desde ${fecha(a.fecha, { month: 'short', year: '2-digit' })}`}</span></div></button>`;
}
const botonPdf = (t) => `<label class="bt b pdf">${ic('pdf', 19)}${t}<input type="file" id="fpdf" accept="application/pdf,.pdf"></label>`;
function verEdicion() {
  const x = C.labs.find((q) => q.id === edita); if (!x) { edita = null; return V.lab(); }
  const [t, c] = EST[estado(x)], es = (v) => (ok(v) ? String(v).replace('.', ',') : ''), k = claveLab(x), inf = (C.informes || []).find((q) => q.id === x.informe);
  const cp = (i, n, v, a = '') => `<div class="campo"><label for="m_${i}">${n}</label><input id="m_${i}" name="${i}" value="${esc(v)}" ${a}></div>`, num = 'inputmode="decimal"';
  const otros = C.labs.filter((q) => q.id !== x.id && claveLab(q) === k).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<button class="bt" data-cierra style="align-self:flex-start;display:flex;align-items:center;gap:6px;padding-left:12px">${ic('back', 18)}Laboratorios</button>`
    + card(`<div class="mk" style="padding:0;border:0"><div class="l"><h1>${esc(x.nombre)}</h1><span class="n" style="font-size:28px;color:${c}">${x.texto ? `<span style="font:600 16px Urbanist,sans-serif">${esc(x.texto)}</span>` : `${esc(x.signo || '')}${fv(x.valor)}`} <small>${esc(x.unidad)}</small></span></div>${barraLab(x)}<div class="l sub"><span style="color:${c}">${t}</span><span>${fecha(x.fecha, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div></div>`, inf ? `<p class="sub" style="overflow-wrap:anywhere">Viene de ${esc(inf.nombre)}.</p>` : '')
    + card(hd('lapiz', 'Editar'), `<form id="fmk">${cp('nombre', 'Marcador', x.nombre, 'required maxlength="60"')}${x.texto ? `<div class="dos">${cp('texto', 'Resultado', x.texto, 'required maxlength="60"')}${cp('ref', 'Esperado', x.ref || '', 'maxlength="60"')}</div>` : `<div class="dos">${cp('valor', 'Valor', es(x.valor), `required ${num}`)}${cp('unidad', 'Unidad', x.unidad, 'maxlength="20"')}</div><div class="dos">${cp('min', 'Mínimo del rango', es(x.min), num)}${cp('max', 'Máximo del rango', es(x.max), num)}</div><p class="sub">Si tu laboratorio solo da un límite, deja el otro vacío.</p>`}${cp('fecha', 'Fecha', x.fecha, `type="date" required max="${hoy()}"`)}<p class="err" role="alert"></p><button class="bt b">Guardar cambios</button><button type="button" class="tx-b" data-borramk>Borrar este valor</button></form>`)
    + (otros.length ? card(hd('trend', 'Otras fechas', String(otros.length)), `<div>${otros.map((q) => `<button class="act" data-ed="${esc(q.id)}" style="min-height:56px"><span class="tx"><strong>${q.texto ? esc(q.texto) : `${esc(q.signo || '')}${fv(q.valor)}`} <small class="sub">${esc(q.unidad)}</small></strong><span>${fecha(q.fecha, { day: 'numeric', month: 'short', year: 'numeric' })}</span></span><span style="color:${EST[estado(q)][1]}">${EST[estado(q)][0]}</span>${ic('next', 18)}</button>`).join('')}</div>`) : '');
}
const LEY = '<p class="sub">El rango es el de tu laboratorio. <b style="color:#74f0b4">Óptimo</b>: dentro y con holgura. <b style="color:#ffb26b">Estable</b>: dentro, pero cerca de un límite. <b style="color:#ff8577">Fuera de rango</b>: no lo cumple. Es una orientación, no un diagnóstico: coméntalo con tu médico.</p>';
function verLote() {
  const L = lote; if (L.leyendo) return vacio('Leyendo tu analítica', L.nombre);
  if (L.pide) return card(hd('pdf', 'PDF protegido'), `<form id="fclv"><p class="sub">${esc(L.nombre)} tiene contraseña. Muchos laboratorios usan tu número de documento. No se guarda.</p><div class="campo"><label for="pdfc">Contraseña del PDF</label><input id="pdfc" name="c" type="password" autocomplete="off" required></div><p class="err" role="alert">${L.mala ? 'Esa contraseña no abre el archivo.' : ''}</p><button class="bt b">Abrir</button><button type="button" class="tx-b" data-cancela>Cancelar</button></form>`);
  const sel = L.valores.filter((x) => x.si), n = cuenta(sel), dudas = L.valores.filter((x) => x.duda).length;
  const inp = (i, k, t, v, m = 'inputmode="decimal"') => `<div class="campo"><label for="e${i}${k}">${t}</label><input id="e${i}${k}" data-e="${i}" data-k="${k}" value="${esc(v ?? '')}" ${m}></div>`, es = (v) => (ok(v) ? String(v).replace('.', ',') : '');
  return `<div><h1 style="font-size:24px">Revisa antes de guardar</h1><p class="sub">${esc(L.nombre)}</p></div>`
    + card(`${anillo(n)}${dudas ? `<p class="err" style="min-height:0">${dudas === 1 ? 'Hay 1 por comprobar' : `Hay ${dudas} por comprobar`}. Compáralos con tu PDF.</p>` : '<p class="sub">Compara algunos con tu PDF: la lectura automática puede fallar.</p>'}<div class="campo"><label for="lf">Fecha de la analítica</label><input id="lf" type="date" max="${hoy()}" value="${L.fecha || ''}">${L.fecha ? '' : '<span class="err">No la encontré en el PDF: elígela.</span>'}</div>`)
    + card(`<div>${L.valores.map((x, i) => { const [t, c] = EST[estado(x)]; return `<div class="rv"><input type="checkbox" data-si="${i}" aria-label="Guardar ${esc(x.nombre)}" ${x.si ? 'checked' : ''}><details ${x.abierto ? 'open' : ''}><summary><span class="tx"><strong>${esc(x.nombre)}</strong><span class="sub">${rangoTxt(x)}${x.duda ? ` · <span style="color:var(--av)">${x.duda}</span>` : ''}</span></span><span style="text-align:right"><strong>${x.texto ? esc(x.texto) : `${esc(x.signo || '')}${fv(x.valor)}`} <small class="sub">${esc(x.unidad)}</small></strong><br><span style="font-size:12px;color:${c}">${t}</span></span></summary>${x.texto ? '<p class="sub">Resultado en texto: quítalo si no es correcto.</p>' : `<div class="tresc">${inp(i, 'valor', 'Valor', es(x.valor))}${inp(i, 'min', 'Mínimo', es(x.min))}${inp(i, 'max', 'Máximo', es(x.max))}</div>`}</details></div>`; }).join('')}</div>`)
    + `<p class="err" role="alert" id="lerr"></p><button class="bt p" data-guardalote ${sel.length ? '' : 'disabled'}>Guardar ${sel.length} ${sel.length === 1 ? 'resultado' : 'resultados'}</button><button class="tx-b" data-cancela>Descartar</button>`;
}
function anillo(n) { // total en el centro; las cantidades van también en la leyenda, no solo en el color
  const K = ['optimo', 'estable', 'fuera', 'sin'].filter((k) => n[k]), tot = K.reduce((a, k) => a + n[k], 0), R = 50, L = 2 * Math.PI * R, hueco = K.length > 1 ? 10 : 0; let at = 0;
  const arcos = K.map((k) => { const l = (n[k] / tot) * L, a = `<circle cx="60" cy="60" r="${R}" stroke="${EST[k][1]}" stroke-dasharray="${Math.max(0.1, l - hueco).toFixed(2)} ${L.toFixed(2)}" stroke-dashoffset="${(-at - hueco / 2).toFixed(2)}"/>`; at += l; return a; }).join('');
  return `<div class="anillo"><svg viewBox="0 0 120 120" role="img" aria-label="${tot} resultados: ${K.map((k) => `${n[k]} ${EST[k][0].toLowerCase()}`).join(', ')}"><g fill="none" stroke-width="7" stroke-linecap="round" transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="${R}" stroke="rgba(170,215,235,.1)"/>${arcos}</g><text x="60" y="${tot > 99 ? 74 : 76}" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="200" font-size="${tot > 99 ? 40 : 47}" fill="#fff">${tot}</text></svg><ul>${['optimo', 'estable', 'fuera', ...(n.sin ? ['sin'] : [])].map((k) => `<li><i style="background:${EST[k][1]}"></i><span>${EST[k][0]}</span><b class="n">${n[k]}</b></li>`).join('')}</ul></div>`;
}
async function abrirPdf(archivo, password) {
  const uid = U.uid, base = { nombre: archivo.name || 'analítica.pdf', archivo }, yo = (lote = { ...base, leyendo: true }); pintar();
  try {
    if (archivo.size > 25e6) throw new Error('El archivo pesa más de 25 MB.');
    const datos = new Uint8Array(await archivo.arrayBuffer()), { leerPdf } = await import('./pdf.js'), filas = await leerPdf(datos, password);
    if (lote !== yo || U?.uid !== uid) return;
    if (!filas.length) throw new Error('Este PDF es una imagen escaneada y no tiene texto que leer. Pide a tu laboratorio el PDF original o añade los valores a mano.');
    const r = leerFilas(filas); if (!r.valores.length) throw new Error('No encontré resultados en este PDF. Puedes añadirlos a mano.');
    lote = { ...base, fecha: r.fecha, valores: r.valores.map((x) => ({ ...x, si: true })) };
  } catch (e) {
    if (lote !== yo) return;
    if (e?.name === 'PasswordException') lote = { ...base, pide: true, mala: password !== undefined };
    else { lote = null; errLab = e?.name === 'InvalidPDFException' ? 'El archivo no es un PDF válido.' : e.message; }
  }
  if (vista === 'lab') { pintar(); scrollTo(0, 0); }
}
let errLab = '', alturaLab = 0;
function cierraEdicion() { edita = null; pintar(); scrollTo(0, alturaLab); }
// Quita un valor y ajusta su analítica; si era el último, la analítica también se va.
const sinValor = (x) => ({ labs: C.labs.filter((q) => q.id !== x.id), informes: (C.informes || []).map((q) => (q.id === x.informe ? { ...q, n: q.n - 1 } : q)).filter((q) => q.n > 0) });

const CUERPO = '<img src="cuerpo.webp" alt="" width="1200" height="1550">';
// Figura de Inicio: cada etiqueta lleva a su pantalla y solo aparece si hay dato.
function figura(sue, pulso, esf) {
  const L = [[ok(sue) && f0(sue), 'sue', 'Sueño', mix(RAMP.sue[0], sue || 0), 'left:4.4%;top:29%', 'M96 123L224 77', 224, 77], [ok(pulso) && f0(pulso) + ' ppm', 'rec', 'Pulso', '#62e3ea', 'left:4.4%;top:59%', 'M112 250L237 209', 237, 209], [ok(esf) && f0(esf), 'esf', 'Esfuerzo', mix(RAMP.esf[0], esf || 0), 'right:4.4%;top:77%', 'M246 326L208 302', 208, 302]].filter((x) => x[0] !== false);
  return `<div class="fig">${CUERPO}<svg viewBox="0 0 360 424" fill="none" aria-hidden="true">${L.map((x) => `<path d="${x[5]}" stroke="#d7f3fa" stroke-opacity=".6"/><circle cx="${x[6]}" cy="${x[7]}" r="4" fill="#fff"/><circle cx="${x[6]}" cy="${x[7]}" r="9" stroke="#fff" stroke-opacity=".4"/>`).join('')}</svg>${L.map((x) => `<button class="pin" data-v="${x[1]}" style="${x[4]}"><i style="background:${x[3]}"></i><span>${x[2]}</span>${x[0]}</button>`).join('')}</div>`;
}
function desglose(e) {
  const p = (e.parts || []).filter((x) => x.pts >= 0.05); if (!p.length) return '';
  const m = Math.max(...p.map((x) => x.pts)), dia = p.filter((x) => !x.ej).reduce((s, x) => s + x.pts, 0);
  return card(hd('bolt', 'De dónde sale', 'puntos'), `<div style="display:grid;gap:9px">${p.map((x) => `<div class="fila" style="grid-template-columns:128px 1fr 38px"><span>${x.name}</span><span class="pista"><i style="width:${Math.max(2, (x.pts / m) * 100)}%;background:${x.ej ? '#ffb26b' : '#62e3ea'}"></i></span><b>${f1(x.pts)}</b></div>`).join('')}</div>`, `<p class="sub">Tu actividad diaria suma ${f1(dia)} puntos. Como mucho puede llegar a 14, para que pese menos que un entrenamiento.</p>`);
}
function tarjetaVo2(r) {
  const u = reciente('vo2max'); if (!u) return '';
  const h = Object.keys(dias).filter((d) => ok(dias[d].vo2max)).sort().map((d) => [Date.parse(d), dias[d].vo2max]), v = h.map((x) => x[1]), lo = Math.min(...v) - 1, hi = Math.max(...v) + 1, a = h[0][0], z = h.at(-1)[0];
  const xy = ([t, y]) => [((t - a) / (z - a || 1)) * 312 + 7, 62 - ((y - lo) / (hi - lo)) * 54].map((n) => n.toFixed(1)), [cx, cy] = xy(h.at(-1));
  const dif = u.v - h[0][1], med = r && vo2Median(r.real, C.perfil.sexo), y = r?.factors.vo2max;
  return card(hd('run', 'VO2 máx', dia(u.d).toLowerCase()), `<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px"><span class="n" style="font-size:56px;line-height:1">${f1(u.v)}</span><div style="text-align:right"><strong>${ok(y) ? (Math.abs(y) < 0.05 ? 'No cambia tu edad física' : `${y < 0 ? 'Te quita' : 'Te añade'} ${f1(Math.abs(y))} años`) : 'ml/kg/min'}</strong><br><span class="sub">${med ? `Mediana a tu edad: ${f1(med)}` : ''}</span></div></div>`,
    h.length > 1 ? `<svg viewBox="0 0 326 70" width="100%" role="img" aria-label="VO2 máx en los últimos 90 días"><path d="${h.map((p, i) => (i ? 'L' : 'M') + xy(p).join(' ')).join('')}" fill="none" stroke="#62e3ea" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#fff"/></svg><p class="sub">${Math.abs(dif) < 0.05 ? 'Sin cambios' : `${dif > 0 ? 'Subió' : 'Bajó'} ${f1(Math.abs(dif))}`} desde el ${fecha(new Date(a).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })}.</p>` : '');
}

const V = {
  hoy() {
    const T = hoy(), R = ultimo((d) => recuperacion(dias, d)), S = ultimo((d) => sueno(dias, d)), E = esfuerzo(dias, acts, T, maxHR()) || (acts.length ? { score: 0, n: 0 } : null);
    if (!R && !S && !E) return G.inicio() + sinDatos('tus notas') + filaLab();
    const [a, b] = rango(R?.d === T ? R.r.score : null), e = E?.score ?? 0, listo = !R || R.d !== T ? '' : R.r.score < 34 ? 'Hoy toca recuperar.' : R.r.score < 67 ? 'Ve con calma.' : 'Tu cuerpo está listo.';
    const pts = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`, plan = !E ? '' : e < a ? `Te ${a - e === 1 ? 'falta' : 'faltan'} ${pts(a - e)} de esfuerzo.` : e <= b ? 'Ya estás en tu rango de esfuerzo.' : `Te pasaste ${pts(e - b)} de esfuerzo.`;
    const g = dias[T] || {}, s = S && dias[S.d], c = (k, u) => { const m = baseline(dias, k, R?.d || T); return m ? `Media ${f0(m.mean)} ${u}` : ''; }, h = R ? dias[R.d] : {}, ac = acts[0], ed = edad();
    const fila = (v, i, t, sub, val, col = 'var(--ink)', extra = '') => `<button class="act" data-v="${v}" ${extra}><span class="ic2" style="color:var(--a2)">${ic(i, 21)}</span><span class="tx"><strong>${t}</strong><span>${sub}</span></span><span class="n" style="font-size:26px;color:${col}">${val}</span>${ic('next', 18)}</button>`;
    const caja = (v, t, n, u, m) => `<button class="card" data-v="${v}"><span class="t">${t}${ic('ir', 18)}</span><span class="n">${n} <small>${u}</small></span><small>${m || '&nbsp;'}</small></button>`;
    return figura(S?.r.score, h.restingHR, E?.score) + `<h1 class="frase">${listo}${listo && plan ? '<br>' : ''}<span>${G.toca() && R?.r.score >= 34 ? 'Hoy toca gym.' : plan}</span></h1>`
      + `<section class="card" style="padding:14px 8px"><div class="tres">${mini('rec', 'Recuperación', R)}${mini('sue', 'Sueño', S)}${mini('esf', 'Esfuerzo', E && { d: T, r: E })}</div></section>`
      + G.inicio()
      + `<div class="bento">${caja('rec', 'HRV nocturna', f0(h.hrvLastNight), 'ms', c('hrvLastNight', 'ms'))}${caja('esf', 'Pasos', f0(g.steps), '', g.stepGoal ? `Meta ${f0(g.stepGoal)}` : '')}</div>`
      + card(hd('heart', 'Resumen', 'hoy'), `<div class="tiles">${tile('Dormiste', S ? hm(S.r.min) : '–', '', S ? `Pedías ${hm(S.r.need)}` : '')}${tile('Pulso en reposo', f0(h.restingHR), 'ppm', c('restingHR', 'ppm'))}${tile('Body Battery', f0(g.bodyBatteryMax), '', 'Máxima del día')}${tile('Calorías activas', f0(g.activeCalories), 'kcal')}</div>`)
      + `<section class="card" style="gap:0;padding-top:4px;padding-bottom:4px">${ac ? fila('esf', ac.kind, NOMBRE[ac.kind], `${dia(ac.date)}, ${esc(ac.time)} · ${ac.distanceKm ? f1(ac.distanceKm) + ' km' : hm(ac.minutes ?? ac.durationMin ?? 0)}`, aNota(carga(ac, maxHR())), mix(RAMP.esf[0], aNota(carga(ac, maxHR()))), `data-act="${esc(ac.id)}"`) : ''}${ok(ed?.age) ? fila('eda', 'age', 'Edad física', `${f1(Math.abs(ed.delta))} años ${ed.delta < 0 ? 'menos' : 'más'} que la real`, f1(ed.age)) : fila('eda', 'age', 'Edad física', 'Faltan datos para calcularla', '–')}${filaLab(true)}</section>`;
  },
  rec() {
    const x = ultimo((d) => recuperacion(dias, d)); if (!x) return sinDatos('tu recuperación');
    const { d, r } = x, g = dias[d], cmp = (k, u) => { const b = baseline(dias, k, d); return b ? `Media ${f1(b.mean)} ${u}` : ''; }, [a, b] = rango(r.score);
    return hero('rec', r.score, dia(d), r.score < 34 ? 'Hoy toca recuperar' : r.score < 67 ? 'Ve con calma' : 'Tu cuerpo está listo', `Esfuerzo recomendado: ${a} a ${b}`, barras('rec', r.parts))
      + card(hd('heart', 'Señales', 'frente a 30 días'), `<div class="tiles">${tile('HRV nocturna', f0(g.hrvLastNight), 'ms', cmp('hrvLastNight', 'ms'))}${tile('Pulso en reposo', f0(g.restingHR), 'ppm', cmp('restingHR', 'ppm'))}${tile('Respiración', f1(g.avgRespiration), 'rpm', cmp('avgRespiration', 'rpm'))}${tile('Body Battery', f0(g.bodyBatteryMax), '', 'Máxima del día')}</div>`)
      + semana('7 días', 'rec', d, (q) => recuperacion(dias, q)?.score);
  },
  sue() {
    const x = ultimo((d) => sueno(dias, d)); if (!x) return sinDatos('tu sueño');
    const { d, r } = x, g = dias[d], falta = Math.round(r.need - r.min), tot = ['deep', 'light', 'rem', 'awake'].reduce((s, k) => s + (g[k + 'SleepSeconds'] || 0), 0);
    const fase = (n, k, c) => (ok(g[k + 'SleepSeconds']) && tot ? `<div class="fila"><span>${n}</span><span class="pista"><i style="width:${(100 * g[k + 'SleepSeconds']) / tot}%;background:${c}"></i></span><b>${hm(g[k + 'SleepSeconds'] / 60)}</b></div>` : '');
    return hero('sue', r.score, g.sleepStart ? `${dia(d)}, ${g.sleepStart} a ${g.sleepEnd}` : dia(d), falta > 0 ? `Te faltaron ${hm(falta)}` : 'Cubriste lo que necesitabas', `Dormiste ${hm(r.min)} de las ${hm(r.need)} que pedías.`, barras('sue', r.parts))
      + card(hd('moon', 'Tu noche', 'por fases'), `<div style="display:grid;gap:8px">${fase('Profundo', 'deep', '#8d7bff')}${fase('Ligero', 'light', '#62e3ea')}${fase('REM', 'rem', '#c3b6ff')}${fase('Despierto', 'awake', '#ffffff')}</div>`)
      + semana('7 noches', 'sue', d, (q) => (dias[q]?.sleepSeconds ? dias[q].sleepSeconds / 3600 : null), 10, f1, 12.5)
      + card(hd('heart', 'Mientras dormías'), `<div class="tiles">${tile('Estrés nocturno', f0(g.avgSleepStress), '/100')}${tile('Veces despierto', f0(g.awakeCount))}${tile('Oxígeno', f0(g.avgSpO2), '%')}${tile('Nota de Garmin', f0(g.sleepScore), '/100')}</div>`);
  },
  esf() {
    if (detalle) return verDetalle();
    if (G.activa()) return G.html();
    const T = hoy(), e = esfuerzo(dias, acts, T, maxHR()) || (acts.length ? { score: 0, n: 0 } : null); if (!e) return G.pestanas() + sinDatos('tu esfuerzo');
    const [a, b] = rango(recuperacion(dias, T)?.score), g = dias[T] || {}, L = acts.filter((x) => filtro === 'Todas' || NOMBRE[x.kind] === filtro);
    return hero('esf', e.score, e.n ? `${e.n} ${e.n === 1 ? 'entrenamiento' : 'entrenamientos'} hoy` : 'Hoy, sin entrenamientos', e.score < a ? `Te faltan ${a - e.score} puntos` : e.score <= b ? 'Estás en tu rango' : `Te pasaste ${e.score - b} puntos`, `Tu rango de hoy: ${a} a ${b}`, '', [a, b]).replace(/^/, G.pestanas())
      + desglose(e)
      + card(hd('run', 'Actividades', `${L.length} en 90 días`), `<div class="seg">${['Todas', 'Gym', 'Running'].map((t) => `<button data-f="${t}" aria-pressed="${t === filtro}">${t}</button>`).join('')}</div>`, `<div>${L.slice(0, cuantas).map((x) => { const n = aNota(carga(x, maxHR())); return `<button class="act" data-act="${esc(x.id)}"><span class="ic2" style="color:${mix(RAMP.esf[0], n)}">${ic(x.kind, 21)}</span><span class="tx"><strong>${NOMBRE[x.kind]}</strong><span>${dia(x.date)}, ${esc(x.time)}</span><span style="color:#cfe3ec">${x.distanceKm ? f1(x.distanceKm) + ' km · ' : ''}${hm(x.minutes ?? x.durationMin ?? 0)}</span></span><span class="n" style="color:${mix(RAMP.esf[0], n)}">${n}</span>${ic('next', 18)}</button>`; }).join('') || '<p class="sub">No hay actividades de este tipo.</p>'}</div>`, L.length > cuantas ? '<button class="tx-b" data-mas>Ver más</button>' : '')
      + semana('7 días', 'esf', T, (q) => esfuerzo(dias, acts, q, maxHR())?.score)
      + card(hd('list', 'Movimiento', 'hoy'), `<div class="tiles">${tile('Pasos', f0(g.steps), '', g.stepGoal ? `Meta ${f0(g.stepGoal)}` : '')}${tile('Calorías activas', f0(g.activeCalories), 'kcal')}</div>`);
  },
  eda() {
    const r = edad(), g = C.garmin?.fitnessAge, OK = { vo2max: 'VO2 máx', rhr: 'Pulso en reposo', steps: 'Pasos', base: 'Zonas 1-3', intensity: 'Zonas 4-5', strength: 'Fuerza', bmi: 'Peso', regularity: 'Regularidad del sueño' };
    if (!r) return vacio('Faltan tus datos', 'Se necesitan tu fecha de nacimiento (entre 25 y 80 años) y tu sexo.', '<button class="bt p" data-v="set">Completar datos</button>') + tarjetaVo2();
    const e = r.ent, det = { vo2max: () => f1(e.vo2max), rhr: () => `${f0(e.restingHR)} ppm`, steps: () => `${f0(e.stepsPerDay)} al día`, base: () => `${f0(e.zones.z1 + e.zones.z2 + e.zones.z3)} min por semana, cuentan ${f0(zonesToMinutes(e.zones).moderate)}`, intensity: () => `${f0(e.zones.z4 + e.zones.z5)} min por semana`, strength: () => `${f0(e.strengthMin)} min por semana`, bmi: () => `${f1(e.weightKg)} kg`, regularity: () => `${f0(e.sleepRegularity)} de 100` };
    const filas = Object.entries(r.factors).sort((a, b) => a[1] - b[1]).map(([k, y]) => { const w = Math.min(50, (Math.abs(y) / 3) * 50), c = y < 0 ? 'var(--ok)' : 'var(--av)'; return `<div style="display:grid;gap:6px;padding:9px 0;border-top:1px solid var(--ln)"><div style="display:flex;justify-content:space-between;gap:10px"><span><strong>${OK[k]}</strong> <span class="sub">${det[k]()}</span></span><b style="color:${c};font-family:var(--mono);white-space:nowrap">${y > 0.05 ? '+' : y < -0.05 ? '−' : ''}${f1(Math.abs(y))}</b></div><span class="rng"><i style="background:${c};left:${y < 0 ? 50 - w : 50}%;width:${w}%"></i></span></div>`; }).join('');
    cabecera = 'Últimos 90 días'; const [en, de] = f1(r.age).split(',');
    const cab = ok(r.age) ? `<section class="edad">${CUERPO}<div><span class="gr">${en}<small>,${de || 0}</small></span><h1>${f1(Math.abs(r.delta))} años ${r.delta < 0 ? 'menos' : 'más'}</h1><p class="sub" style="font-size:15px">que tu edad real, ${r.real}</p><span class="chip"><i></i>Margen: ${f1(r.low)} a ${f1(r.high)}</span></div></section>`
      : vacio('Todavía no se puede calcular', r.missing.includes('vo2max') ? 'Falta el VO2 máx. Garmin lo estima al correr o caminar con GPS.' : 'Hacen falta más datos de tu reloj o de tu perfil.');
    return cab + (filas ? card(hd('list', 'Qué te suma y qué te resta', 'años'), `<div>${filas}</div>`) : '') + tarjetaVo2(r)
      + (r.missing.length ? card(hd('age', 'Datos que faltan'), `<p class="sub">${r.missing.map((k) => OK[k]).join(', ')}. Pasos, zonas y sueño necesitan 54 de los últimos 90 días.</p>`) : '')
      + card(`<p class="sub">Estimación basada en estudios poblacionales. Orienta hábitos y no es un diagnóstico. En las zonas 1-3, la 1 no cuenta y la 2 cuenta al 60 %.${ok(g) ? ` Fitness Age de Garmin: ${f1(g)}.` : ''}</p>`);
  },
  lab() {
    if (lote) return verLote();
    if (edita) return verEdicion();
    const L = labs(); if (L.length) cabecera = `Última: ${fecha(L.map((x) => x.fecha).sort().at(-1), { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const n = cuenta(L), orden = { fuera: 0, estable: 1, optimo: 2, sin: 3 }, ver = L.filter((x) => verLab === 'todos' || estado(x) === verLab), er = errLab ? card(`<p class="err">${esc(errLab)}</p>`) : '';
    const c = (i, t, x = '') => `<div class="campo"><label for="l_${i}">${t}</label><input id="l_${i}" name="${i}" ${x}></div>`;
    const grupos = GRUPOS.map((g) => [g, ver.filter((x) => x.grupo === g).sort((a, b) => orden[estado(a)] - orden[estado(b)] || a.nombre.localeCompare(b.nombre))]).filter((x) => x[1].length);
    const inf = C.informes || [], manual = (C.labs || []).filter((x) => !x.informe);
    return er + (L.length ? `<section class="hero"><h1>${n.fuera ? `${n.fuera} ${n.fuera === 1 ? 'valor fuera' : 'valores fuera'} de rango` : 'Todo dentro de rango'}</h1>${anillo(n)}${botonPdf('Adjuntar otra analítica')}</section>
<div class="seg">${[['todos', 'Todos'], ['optimo', 'Óptimo'], ['estable', 'Estable'], ['fuera', 'Fuera']].map(([k, t]) => `<button data-l="${k}" aria-pressed="${k === verLab}">${t}</button>`).join('')}</div>` + (grupos.map(([g, x]) => card(hd('lab', g, String(x.length)), `<div>${x.map(marcadorHtml).join('')}</div>`)).join('') || card('<p class="sub cen">No hay valores en este grupo.</p>'))
      : vacio('Adjunta tu analítica', 'Se leen los resultados del PDF y se comparan con los rangos de tu laboratorio.', botonPdf('Adjuntar PDF')))
      + card(LEY, '<p class="sub">Toca un marcador para corregir su valor o su rango. El PDF se lee en tu móvil y no se guarda ni se envía. Solo se guardan los resultados, en tu cuenta.</p>')
      + `<details class="card"><summary>Añadir un valor a mano</summary><form id="flab">${c('nombre', 'Marcador', 'required maxlength="60" placeholder="Ej. Vitamina D"')}<div class="dos">${c('valor', 'Valor', 'required inputmode="decimal"')}${c('unidad', 'Unidad', 'maxlength="20" placeholder="ng/mL"')}</div><div class="dos">${c('min', 'Mínimo del rango', 'inputmode="decimal"')}${c('max', 'Máximo del rango', 'inputmode="decimal"')}</div>${c('fecha', 'Fecha', `type="date" required value="${hoy()}" max="${hoy()}"`)}<p class="err" role="alert"></p><button class="bt b">Guardar valor</button></form></details>`
      + (inf.length || manual.length ? card(hd('list', 'Guardado'), `<div>${[...inf].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((x) => `<div class="li"><span style="min-width:0;overflow-wrap:anywhere"><strong>${esc(x.nombre)}</strong><br><span class="sub">${fecha(x.fecha, { day: 'numeric', month: 'short', year: 'numeric' })} · ${x.n} valores</span></span><button class="tx-b" data-di="${esc(x.id)}" aria-label="Borrar ${esc(x.nombre)}">Borrar</button></div>`).join('')}${manual.map((x) => `<div class="li"><span><strong>${esc(x.nombre)}</strong><br><span class="sub">${fecha(x.fecha, { day: 'numeric', month: 'short', year: 'numeric' })} · a mano</span></span><button class="tx-b" data-dl="${esc(x.id)}" aria-label="Borrar ${esc(x.nombre)}">Borrar</button></div>`).join('')}</div>`) : '');
  },
  set() {
    const p = C.perfil, g = C.garmin || {}, w = reciente('weightKg'), fcG = g.maxHR, propia = !!g.clave;
    const campo = (i, t, x, dato, pista = '', opc = 0) => { const v = p[i] || ''; return `<div class="campo"><div class="l"><label for="s_${i}">${t}</label><span class="ch ${v ? '' : dato ? 'ok' : opc ? '' : 'no'}">${v ? 'Manual' : dato ? 'Garmin' : opc ? 'Opcional' : 'Falta'}</span></div><input id="s_${i}" name="${i}" value="${esc(v)}" ${x} ${dato ? `placeholder="${esc(dato)}"` : ''}><span class="sub">${pista}</span></div>`; };
    const dq = g.vence ? Math.ceil((Date.parse(g.vence) - Date.now()) / 864e5) : null, e = edadDe(p.nac);
    const L = [['Sueño', 'sleepSeconds'], ['HRV', 'hrvLastNight'], ['Pulso en reposo', 'restingHR'], ['Pasos', 'steps'], ['VO2 máx', 'vo2max'], ['Peso', 'weightKg'], ['Oxígeno en sangre', 'avgSpO2']];
    cabecera = U.email || '';
    return card(hd('run', 'Garmin', !clave() ? 'sin conectar' : g.ultima ? new Date(g.ultima).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'clave guardada'),
        clave() ? `<p>Clave guardada.${dq !== null ? ` <span style="color:${dq <= 14 ? 'var(--av)' : 'inherit'}">${dq > 0 ? `Caduca en ${dq} días.` : 'Ha caducado.'}</span>` : ''}</p>${g.ultima ? `<div>${L.map(([n, k]) => { const r = reciente(k); return `<div class="li"><span>${n}</span><span style="font:12px var(--mono);color:${r ? 'var(--ok)' : 'var(--av)'}">${r ? dia(r.d) : 'No llega'}</span></div>`; }).join('')}</div>` : ''}<button class="bt b" data-sync>Sincronizar</button>` : '',
        fallo ? `<p class="err">${esc(fallo)}</p>` : '',
        `<form id="fgar"><div class="campo"><label for="s_clave">${clave() ? 'Cambiar la clave de API personal' : 'Clave de API personal'}</label><input id="s_clave" name="clave" type="password" autocomplete="off" spellcheck="false" placeholder="Pega aquí tu clave"><span class="sub">Se crea en Garmin Connect, en la web. Es de solo lectura y se guarda en tu cuenta.</span></div><div class="campo"><label for="s_dur">Duración que elegiste</label><select id="s_dur" name="dur"><option value="30">30 días</option><option value="90">90 días</option><option value="180">180 días</option><option value="365" selected>1 año</option></select></div><button class="bt ${clave() ? '' : 'p'}">${clave() ? 'Guardar clave nueva' : 'Conectar Garmin'}</button>${propia ? '<button type="button" class="tx-b" data-quitar>Quitar esta clave</button>' : ''}</form>`, clave() ? '' : '<button class="tx-b" data-traer>Copiar la clave que usé en Life pro</button>')
      + `<form id="fper">${card(hd('list', 'Tus datos'),
        campo('nombre', 'Nombre', 'autocomplete="given-name" maxlength="60"'),
        campo('nac', 'Fecha de nacimiento', `type="date" max="${hoy()}"`, null, ok(e) ? (e >= 25 && e <= 80 ? `Tienes ${e} años.` : 'La edad física admite de 25 a 80 años.') : ''),
        `<div class="campo"><div class="l"><label for="s_sexo">Sexo</label><span class="ch ${p.sexo ? '' : 'no'}">${p.sexo ? 'Manual' : 'Falta'}</span></div><select id="s_sexo" name="sexo"><option value="">Elige</option><option value="M" ${p.sexo === 'M' ? 'selected' : ''}>Hombre</option><option value="F" ${p.sexo === 'F' ? 'selected' : ''}>Mujer</option></select><span class="sub">Ajusta la referencia de VO2 máx.</span></div>`,
        campo('estatura', 'Estatura (cm)', 'inputmode="numeric" data-r="120,230"'),
        campo('peso', 'Peso (kg)', 'inputmode="decimal" data-r="35,250"', w && f1(w.v), w ? 'Déjalo vacío para usar el de Garmin.' : 'Garmin no lo ha enviado: escríbelo aquí.'))}
${card(hd('heart', 'Opcionales', 'más precisión'), campo('fcMax', 'Pulso máximo (ppm)', 'inputmode="numeric" data-r="120,230"', fcG && f0(fcG), '', 1), campo('grasa', 'Grasa corporal (%)', 'inputmode="decimal" data-r="3,60"', null, 'Evita penalizar el peso si es músculo.', 1))}
<p class="err" role="alert"></p><button class="bt b">Guardar cambios</button></form><button class="tx-b" data-salir>Cerrar sesión</button>`;
  },
};

const EJ = { BENCH_PRESS: 'Press de banca', SQUAT: 'Sentadilla', DEADLIFT: 'Peso muerto', ROW: 'Remo', CURL: 'Curl', LUNGE: 'Zancadas', PULL_UP: 'Dominadas', PUSH_UP: 'Flexiones', SHOULDER_PRESS: 'Press de hombro', LATERAL_RAISE: 'Elevaciones laterales', TRICEPS_EXTENSION: 'Extensión de tríceps', LEG_PRESS: 'Prensa', LEG_CURL: 'Curl femoral', CALF_RAISE: 'Gemelos', PLANK: 'Plancha', HIP_RAISE: 'Elevación de cadera', CORE: 'Core', CRUNCH: 'Abdominales', FLYE: 'Aperturas' };
const ejercicio = (n) => EJ[n] || (n && n !== 'UNKNOWN' ? n.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Ejercicio sin nombre');
function verDetalle() {
  const a = acts.find((x) => x.id === detalle.id); if (!a) { detalle = null; return V.esf(); }
  const n = aNota(carga(a, maxHR())), min = a.minutes ?? a.durationMin ?? 0, km = a.distanceKm > 0, F = detalle.fit, st = [], vol = (a.sets || []).reduce((s, x) => s + (x.volumeKg || 0), 0), ns = (a.sets || []).reduce((s, x) => s + (x.sets || 0), 0);
  const add = (t, v, u, s) => v && st.push(tile(t, v, u, s));
  if (km) add('Tiempo', hm(min)); if (['run', 'walk'].includes(a.kind)) add('Ritmo medio', a.paceMinKm && ritmo(a.paceMinKm), '/km');
  add('Series', ns && f0(ns)); add('Volumen', vol && f0(vol), 'kg'); add('Pulso medio', a.avgHR && f0(a.avgHR), 'ppm', a.maxHR ? `Máx. ${f0(a.maxHR)}` : ''); add('Calorías', a.calories && f0(a.calories), 'kcal');
  add('Cadencia', a.cadence && f0(a.cadence), 'pasos/min'); add('Desnivel', a.elevationGain && f0(a.elevationGain), 'm'); add('Pasos', a.steps && f0(a.steps)); add('Efecto aeróbico', a.aerobicTE && f1(a.aerobicTE), 'de 5');
  let hr = '';
  if (F?.hr?.length > 2) { const v = F.hr.map((q) => q.v), lo = Math.min(...v) - 6, hi = Math.max(...v) + 4, t = F.hr.at(-1).t || 1, l = F.hr.map((q, i) => `${i ? 'L' : 'M'}${((q.t / t) * 322 + 2).toFixed(1)} ${(90 - ((q.v - lo) / (hi - lo)) * 84).toFixed(1)}`).join(''); hr = `<svg viewBox="0 0 326 94" width="100%" role="img" aria-label="Pulso durante la actividad"><defs><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb26b" stop-opacity=".34"/><stop offset="1" stop-color="#ffb26b" stop-opacity="0"/></linearGradient></defs><path d="${l}L324 93 L2 93z" fill="url(#gp)"/><path d="${l}" fill="none" stroke="#ffb26b" stroke-width="2.2" stroke-linejoin="round"/></svg><div style="display:flex;justify-content:space-between" class="sub"><span>0 min</span><span>${hm(t / 60)}</span></div>`; }
  const zm = Math.max(1, ...(a.zones || [0])), zs = a.zones ? a.zones.map((m, i) => `<div class="fila"><span>Zona ${i + 1}</span><span class="pista"><i style="width:${(m / zm) * 100}%;background:${['#62e3ea', '#ffe0b0', '#ffc083', '#ff9f6b', '#ff7a6b'][i]}"></i></span><b>${hm(m)}</b></div>`).reverse().join('') : '';
  const vu = (F?.laps || []).filter((l) => l.km > 0.05 && l.sec), pr = vu.map((l) => l.sec / 60 / l.km), pm = Math.min(...pr), px = Math.max(...pr);
  const P = F?.ruta && km ? ruta(F) : null, rit = (v) => (v > 0.4 ? `${ritmo(1000 / v / 60)} /km` : '–');
  const mp = P ? `<section class="card mapa"><div class="hd"><h2>Ruta</h2><span>color según el ritmo</span></div><div class="marco"><div id="mp"></div><button class="amp" data-mapa aria-label="Ver la ruta en pantalla completa">${ic('amp', 18)}</button>${OSM}</div><div class="ritl"><span id="rl"></span><i style="background:${LEYENDA}"></i><span id="rr"></span></div></section>`
    : a.kind === 'run' && (detalle.carga || F) ? card(hd('', 'Ruta', ''), `<p class="sub">${detalle.carga ? 'Cargando la ruta…' : F.ruta === '' ? 'Esta carrera no tiene GPS.' : 'No se pudo leer la ruta. Vuelve a abrir la actividad con conexión.'}</p>`) : '';
  detalle.rit = rit;
  return `<p class="gran" ${km ? '' : 'style="font-size:76px"'}>${km ? `${f1(a.distanceKm)}<small>km</small>` : hm(min)}</p>${st.length ? `<div class="dat">${st.join('')}</div>` : ''}`
    + mp + (hr || zs || detalle.carga ? card(hd('heart', 'Pulso', a.maxHR ? `máx. ${f0(a.maxHR)} ppm` : ''), hr || (detalle.carga ? '<p class="sub">Cargando la curva…</p>' : `<p class="sub">${esc(detalle.error || 'Garmin no tiene la curva de esta actividad.')}</p>`), zs && `<div style="display:grid;gap:8px">${zs}</div>`) : '')
    + (a.kind === 'run' && vu.length > 1 ? card(hd('trend', 'Vueltas', 'ritmo por km'), `<div style="display:grid;gap:8px">${vu.map((l, i) => `<div class="fila"><span>${i + 1} · ${f1(l.km)} km</span><span class="pista"><i style="background:var(--a2);width:${px > pm ? 45 + ((px - pr[i]) / (px - pm)) * 55 : 100}%"></i></span><b>${ritmo(pr[i])}</b></div>`).join('')}</div>`) : '')
    + (a.sets?.length ? card(hd('strength', 'Ejercicios', `${a.sets.length}`), `<div>${a.sets.map((s) => `<div class="li"><span><strong>${esc(EJ[s.name] || EJ[s.cat] || ejercicio(s.name))}</strong><br><span class="sub">${s.sets ? `${s.sets} ${s.sets === 1 ? 'serie' : 'series'}` : ''}${s.reps ? `, ${s.reps} repeticiones` : ''}</span></span><span class="n" style="font-size:22px">${s.maxKg ? `${f1(s.maxKg)} <small>kg</small>` : ''}</span></div>`).join('')}</div>`) : '');
}
const OSM = '<a class="osm" href="https://www.openstreetmap.org/copyright">© colaboradores de OpenStreetMap</a>';
const ruta = (F) => (F.P ??= expande(F.ruta));
let chico = null, grande = null;
function ponMapa() { // tras cada dibujo de la pantalla
  chico?.fin(); chico = null; const e = $('#mp'); if (!e) return;
  chico = mapa(e, ruta(detalle.fit)); $('#rl').textContent = detalle.rit(chico.R.lo); $('#rr').textContent = detalle.rit(chico.R.hi);
}
function abreMapa() {
  const e = document.createElement('div'); e.id = 'mapag'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Mapa de la ruta');
  e.innerHTML = `<div class="lien"></div><button class="red" data-c="x" aria-label="Cerrar el mapa">${ic('back', 20)}</button><div class="bz"><button class="red" data-c="1" aria-label="Acercar">${ic('plus', 20)}</button><button class="red" data-c="-1" aria-label="Alejar">${ic('menos', 20)}</button><button class="red" data-c="0" aria-label="Centrar la ruta">${ic('cen', 20)}</button></div><div class="ritl"><span>${detalle.rit(chico.R.lo)}</span><i style="background:${LEYENDA}"></i><span>${detalle.rit(chico.R.hi)}</span></div>${OSM}`;
  document.body.append(e); document.body.style.overflow = 'hidden'; grande = { e, m: mapa(e.firstChild, ruta(detalle.fit), true) }; $('[data-c=x]', e).focus();
  e.addEventListener('click', (ev) => { const c = ev.target.closest('[data-c]')?.dataset.c; if (c === 'x') cierraMapa(); else if (c === '0') grande.m.centra(); else if (c) grande.m.zoom(+c); });
}
function cierraMapa() { if (!grande) return false; grande.m.fin(); grande.e.remove(); grande = null; document.body.style.overflow = ''; $('[data-mapa]')?.focus(); return true; }
async function abrir(id) {
  const uid = U.uid, yo = (detalle = { id, carga: true }); pintar(); scrollTo(0, 0);
  try { let f = await D.leerDetalle(uid, id).catch(() => null); yo.fit = f; if ((!f || f.ruta === undefined) && clave()) { if (f && detalle === yo && vista === 'esf') pintar(); const r = await leerActividad(clave(), id); f = { hr: r.hr, laps: r.laps, ruta: r.ruta }; D.guardarDetalle(uid, id, f).catch(() => {}); } yo.fit = f; } catch (e) { yo.error = 'No se pudo leer la curva: ' + D.textoError(e); }
  yo.carga = false; if (detalle === yo && vista === 'esf') pintar();
}

const ZC = ['#62e3ea', '#ffe0b0', '#ffc083', '#ff9f6b', '#ff7a6b'];
const G = crearGym({ $, esc, ic, card, hd, tile, f0, hm, fecha, hoy, dia, aviso, nume, addDays, reciente, D, pintar: () => pintar(), guardar: (...x) => guardar(...x), C: () => C, uid: () => U?.uid, acts: () => acts, vista: () => vista, ir: () => { vista = 'esf'; detalle = null; }, cab: (t) => { cabecera = t; },
  recuperacion: () => recuperacion(dias, hoy())?.score ?? null, colorRec: (n) => mix(RAMP.rec[0], n), colorEsf: (n) => mix(RAMP.esf[0], n), nota: (a) => aNota(carga(a, maxHR())),
  zonas: (z) => { const m = Math.max(1, ...z); return z.map((v, i) => [v, i]).filter((q) => q[0] >= 0.5).reverse().map(([v, i]) => `<div class="fila"><span>Zona ${i + 1}</span><span class="pista"><i style="width:${(100 * v) / m}%;background:${ZC[i]}"></i></span><b>${f0(v)} min</b></div>`).join(''); } });
function pintar() {
  if (!U) return acceso(); if (!C) return;
  const n = C.perfil.nombre?.trim().split(' ')[0] || '', h = new Date().getHours(), a = detalle && acts.find((x) => x.id === detalle.id);
  cabecera = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  if (vista === 'esf') cabecera = 'Hoy';
  G.cab = null; const cuerpo = V[vista](), nota = a && aNota(carga(a, maxHR())), gc = !a && vista === 'esf' && G.p && G.cab;
  const tit = vista === 'hoy' ? `${h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'}${n ? `, ${esc(n)}` : ''}` : vista === 'set' ? 'Configuración' : TABS.find((t) => t[0] === vista)[1];
  app.innerHTML = (a ? `<header><button class="red" data-volver aria-label="Volver a actividades">${ic('back', 20)}</button><div class="tit"><strong>${NOMBRE[a.kind]}</strong><span>${dia(a.date).replace(/^./, (c) => c.toUpperCase())}, ${esc(a.time)}${a.name ? ` · ${esc(a.name)}` : ''}</span></div><div class="cen" style="line-height:1.1"><span class="n" style="font-size:33px;color:${mix(RAMP.esf[0], nota)}">${nota}</span><br><small class="sub">esfuerzo</small></div></header>`
    : gc ? `<header><button class="red" data-g="atras" aria-label="Volver">${ic('back', 20)}</button><div class="tit"><strong>${gc.t}</strong><span>${gc.s}</span></div>${gc.der}</header>`
    : `<header>${LOGO}<div class="tit"><strong>${tit}</strong><span>${esc(cabecera)}</span></div><button class="red" data-v="set" aria-label="Configuración" ${vista === 'set' ? 'aria-current="page"' : ''}>${n ? esc(n[0].toUpperCase()) : ic('set', 20)}</button></header>`)
    + `${fallo && vista !== 'set' ? card(`<p class="err">${esc(fallo)}</p>`) : ''}${cuerpo}${gc && G.p !== 'res' ? '' : `<div class="velo"></div><nav aria-label="Vistas">${TABS.map(([k, t, i]) => `<button data-v="${k}" aria-label="${t}" ${k === vista ? 'aria-current="page"' : ''}>${ic(i, 22)}</button>`).join('')}</nav>`}`; G.tras(); ponMapa();
}
function acceso() {
  app.innerHTML = `<div class="acceso">${CUERPO}<div>${LOGO}<h1>Health Pro</h1><p class="sub" style="font-size:16px">Tu salud, con los datos de tu Garmin.</p></div><div class="f"><form id="flog"><div class="campo"><label for="mail">Correo</label><input id="mail" name="mail" type="email" autocomplete="username" required></div><div class="campo"><label for="pw">Contraseña</label><input id="pw" name="pw" type="password" autocomplete="current-password" required></div><p class="err" role="alert"></p><button class="bt p">Entrar</button></form><button class="tx-b" data-olvide>Olvidé mi contraseña</button></div></div>`;
}

/* ---------- acciones ---------- */
app.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return; const s = b.dataset, err = $('.err', app);
  if (s.g) { await G.accion(s); return; }
  if (vista === 'esf' && (s.v || s.act) && G.p && !G.sale()) return;
  if (s.v) { if (s.v === 'esf' && vista === 'esf') G.sub = 'hoy'; vista = s.v; detalle = null; lote = null; edita = null; errLab = ''; if (s.act) abrir(s.act); else { pintar(); scrollTo(0, 0); } }
  else if (s.l) { verLab = s.l; pintar(); }
  else if (s.ed) { if (!edita) alturaLab = scrollY; edita = s.ed; pintar(); scrollTo(0, 0); }
  else if ('cierra' in s) cierraEdicion();
  else if ('borramk' in s) { const x = C.labs.find((q) => q.id === edita); if (confirm(`¿Borrar ${x.nombre} del ${fecha(x.fecha, { day: 'numeric', month: 'short', year: 'numeric' })}?`)) { const id = edita; edita = null; if (await guardar(sinValor(x), 'Valor borrado')) scrollTo(0, alturaLab); else { edita = id; pintar(); } } }
  else if ('cancela' in s) { lote = null; pintar(); scrollTo(0, 0); }
  else if ('guardalote' in s) guardarLote(b);
  else if (s.di) { const x = C.informes.find((q) => q.id === s.di); if (confirm(`¿Borrar «${x.nombre}» y sus ${x.n} valores?`)) guardar({ informes: C.informes.filter((q) => q.id !== s.di), labs: C.labs.filter((q) => q.informe !== s.di) }, 'Analítica borrada'); }
  else if (s.f) { filtro = s.f; cuantas = 5; pintar(); }
  else if ('mas' in s) { cuantas += 15; pintar(); }
  else if (s.act) abrir(s.act);
  else if ('mapa' in s) abreMapa();
  else if ('volver' in s) { detalle = null; pintar(); }
  else if ('sync' in s) { b.disabled = true; await sincronizar(); pintar(); }
  else if ('salir' in s) D.salir();
  else if ('olvide' in s) { const m = $('#mail'); if (!m.value || !m.checkValidity()) { err.textContent = 'Escribe antes tu correo.'; m.focus(); return; } D.recuperarClave(m.value.trim()).then(() => { err.textContent = 'Si la cuenta existe, te llegará un enlace al correo.'; }).catch((e) => { err.textContent = D.textoError(e); }); }
  else if ('traer' in s) {
    b.disabled = true;
    try { const k = await D.claveDeLifePro(U.uid); if (!k) { aviso('No hay ninguna clave guardada en Life pro.'); b.disabled = false; return; } if (await guardar({ garmin: { ...C.garmin, clave: k } }, 'Clave copiada')) { await sincronizar(); pintar(); } } catch (e) { aviso(D.textoError(e)); b.disabled = false; }
  }
  else if ('quitar' in s) { if (!confirm('¿Quitar la clave de Garmin de Health Pro?')) return; const g = { ...C.garmin }; delete g.clave; delete g.vence; guardar({ garmin: g }, 'Clave quitada'); }
  else if (s.dl) { if (confirm('¿Borrar este valor?')) guardar(sinValor(C.labs.find((x) => x.id === s.dl)), 'Valor borrado'); }
});
app.addEventListener('input', (ev) => { if (ev.target.dataset.gi && ev.target.tagName !== 'SELECT') G.campo(ev.target); });
app.addEventListener('change', (ev) => {
  const t = ev.target, k = t.dataset; if (k.gf !== undefined) return G.importa(t); if (k.gi) { if (t.tagName === 'SELECT' || t.type === 'time') G.campo(t); return; }
  if (t.id === 'fpdf' && t.files[0]) { errLab = ''; abrirPdf(t.files[0]); }
  if (!lote?.valores) return;
  if (t.id === 'lf') lote.fecha = t.value;
  else if (k.si !== undefined) { lote.valores[k.si].si = t.checked; repinta(); }
  else if (k.e !== undefined) { const x = lote.valores[k.e], v = escrito(t.value, x); if (Number.isNaN(v) || (k.k === 'valor' && v === null)) { t.value = ok(x[k.k]) ? String(x[k.k]).replace('.', ',') : ''; return aviso('Tiene que ser un número.'); } x[k.k] = v; x.duda = ''; x.abierto = true; repinta(); }
});
function repinta() { const y = scrollY; pintar(); scrollTo(0, y); }
async function guardarLote(b) {
  const f = $('#lf').value, sel = lote.valores.filter((x) => x.si), mal = sel.find((x) => x.min !== null && x.max !== null && x.min >= x.max);
  if (!f || f > hoy()) { $('#lerr').textContent = 'Elige la fecha de la analítica.'; return $('#lf').focus(); }
  if (mal) { $('#lerr').textContent = `${mal.nombre}: el mínimo tiene que ser menor que el máximo.`; return; }
  if ((C.informes || []).some((x) => x.fecha === f && x.n === sel.length && x.nombre === lote.nombre) && !confirm('Parece que ya guardaste esta analítica. ¿Guardarla otra vez?')) return;
  b.disabled = true;
  const id = crypto.randomUUID(), nuevos = sel.map((x) => ({ id: crypto.randomUUID(), informe: id, nombre: x.nombre, grupo: x.grupo, valor: x.valor, ...(x.texto ? { texto: x.texto, ref: x.ref } : {}), ...(x.signo ? { signo: x.signo } : {}), unidad: x.unidad, min: x.min, max: x.max, fecha: f }));
  const antes = lote; lote = null; verLab = 'todos';
  if (await guardar({ informes: [...(C.informes || []), { id, nombre: antes.nombre.slice(0, 80), fecha: f, n: sel.length }], labs: [...(C.labs || []), ...nuevos] }, 'Analítica guardada')) scrollTo(0, 0); else { lote = antes; pintar(); }
}
async function guardar(cambio, texto) {
  try { await D.guardarCuenta(U.uid, cambio); Object.assign(C, cambio); pintar(); aviso(texto); return true; } catch (e) { aviso(D.textoError(e)); return false; }
}
app.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target, v = Object.fromEntries(new FormData(f)), err = $('.err', f), b = $('button', f), mal = (t, i) => { if (err) err.textContent = t; else aviso(t); if (i) f.elements[i].focus(); };
  if (f.id === 'flog') { b.disabled = true; err.textContent = ''; try { await D.entrar(v.mail.trim(), v.pw); } catch (e) { err.textContent = D.textoError(e); b.disabled = false; } }
  if (f.id === 'fgar') { const k = v.clave.trim(); if (k.length < 8 || /[^\x21-\x7e]/.test(k)) return mal('Pega la clave completa, sin espacios.', 'clave'); if (await guardar({ garmin: { ...C.garmin, clave: k, vence: addDays(hoy(), +v.dur) } }, 'Clave guardada')) { await sincronizar(); pintar(); } }
  if (f.id === 'fper') {
    for (const i of f.querySelectorAll('[data-r]')) { const [a, z] = i.dataset.r.split(',').map(Number), n = nume(i.value); if (i.value.trim() && !(n >= a && n <= z)) return mal(`${$(`label[for=${i.id}]`).textContent}: escribe un valor entre ${a} y ${z}.`, i.name); if (i.value.trim()) v[i.name] = String(n).replace('.', ','); }
    v.nombre = v.nombre.trim(); guardar({ perfil: { ...C.perfil, ...v } }, 'Cambios guardados');
  }
  if (f.id === 'fmk') {
    const x = C.labs.find((q) => q.id === edita), nombre = v.nombre.trim(), c = { nombre, fecha: v.fecha }; if (!nombre) return mal('Escribe el nombre del marcador.', 'nombre');
    if (nombre !== x.nombre) c.grupo = marcador(nombre).grupo;
    if (x.texto) Object.assign(c, { texto: v.texto.trim(), ref: v.ref.trim() });
    else {
      const [n, a, z] = [v.valor, v.min, v.max].map((t) => escrito(t, x));
      for (const [q, i, t] of [[n, 'valor', 'El valor'], [a, 'min', 'El mínimo'], [z, 'max', 'El máximo']]) if (Number.isNaN(q) || (i === 'valor' && q === null)) return mal(`${t} tiene que ser un número.`, i);
      if (a !== null && z !== null && a >= z) return mal('El mínimo tiene que ser menor que el máximo.', 'min');
      Object.assign(c, { valor: n, unidad: v.unidad.trim(), min: a, max: z }); if (n !== x.valor) c.signo = '';
    }
    const id = edita; edita = null; b.disabled = true;
    if (await guardar({ labs: C.labs.map((q) => (q.id === id ? { ...q, ...c } : q)) }, 'Cambios guardados')) scrollTo(0, alturaLab); else { edita = id; b.disabled = false; }
    return;
  }
  if (f.id === 'fclv') return abrirPdf(lote.archivo, v.c);
  if (f.id === 'flab') { const n = nume(v.valor), a = nume(v.min), z = nume(v.max); if (n === null) return mal('El valor tiene que ser un número.', 'valor'); if (a === null && z === null) return mal('Escribe al menos un límite del rango.', 'min'); if (a !== null && z !== null && a >= z) return mal('El mínimo tiene que ser menor que el máximo.', 'min'); guardar({ labs: [...(C.labs || []), { id: crypto.randomUUID(), nombre: v.nombre.trim(), valor: n, unidad: v.unidad.trim(), min: a, max: z, fecha: v.fecha }] }, 'Valor guardado'); }
});

D.alCambiar(async (u) => {
  cierraMapa(); U = u; C = null; dias = {}; acts = []; fallo = ''; detalle = null; vista = 'hoy'; lote = null; edita = null;
  if (!u) return acceso();
  app.innerHTML = '<p class="carga" role="status">Cargando tus datos…</p>';
  try {
    const T = hoy(), meses = [...new Set(Array.from({ length: 14 }, (_, i) => addDays(T, -i * 7).slice(0, 7)))];
    const [c, m] = await Promise.all([D.leerCuenta(u.uid), D.leerMeses(u.uid, meses), G.carga(u.uid)]);
    if (U !== u) return;
    dias = m.dias; acts = actividades(m.actividades);
    C = { garmin: {}, labs: [], informes: [], ...c, perfil: { ...c?.perfil } };
    if (!c) await D.guardarCuenta(u.uid, { perfil: C.perfil });
    pintar();
    if (clave() && !(Date.now() - (C.garmin.ultima || 0) < 30 * 6e4)) { const p = sincronizar(true); pintar(); await p; }
  } catch (e) { if (U !== u) return; app.innerHTML = vacio('No se pudieron abrir tus datos', D.textoError(e), '<button class="bt" data-salir>Cerrar sesión</button>'); }
});

// Botón atrás de Android: devuelve true si la app ya lo ha gestionado.
window.__atras = () => { if (cierraMapa()) return true; if (edita) { cierraEdicion(); return true; } if (lote) { lote = null; pintar(); return true; } if (detalle) { detalle = null; pintar(); return true; } if (U && C && vista === 'esf' && G.atras()) return true; if (U && C && vista !== 'hoy') { vista = 'hoy'; pintar(); scrollTo(0, 0); return true; } return false; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && U && C && clave() && Date.now() - (C.garmin.ultima || 0) > 30 * 6e4) sincronizar(true); });

// Con el teclado abierto se esconde el menú flotante para no tapar los campos.
let alto = innerHeight, ancho = innerWidth;
addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; alto = innerHeight; } alto = Math.max(alto, innerHeight); document.body.classList.toggle('tec', innerHeight < alto * 0.75); });
