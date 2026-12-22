// Edad fisiológica de Health Pro, v0.1
// Cada factor se compara con un adulto de referencia y su riesgo relativo (HR)
// se convierte en años: años = 10 * ln(HR). (Spiegelhalter, 2016)
// Es una estimación de bienestar basada en asociaciones. No diagnostica.

const YEARS = 10; // el riesgo anual sube cerca de un 10 % por año de edad

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

// Interpola ln(HR) entre puntos publicados. Fuera de ellos no extrapola.
function lnHR(points, x) {
  if (x <= points[0][0]) return Math.log(points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x1, h1] = points[i];
    if (x <= x1) {
      const [x0, h0] = points[i - 1];
      const t = (x - x0) / (x1 - x0);
      return Math.log(h0) + t * (Math.log(h1) - Math.log(h0));
    }
  }
  return Math.log(points[points.length - 1][1]);
}

export const CURVES = {
  // Ding 2025: 7.000 pasos = 0,53 y 4.000 = 0,64 frente a 2.000. Desde 7.000, plano.
  steps: [[2000, 1], [4000, 0.64], [7000, 0.53]],
  // Lee 2022, minutos por semana (centro de cada tramo), ajustadas entre sí.
  moderate: [[0, 1], [47, 0.91], [112, 0.84], [187, 0.80], [262, 0.79], [337, 0.74], [525, 0.69]],
  vigorous: [[0, 1], [37, 0.87], [112, 0.81], [187, 0.79], [262, 0.77]],
  // Momma 2022: 0,85 con fuerza frente a nada; máximo entre 30 y 60 min.
  strength: [[0, 1], [30, 0.85]],
  // Windred 2024: mediana de regularidad (SRI) de cada quintil.
  regularity: [[65.1, 1], [75.6, 0.80], [81, 0.75], [85.2, 0.72], [89.8, 0.70]],
};

// Adulto de referencia: hábitos intermedios. Decisión de diseño, revisable.
export const REF = { steps: 5500, moderate: 100, vigorous: 20, strength: 10, bmi: 26.5, rhr: 60, regularity: 81 };

// Solapamiento entre factores que miden lo mismo. Juicio propio, pendiente de calibrar.
export const OVERLAP = { rhr: 0.5, movement: 0.5, shared: 0.625 };

// Mediana de VO2 máx en cinta (FRIEND 2015): recta entre los 25 y los 75 años.
export function vo2Median(age, sex) {
  const a = clamp(age, 25, 75);
  return sex === 'F' ? 37.6 - 0.386 * (a - 25) : 48.0 - 0.472 * (a - 25);
}

// Zonas de Garmin (% de pulso máximo) en dos factores separados:
//   base (zonas 1-3): moderado empieza en el 64 %, así que cuenta el 60 % de la zona 2 y toda la 3.
//     La zona 1 es ligera: no la cubren los estudios y ya está en los pasos, por eso vale 0.
//   intensidad (zonas 4-5): todo vigoroso.
// El tramo alto de la zona 3 (77-80 %) sería vigoroso; aquí cuenta como base para que se lea mejor.
export function zonesToMinutes({ z2 = 0, z3 = 0, z4 = 0, z5 = 0 }) {
  return { moderate: 0.6 * z2 + z3, vigorous: z4 + z5 };
}

function lnBMI(bmi, bodyFat, sex) {
  if (bmi <= 25) return lnHR([[17, 1.51], [19.25, 1.13], [20, 1]], bmi); // GBMC 2016
  // Más músculo que grasa: el IMC alto no penaliza.
  if (isNum(bodyFat) && bodyFat < (sex === 'F' ? 28 : 18)) return 0;
  return (Math.log(1.35) * (Math.min(bmi, 45) - 25)) / 5;
}

// relErr: incertidumbre de la asociación. meas: error del reloj, en años.
const ERR = {
  vo2max: { rel: 0.3, meas: 1.2 }, rhr: { rel: 0.25, meas: 0.1 },
  steps: { rel: 0.2, meas: 0.2 }, base: { rel: 0.25, meas: 0.15 }, intensity: { rel: 0.25, meas: 0.15 },
  strength: { rel: 0.45, meas: 0.2 }, bmi: { rel: 0.2, meas: 0.1 }, regularity: { rel: 0.4, meas: 0.4 },
};
// Ancho extra, en años, cuando falta el dato.
const MISSING = { vo2max: 2.5, rhr: 0.5, steps: 1.2, base: 0.7, intensity: 0.7, strength: 0.8, bmi: 1.5, regularity: 1.2 };

/**
 * @param {object} d
 *  age, sex ('M' | 'F'), vo2max, restingHR, stepsPerDay,
 *  zones {z1,z2,z3,z4,z5} min/semana de actividades registradas,
 *  strengthMin min/semana, weightKg, heightCm, bodyFatPct?, sleepRegularity (SRI 0-100)
 */
export function physiologicalAge(d) {
  if (!isNum(d.age) || d.age < 25 || d.age > 80) throw new RangeError('La edad debe estar entre 25 y 80 años');
  if (d.sex !== 'M' && d.sex !== 'F') throw new TypeError("sex debe ser 'M' o 'F'");

  const raw = {};
  if (isNum(d.vo2max)) {
    const mets = clamp((d.vo2max - vo2Median(d.age, d.sex)) / 3.5, -3, 3);
    raw.vo2max = YEARS * Math.log(0.86) * mets; // Lang 2024: 0,83 a 0,89 por MET
  }
  if (isNum(d.restingHR)) raw.rhr = (YEARS * Math.log(1.09) * (clamp(d.restingHR, 45, 100) - REF.rhr)) / 10; // Zhang 2016
  if (isNum(d.stepsPerDay)) raw.steps = YEARS * (lnHR(CURVES.steps, d.stepsPerDay) - lnHR(CURVES.steps, REF.steps));
  if (d.zones) {
    const m = zonesToMinutes(d.zones);
    raw.base = YEARS * (lnHR(CURVES.moderate, m.moderate) - lnHR(CURVES.moderate, REF.moderate));
    raw.intensity = YEARS * (lnHR(CURVES.vigorous, m.vigorous) - lnHR(CURVES.vigorous, REF.vigorous));
  }
  if (isNum(d.strengthMin)) raw.strength = YEARS * (lnHR(CURVES.strength, d.strengthMin) - lnHR(CURVES.strength, REF.strength));
  if (isNum(d.weightKg) && isNum(d.heightCm)) {
    const bmi = d.weightKg / (d.heightCm / 100) ** 2;
    raw.bmi = YEARS * (lnBMI(bmi, d.bodyFatPct, d.sex) - lnBMI(REF.bmi));
  }
  if (isNum(d.sleepRegularity)) raw.regularity = YEARS * (lnHR(CURVES.regularity, d.sleepRegularity) - lnHR(CURVES.regularity, REF.regularity));

  // Pasos y minutos registran en parte el mismo movimiento: cada uno cuenta al 62,5 %.
  // Además, parte de su beneficio ya está en el VO2 máx.
  const w = { vo2max: 1, rhr: OVERLAP.rhr, strength: 1, bmi: 1, regularity: 1 };
  const mov = isNum(raw.vo2max) ? OVERLAP.movement : 1;
  const both = isNum(raw.steps) && isNum(raw.base);
  w.steps = w.base = w.intensity = mov * (both ? OVERLAP.shared : 1);

  const factors = {};
  let total = 0, variance = 0;
  for (const k of Object.keys(ERR)) {
    if (!isNum(raw[k])) { variance += MISSING[k] ** 2; continue; }
    const years = raw[k] * w[k];
    factors[k] = years;
    total += years;
    variance += (years * ERR[k].rel) ** 2 + (ERR[k].meas * w[k]) ** 2;
  }
  total = clamp(total, -12, 15);
  const margin = 1.645 * Math.sqrt(variance); // banda aproximada del 90 %, sin validar
  const age = d.age + total;
  const sources = Object.keys(factors).length - ('intensity' in factors ? 1 : 0); // las dos filas de zonas son un solo dato
  const enough = isNum(raw.vo2max) && sources >= 5;
  return {
    age: enough ? age : null, delta: enough ? total : null,
    low: enough ? age - margin : null, high: enough ? age + margin : null,
    factors, missing: Object.keys(ERR).filter((k) => !(k in factors)),
  };
}

/**
 * Regularidad del sueño (SRI). nights: [{start, end}] en ms, ya en hora local.
 * Compara cada tramo de 5 min con el mismo tramo 24 h después.
 */
export function sleepRegularityIndex(nights) {
  const STEP = 5 * 60e3, DAY = 24 * 3600e3;
  const s = [...nights].sort((a, b) => a.start - b.start);
  if (s.length < 7) return null;
  // Un día sin registro no significa que no durmieras: solo se comparan días seguidos.
  const asleep = (t) => s.some((n) => t >= n.start && t < n.end);
  let same = 0, n = 0;
  for (let i = 1; i < s.length; i++) {
    const gap = s[i].start - s[i - 1].start;
    if (gap < 0.5 * DAY || gap > 1.5 * DAY) continue;
    const mid = (s[i - 1].start + s[i - 1].end) / 2;
    for (let t = mid - DAY / 2; t < mid + DAY / 2; t += STEP) {
      same += asleep(t) === asleep(t + DAY) ? 1 : 0;
      n++;
    }
  }
  return n ? clamp(200 * (same / n) - 100, 0, 100) : null;
}

/**
 * Resume el historial en las entradas del cálculo.
 * profile: { age, sex, heightCm }
 * days: [{ date: 'AAAA-MM-DD', steps?, restingHR?, vo2max?, weightKg?, bodyFatPct?, sleep?: {start, end} }]
 * activities: [{ date, type, minutes, zones?: {z1,z2,z3,z4,z5} }]   (type 'strength' = fuerza)
 * today: 'AAAA-MM-DD' (no se incluye: el día aún no ha terminado)
 * Un dato con cobertura insuficiente se omite, y el cálculo amplía su margen.
 */
export function inputsFromHistory({ profile, days, activities, today }) {
  const DAY = 864e5, T = Date.parse(today);
  const inWin = (x, n) => { const a = (T - Date.parse(x.date)) / DAY; return a >= 1 && a <= n; };
  const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const pick = (k, n) => days.filter((d) => inWin(d, n) && isNum(d[k])).map((d) => d[k]);
  const daily = (k, n, f) => { const v = pick(k, n); return v.length >= 0.6 * n ? f(v) : undefined; };
  const sparse = (k, n, min) => { const v = pick(k, n); return v.length >= min ? median(v) : undefined; }; // no se miden a diario

  const out = {
    ...profile,
    stepsPerDay: daily('steps', 90, mean),
    restingHR: daily('restingHR', 30, median),
    vo2max: sparse('vo2max', 30, 1),
    weightKg: sparse('weightKg', 30, 1),
    bodyFatPct: sparse('bodyFatPct', 30, 1),
  };
  // Sin actividades puede ser descanso o reloj guardado: solo vale 0 si el reloj se usó.
  if (pick('steps', 90).length >= 0.6 * 90) {
    const acts = activities.filter((a) => inWin(a, 90)), weeks = 90 / 7;
    const z = { z1: 0, z2: 0, z3: 0, z4: 0, z5: 0 };
    let strength = 0;
    for (const a of acts) {
      if (a.type === 'strength') strength += a.minutes; // no cuenta también como aeróbico
      else for (const k of Object.keys(z)) z[k] += a.zones?.[k] ?? 0;
    }
    out.strengthMin = strength / weeks;
    out.zones = Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v / weeks]));
  }
  const nights = days.filter((d) => inWin(d, 90) && d.sleep).map((d) => d.sleep);
  if (nights.length >= 0.6 * 90) out.sleepRegularity = sleepRegularityIndex(nights) ?? undefined;
  return out;
}
