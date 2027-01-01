// Reglas de la rutina de gym, sin pantalla: se prueban en test/rutina.test.mjs.
// Serie hecha: [kg, repeticiones, repeticiones que quedaban | null]
export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const numSeries = (r) => r.ej.reduce((a, x) => a + x.s, 0);
/** Minutos aproximados: trabajo y descanso de cada serie más un minuto por ejercicio, de 5 en 5. */
export const duracion = (r) => Math.max(5, Math.round((r.ej.reduce((a, x) => a + x.s * ((x.t === 't' ? x.b : 40) + x.d) + 60, 0)) / 300) * 5);
/** Máximo estimado a una repetición (Epley). Con más de 12 repeticiones deja de ser fiable, así que no suma más. */
export const unaRep = (kg, r) => (r <= 1 ? kg : kg * (1 + Math.min(r, 12) / 30));
/** Mejor marca de un ejercicio en una sesión. pc = peso corporal de ese día. */
export function marca(x, pc) {
  const H = x.h.filter((s) => s[1] > 0); if (!H.length) return null;
  const modo = x.t === 't' ? 's' : x.t === 'c' && !pc ? 'rep' : 'kg', f = (s) => (modo === 'kg' ? unaRep((s[0] || 0) + (x.t === 'c' ? pc : 0), s[1]) : s[1]);
  return H.map((s) => ({ v: f(s), s, modo })).reduce((a, b) => (b.v > a.v ? b : a));
}
export const volumen = (ses) => ses.ej.reduce((a, x) => a + (x.t === 't' ? 0 : x.h.reduce((q, s) => q + (s[0] || 0) * s[1], 0)), 0);
export const hechas = (ses) => ses.ej.reduce((a, x) => a + x.h.length, 0);
/** Qué hacer la próxima vez. Sube solo si se completó todo en el tope del rango y quedaban 2 o más. */
export function progresion(x) {
  if (!x.h.length) return null;
  const u = x.t === 't' ? 's' : 'kg', kg = Math.max(...x.h.map((s) => s[0] || 0)), base = { kg, b: x.b, unidad: u };
  if (x.h.length < x.s) return { ...base, sube: false, por: `${x.h.length} de ${x.s} series` };
  if (x.h.some((s) => s[1] < x.b || (s[0] || 0) < kg)) return { ...base, sube: false, por: 'Aún no llegas al tope en todas' };
  const q = x.h.map((s) => s[2]).filter((v) => v !== null && v !== undefined);
  if (!q.length) return { ...base, sube: false, por: 'Faltó marcar cuántas te quedaban' };
  if (Math.min(...q) < 2) return { ...base, sube: false, por: `En alguna serie te quedaba${Math.min(...q) === 1 ? '' : 'n'} ${Math.min(...q)}` };
  if (u === 's') return { ...base, sube: true, b: x.b + 5, por: 'Todo completo' };
  return { ...base, sube: true, kg: kg + (x.t === 'k' && kg < 20 ? 1 : 2.5), por: 'Todo completo' };
}
/** Series por músculo principal: previstas en la semana y hechas. */
export function porMusculo(rutinas, sesiones) {
  const o = {}, m = (k) => (o[k] ??= { plan: 0, hecho: 0 });
  for (const r of rutinas) for (const x of r.ej) m(x.m).plan += x.s * r.dias.length;
  for (const s of sesiones) for (const x of s.ej) m(x.m).hecho += x.h.length;
  return Object.entries(o).filter(([, v]) => v.plan || v.hecho).sort((a, b) => Math.max(b[1].plan, b[1].hecho) - Math.max(a[1].plan, a[1].hecho));
}
/** Une la sesión con la actividad de fuerza del reloj del mismo día que más se le acerca. */
export function delReloj(ses, acts) {
  const t = (a) => new Date(`${a.date}T${a.time || '12:00'}`).getTime(), L = acts.filter((a) => a.kind === 'strength' && a.date === ses.f).map((a) => ({ a, d: Math.abs(t(a) - ses.ini) })).sort((a, b) => a.d - b.d)[0];
  return L && L.d <= 90 * 6e4 ? L.a : null;
}
/** Devuelve el primer error de una rutina, o null. */
export function revisa(r) {
  if (!r.nombre.trim()) return 'Ponle un nombre a la rutina.';
  if (!r.ej.length) return 'Añade al menos un ejercicio.';
  const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  for (const x of r.ej) {
    if (!ent(x.s, 1, 12)) return `${x.n}: las series van de 1 a 12.`;
    if (!ent(x.a, 1, 600) || !ent(x.b, 1, 600)) return `${x.n}: revisa ${x.t === 't' ? 'los segundos' : 'las repeticiones'}.`;
    if (x.a > x.b) return `${x.n}: el mínimo no puede ser mayor que el máximo.`;
    if (x.kg !== null && !(x.kg >= 0 && x.kg <= 600)) return `${x.n}: revisa el peso.`;
    if (!ent(x.d, 0, 900)) return `${x.n}: el descanso va de 0 a 900 segundos.`;
  }
  return null;
}

/* ---------- compartir e importar ---------- */
const FORMATO = 'health-pro-rutina';
/** Archivo para compartir: nombre, días, hora y ejercicios con series, repeticiones, peso y descanso. Sin datos de la cuenta. */
export const aArchivo = (L) => JSON.stringify({ formato: FORMATO, version: 1, rutinas: L.map((r) => ({ nombre: r.nombre, dias: r.dias, hora: r.hora, ejercicios: r.ej.map((x) => ({ nombre: x.n, musculo: x.m, secundarios: x.x || [], tipo: x.t, series: x.s, repMin: x.a, repMax: x.b, peso: x.kg, descanso: x.d })) })) }, null, 1);
export const nombreArchivo = (L) => (L.length === 1 ? `rutina-${norm(L[0].nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gym'}` : 'rutinas-health-pro') + '.json';
/** Lee un archivo compartido. Lo de fuera se comprueba campo a campo: lo que no encaja, no entra. */
export function deArchivo(texto, musculos, id) {
  let j; try { j = JSON.parse(String(texto).replace(/^\uFEFF/, '')); } catch { throw new Error('Ese archivo no es una rutina de Health Pro.'); }
  if (j?.formato !== FORMATO || !Array.isArray(j.rutinas) || !j.rutinas.length) throw new Error('Ese archivo no es una rutina de Health Pro.');
  if (!(j.version <= 1)) throw new Error('El archivo es de una versión más nueva. Actualiza Health Pro.');
  if (j.rutinas.length > 30) throw new Error('El archivo tiene demasiadas rutinas.');
  const t = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
  return j.rutinas.map((r) => {
    const E = Array.isArray(r?.ejercicios) ? r.ejercicios : []; if (E.length > 40) throw new Error('Una rutina tiene demasiados ejercicios.');
    const o = { id: id(), nombre: t(r?.nombre, 40), dias: [...new Set((Array.isArray(r?.dias) ? r.dias : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(), hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(r?.hora) ? r.hora : '',
      ej: E.map((x) => { const tipo = ['k', 'c', 't'].includes(x?.tipo) ? x.tipo : 'k'; return { n: t(x?.nombre, 50), m: Object.hasOwn(musculos, x?.musculo) ? x.musculo : '', x: (Array.isArray(x?.secundarios) ? x.secundarios : []).filter((m) => Object.hasOwn(musculos, m)).slice(0, 6), t: tipo, s: x?.series, a: x?.repMin, b: x?.repMax, kg: x?.peso ?? (tipo === 'k' ? null : 0), d: x?.descanso ?? 90 }; }) };
    const mal = o.ej.some((x) => !x.n || !x.m || (x.kg !== null && typeof x.kg !== 'number')) ? 'hay un ejercicio incompleto.' : revisa(o);
    if (mal) throw new Error(`El archivo está dañado: ${mal}`);
    return o;
  });
}
/** Nombre libre: «Push», «Push (2)»… */
export const nombreLibre = (n, usados) => { const U = new Set(usados.map(norm)); if (!U.has(norm(n))) return n; let i = 2; while (U.has(norm(`${n} (${i})`))) i++; return `${n} (${i})`; };
/** Sin días fijos, toca la que va después de la última hecha. */
export function siguiente(rutinas, sesiones) { const L = rutinas.filter((r) => !r.dias.length); if (!L.length) return null; const u = sesiones.find((s) => L.some((r) => r.id === s.rutina)); return L[u ? (L.findIndex((r) => r.id === u.rutina) + 1) % L.length : 0]; }
