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
