// Notas propias de Health Pro, de 0 a 100. Son una estimación de bienestar, sin validar clínicamente.
import { sleepRegularityIndex } from './edad-fisiologica.js';
const ok = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
export const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

/** Media y desviación de los 30 días anteriores. Pide al menos 7 registros. */
export function baseline(days, key, date, n = 30) {
  const v = [];
  for (let i = 1; i <= n; i++) { const x = days[addDays(date, -i)]?.[key]; if (ok(x)) v.push(x); }
  if (v.length < 7) return null;
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return { mean, sd: Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length), n: v.length };
}

const blend = (parts) => {
  const p = parts.filter((x) => ok(x.score)), w = p.reduce((a, x) => a + x.weight, 0);
  return w ? Math.round(p.reduce((a, x) => a + x.score * x.weight, 0) / w) : null;
};

/** Sueño: horas dormidas frente a las que pedías (60 %), eficiencia (20 %) y regularidad (20 %). */
export function sueno(days, date) {
  const d = days[date];
  if (!d || !ok(d.sleepSeconds) || d.sleepSeconds <= 0) return null;
  const min = d.sleepSeconds / 60, need = d.sleepNeedMinutes || 480;
  const eff = ok(d.awakeSleepSeconds) ? (100 * d.sleepSeconds) / (d.sleepSeconds + d.awakeSleepSeconds) : null;
  const nights = [];
  for (let i = 0; i < 28; i++) { const x = days[addDays(date, -i)]; if (x?.sleepStartMs && x?.sleepEndMs) nights.push({ start: x.sleepStartMs, end: x.sleepEndMs }); }
  const reg = sleepRegularityIndex(nights);
  const parts = [
    { name: 'Horas', weight: 60, score: clamp((100 * min) / need), text: `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}` },
    { name: 'Eficiencia', weight: 20, score: eff === null ? null : clamp(((eff - 70) / 25) * 100), text: eff === null ? '' : `${Math.round(eff)} %` },
    { name: 'Regularidad', weight: 20, score: reg, text: reg === null ? '' : `${Math.round(reg)} %` },
  ];
  return { score: blend(parts), parts: parts.filter((p) => ok(p.score)), min, need };
}

/** Recuperación: cada señal frente a tu propia media de 30 días. 60 es tu día normal. */
export function recuperacion(days, date) {
  const d = days[date];
  if (!d) return null;
  const rel = (key, dir, floor, cap) => {
    const b = baseline(days, key, date);
    if (!b || !ok(d[key])) return null;
    const z = (dir * (d[key] - b.mean)) / Math.max(b.sd, floor);
    return clamp(60 + 25 * Math.min(z, cap));
  };
  const s = sueno(days, date);
  const parts = [
    { name: 'HRV', weight: 40, score: rel('hrvLastNight', 1, 3, 1.6) },
    { name: 'Sueño', weight: 30, score: s?.score ?? null },
    { name: 'Pulso', weight: 20, score: rel('restingHR', -1, 1.5, 1.6) },
    { name: 'Respiración', weight: 10, score: rel('avgRespiration', -1, 0.5, 1) },
  ].filter((p) => ok(p.score));
  if (!parts.some((p) => p.name === 'HRV' || p.name === 'Pulso')) return null; // sin esto no hay recuperación
  const w = parts.reduce((a, p) => a + p.weight, 0);
  return { score: blend(parts), parts: parts.map((p) => ({ ...p, text: `${Math.round((100 * p.weight) / w)} %` })) };
}

/** Carga: minutos por el número de zona (Edwards). Sin zonas, se estima con el pulso medio. */
export function carga(a, maxHR = 190) {
  if (a.zones && a.zones.some((z) => z > 0)) return a.zones.reduce((s, m, i) => s + m * (i + 1), 0);
  const min = a.minutes ?? a.durationMin ?? 0;
  if (!ok(a.avgHR)) return min * 1.2;
  return min * clamp((a.avgHR / maxHR - 0.4) * 10, 0.5, 5);
}
export const aNota = (load) => Math.round(100 * (1 - Math.exp(-load / 235)));

/**
 * Actividad del día fuera de los entrenamientos, en las mismas unidades que carga().
 * Solo cuenta lo que no pertenece a una actividad registrada, para no sumarlo dos veces.
 * El tope (35) equivale a 14 puntos: mucho menos que una sesión normal de gym o running.
 */
export const TOPE_DIA = 35;
export function cargaDiaria(d, acts) {
  if (!d) return [];
  const suma = (f) => acts.reduce((s, a) => s + (f(a) || 0), 0), pos = (x) => Math.max(0, x || 0);
  // Las calorías de una actividad incluyen las de reposo de ese rato (unas 1,2 por minuto si Garmin no lo detalla).
  const kcalEj = suma((a) => pos(a.calories - (a.bmrCalories ?? 1.2 * (a.minutes ?? a.durationMin ?? 0))));
  const reposo = d.restingCalories ?? pos((d.totalCalories ?? 0) - (d.activeCalories ?? 0));
  const p = [
    { name: 'Pasos', load: (pos(d.steps - suma((a) => a.steps)) / 1000) * 1.5 },
    { name: 'Calorías activas', load: (pos(d.activeCalories - kcalEj) / 100) * 1.5 },
    { name: 'Calorías en reposo', load: (reposo / 1000) * 1.5 },
    { name: 'Pisos', load: pos(d.floors - suma((a) => a.floors)) * 0.25 },
  ].filter((x) => x.load > 0), tot = p.reduce((s, x) => s + x.load, 0), k = tot > TOPE_DIA ? TOPE_DIA / tot : 1;
  return p.map((x) => ({ ...x, load: x.load * k }));
}

/** Esfuerzo del día: entrenamientos más una parte pequeña por la actividad diaria. */
export function esfuerzo(days, activities, date, maxHR) {
  const acts = activities.filter((a) => a.date === date), d = days[date];
  if (!d && !acts.length) return null;
  const ej = acts.reduce((s, a) => s + carga(a, maxHR), 0), parts = [...(ej ? [{ name: 'Entrenamientos', load: ej, ej: true }] : []), ...cargaDiaria(d, acts)];
  const tot = parts.reduce((s, x) => s + x.load, 0), score = aNota(tot);
  const base = aNota(ej), resto = tot - ej; // el entrenamiento conserva su nota; el día se reparte lo que añade
  return { score, n: acts.length, parts: parts.map((x) => ({ ...x, pts: x.ej ? base : ((score - base) * x.load) / resto })) };
}
export const rango = (rec) => (!ok(rec) ? [35, 55] : rec < 34 ? [10, 30] : rec < 67 ? [35, 55] : [55, 70]);
