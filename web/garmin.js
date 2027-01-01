// Habla con la API personal de Garmin (solo lectura) desde el propio móvil, sin servidor intermedio.
// Un navegador no puede hacerlo por CORS: la petición la hace la parte nativa (HealthProNative).
import { comprime, reparte } from './ruta.js';

const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const get = (o, ...k) => k.reduce((v, key) => (v && typeof v === 'object' ? v[key] : undefined), o);
const fail = (code, message) => Object.assign(new Error(message), { code });

/** Clasifica el tipo de actividad de Garmin */
export function activityKind(typeKey = '') {
  const t = String(typeKey).toLowerCase();
  if (t.includes('run')) return 'run';
  if (t.includes('strength') || t.includes('weight') || t === 'fitness_equipment' || t.includes('hiit') || t.includes('cardio')) return 'strength';
  if (t.includes('walk') || t.includes('hik')) return 'walk';
  if (t.includes('cycl') || t.includes('bik') || t.includes('ride')) return 'ride';
  if (t.includes('swim')) return 'swim';
  return 'other';
}

/** Marca de tiempo "local" de Garmin (ms) → "HH:MM" */
function localHHMM(ms) {
  if (typeof ms !== 'number') return null;
  return new Date(ms).toISOString().slice(11, 16);
}

export function normalize({ summaries = [], sleeps = [], activities = [], hrv = [], vo2 = [] }) {
  const days = {};
  const day = (d) => (days[d] = days[d] || {});
  for (const s of summaries) {
    if (!s?.calendarDate) continue;
    Object.assign(day(s.calendarDate), {
      steps: num(get(s, 'movement', 'steps', 'value')),
      stepGoal: num(get(s, 'movement', 'steps', 'goal')),
      restingHR: num(get(s, 'heartRate', 'restingValue')),
      intensityModerate: num(get(s, 'intensityMinutes', 'moderate')),
      intensityVigorous: num(get(s, 'intensityMinutes', 'vigorous')),
      bodyBatteryMax: num(get(s, 'bodyBattery', 'maxValue')),
      bodyBatteryMin: num(get(s, 'bodyBattery', 'minValue')),
      avgStress: num(get(s, 'stress', 'avgLevel')),
      activeCalories: num(get(s, 'calories', 'burnedActive')),
      totalCalories: num(get(s, 'calories', 'burnedTotal')),
      restingCalories: num(get(s, 'calories', 'burnedResting')),
      distanceKm: num(get(s, 'movement', 'steps', 'distanceInMeters')) !== null ? Math.round(get(s, 'movement', 'steps', 'distanceInMeters') / 10) / 100 : null,
      floors: num(get(s, 'movement', 'floorsAscended', 'value')),
      minHR: num(get(s, 'heartRate', 'minValue')),
      maxHR: num(get(s, 'heartRate', 'maxValue')),
      maxStress: num(get(s, 'stress', 'maxLevel')),
      bodyBatteryCharged: num(get(s, 'bodyBattery', 'chargedValue')),
      bodyBatteryDrained: num(get(s, 'bodyBattery', 'drainedValue')),
      intensityGoal: num(get(s, 'intensityMinutes', 'goal')),
      avgSpO2: num(get(s, 'pulseOx', 'avgValue')),
      avgRespiration: num(get(s, 'respiration', 'avgValue')),
    });
  }
  for (const n of sleeps) {
    if (!n?.calendarDate) continue;
    Object.assign(day(n.calendarDate), {
      sleepSeconds: num(n.sleepTimeSeconds),
      sleepScore: num(get(n, 'sleepScores', 'overall', 'value')),
      deepSleepSeconds: num(n.deepSleepSeconds),
      remSleepSeconds: num(n.remSleepSeconds),
      lightSleepSeconds: num(n.lightSleepSeconds),
      awakeSleepSeconds: num(n.awakeSleepSeconds),
      awakeCount: num(n.awakeCount),
      sleepStart: localHHMM(n.sleepStartTimestampLocal),
      sleepEnd: localHHMM(n.sleepEndTimestampLocal),
      sleepNeedMinutes: num(get(n, 'sleepNeed', 'actual')),
      avgSleepStress: num(n.avgSleepStress),
    });
  }
  for (const h of hrv) {
    if (!h?.calendarDate) continue;
    Object.assign(day(h.calendarDate), {
      hrvLastNight: num(h.lastNightAvg),
      hrvWeekly: num(h.weeklyAvg),
      hrvStatus: typeof h.status === 'string' ? h.status : null,
    });
  }
  for (const rec of vo2) {
    // 'generic' es el VO2 máx de correr y caminar. El de bici va aparte y no se mezcla.
    for (const v of [rec?.generic]) {
      if (!v || typeof v !== 'object' || typeof v.calendarDate !== 'string') continue;
      const val = num(v.vo2MaxPreciseValue) ?? num(v.vo2MaxValue);
      if (val !== null) day(v.calendarDate).vo2max = Math.round(val * 10) / 10;
    }
  }
  const acts = (Array.isArray(activities) ? activities : []).map((a) => {
    const typeKey = typeof a.activityType === 'object' ? a.activityType?.typeKey : a.activityType;
    const start = a.startTimeLocal || '';
    return {
      id: String(a.activityId ?? `${start}-${typeKey}`),
      date: start.slice(0, 10),
      time: start.slice(11, 16),
      type: typeKey || 'other',
      kind: activityKind(typeKey),
      name: a.activityName || '',
      distanceKm: num(a.distance) !== null ? Math.round(a.distance / 10) / 100 : null,
      durationMin: num(a.duration) !== null ? Math.round(a.duration / 60) : null,
      avgHR: num(a.averageHR),
      calories: num(a.calories),
      elevationGain: num(a.elevationGain),
      aerobicTE: num(a.aerobicTrainingEffect),
      paceMinKm: num(a.distance) && num(a.duration) && a.distance > 0 ? Math.round((a.duration / 60 / (a.distance / 1000)) * 100) / 100 : null,
    };
  }).filter((a) => a.date);
  return { days, activities: acts };
}

/** Zonas, peso, ejercicios, horas de sueño y VO2 máx de respaldo. */
export function extend(base, { activities = [], sleeps = [], weight = null, zones = null, fitness = null }) {
  const byId = new Map(activities.map((a) => [String(a.activityId), a]));
  for (const a of base.activities) {
    const r = byId.get(a.id);
    if (!r) continue;
    const z = [1, 2, 3, 4, 5].map((i) => num(r[`hrTimeInZone_${i}`]));
    const cad = num(r.averageRunningCadenceInStepsPerMinute);
    Object.assign(a, {
      minutes: num(r.duration) === null ? null : r.duration / 60,
      movingMin: num(r.movingDuration) === null ? null : r.movingDuration / 60,
      maxHR: num(r.maxHR), steps: num(r.steps), bmrCalories: num(r.bmrCalories), floors: num(r.floorsClimbed), load: num(r.activityTrainingLoad),
      cadence: cad === null ? null : Math.round(cad),
      zones: z.some((v) => v !== null) ? z.map((v) => Math.round((v || 0) / 6) / 10) : null, // minutos
      sets: (Array.isArray(r.summarizedExerciseSets) ? r.summarizedExerciseSets : []).map((s) => ({
        name: s.subCategory || s.category || '', cat: s.category || '', sets: num(s.sets), reps: num(s.reps),
        maxKg: num(s.maxWeight) ? s.maxWeight / 1000 : null, volumeKg: num(s.volume) ? s.volume / 1000 : null,
      })),
    });
  }
  const day = (d) => (base.days[d] ??= {});
  // Si el resumen de VO2 máx no llega, vale el que Garmin anota en cada carrera o caminata.
  // No se mezclan: el de la actividad viene redondeado.
  const hayDiario = Object.values(base.days).some((d) => num(d.vo2max));
  for (const a of hayDiario ? [] : base.activities) {
    const v = num(byId.get(a.id)?.vO2MaxValue);
    if (v && ['run', 'walk'].includes(a.kind) && !num(day(a.date).vo2max)) day(a.date).vo2max = v;
  }
  for (const n of sleeps) {
    if (!n?.calendarDate || !num(n.sleepStartTimestampLocal) || !num(n.sleepEndTimestampLocal)) continue;
    Object.assign(day(n.calendarDate), { sleepStartMs: n.sleepStartTimestampLocal, sleepEndMs: n.sleepEndTimestampLocal });
  }
  for (const w of weight?.dailyWeightSummaries || []) {
    const l = w.latestWeight || w.allWeightMetrics?.[0], v = num(l?.weight);
    if (!w.summaryDate || !v) continue;
    day(w.summaryDate).weightKg = Math.round((v > 500 ? v / 1000 : v) * 10) / 10; // la API puede dar gramos
    if (num(l.bodyFat)) day(w.summaryDate).bodyFatPct = l.bodyFat;
  }
  const zs = Array.isArray(zones) ? zones.find((x) => x.sport === 'DEFAULT') || zones[0] : null;
  const fa = Array.isArray(fitness) ? fitness[0] : fitness;
  return { ...base, garmin: { maxHR: num(zs?.maxHeartRateUsed), fitnessAge: num(fa?.fitnessAge), age: num(fa?.chronologicalAge) } };
}

/** Primer archivo .fit dentro del ZIP que entrega Garmin. */
export async function unzipFit(zip) {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength), u16 = (p) => v.getUint16(p, true), u32 = (p) => v.getUint32(p, true);
  let end = zip.length - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('ZIP no válido');
  let p = u32(end + 16);
  for (let i = 0; i < u16(end + 10); i++) {
    const method = u16(p + 10), size = u32(p + 20), nl = u16(p + 28), at = u32(p + 42);
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nl));
    if (/\.fit$/i.test(name)) {
      const s = at + 30 + u16(at + 26) + u16(at + 28), body = zip.subarray(s, s + size);
      if (method === 0) return body;
      return new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    }
    p += 46 + nl + u16(p + 30) + u16(p + 32);
  }
  throw new Error('Sin archivo FIT');
}

/** Lector FIT mínimo: solo registros (pulso y GPS) y vueltas. */
export function readFit(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const defs = {}, records = [], laps = [];
  let p = b[0], ts = 0;
  const end = Math.min(b.length, p + dv.getUint32(4, true));
  const val = (at, size, big) => {
    const v = size === 1 ? b[at] : size === 2 ? dv.getUint16(at, !big) : size === 4 ? dv.getUint32(at, !big) : null;
    return v === null || v === 2 ** (8 * size) - 1 ? null : v; // todo a unos = sin dato
  };
  while (p < end) {
    const h = b[p++];
    if (h & 0x40 && !(h & 0x80)) { // definición
      const big = b[p + 1] === 1, mesg = dv.getUint16(p + 2, !big), n = b[p + 4];
      p += 5;
      const f = [];
      for (let i = 0; i < n; i++, p += 3) f.push([b[p], b[p + 1]]);
      let extra = 0;
      if (h & 0x20) { const k = b[p++]; for (let i = 0; i < k; i++, p += 3) extra += b[p + 1]; }
      defs[h & 15] = { big, mesg, f, extra };
      continue;
    }
    const packed = h & 0x80, d = defs[packed ? (h >> 5) & 3 : h & 15];
    if (!d) throw new Error('FIT no válido');
    const m = {};
    for (const [id, size] of d.f) { if (d.mesg === 20 || d.mesg === 19) m[id] = val(p, size, d.big); p += size; }
    p += d.extra;
    if (packed) { const o = h & 31; ts += (o - (ts & 31) + 32) & 31; m[253] = ts; } else if (m[253]) ts = m[253];
    if (d.mesg === 20) records.push(m); else if (d.mesg === 19) laps.push(m);
  }
  const t0 = records[0]?.[253] ?? 0;
  const pts = records.filter((r) => r[3]).map((r) => [r[253] - t0, r[3]]);
  const N = 120, step = Math.max(1, pts.length / N), hr = [];
  for (let i = 0; i < pts.length; i += step) {
    const s = pts.slice(Math.floor(i), Math.max(Math.floor(i) + 1, Math.floor(i + step)));
    hr.push({ t: s[0][0], v: Math.round(s.reduce((a, x) => a + x[1], 0) / s.length) });
  }
  // GPS en semicírculos con signo; 0x7FFFFFFF es «sin señal». Sin distancia en el archivo no hay ritmo que pintar.
  const gr = (x) => ((x | 0) * 180) / 2 ** 31, G = [];
  for (const r of records) { if (typeof r[0] !== 'number' || typeof r[1] !== 'number' || r[0] === 0x7fffffff || r[1] === 0x7fffffff || typeof r[5] !== 'number') continue; const la = gr(r[0]), lo = gr(r[1]); if (Math.abs(la) <= 85 && (la || lo)) G.push([la, lo, r[253] - t0, r[5] / 100]); }
  const ruta = G.length > 9 && G.at(-1)[3] - G[0][3] > 50 ? comprime(reparte(G)) : '';
  return { hr, ruta, laps: laps.map((l) => ({ km: l[9] ? l[9] / 1e5 : null, sec: l[8] ? l[8] / 1000 : null, avgHR: l[15] ?? null })) };
}

/* ---------- conexión ---------- */
const esperas = new Map();
let serie = 0, sesion = null; // sesion: { clave, token, hasta }
if (typeof window !== 'undefined') {
  window.__hp = (id, status, b64) => {
    const r = esperas.get(id);
    if (!r) return;
    esperas.delete(id);
    r({ status, body: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) });
  };
}
function pedir(metodo, ruta, auth) {
  if (!window.HealthProNative) return Promise.reject(fail('nativo', 'Garmin solo se puede leer desde la app de Android.'));
  return new Promise((ok, mal) => {
    const id = String(++serie);
    const t = setTimeout(() => { esperas.delete(id); mal(fail('red', 'Garmin tarda demasiado en responder.')); }, 60e3);
    esperas.set(id, (r) => { clearTimeout(t); if (r.status) ok(r); else mal(fail('red', 'Sin conexión con Garmin.')); });
    window.HealthProNative.pedir(id, metodo, ruta, auth);
  });
}
const texto = (b) => new TextDecoder().decode(b);
async function token(clave) {
  if (sesion?.clave === clave && sesion.hasta > Date.now()) return sesion.token;
  const r = await pedir('POST', TOKEN_PATH, `ApiKey ${clave}`);
  if (r.status === 401 || r.status === 403) throw fail('garmin-key', 'Garmin no acepta la clave. Puede haber caducado: crea otra.');
  if (r.status !== 200 && r.status !== 201) throw fail('garmin', `Garmin respondió ${r.status}.`);
  sesion = { clave, token: texto(r.body).trim(), hasta: Date.now() + 6 * 3600e3 }; // Garmin los da por 24 h
  return sesion.token;
}
async function leer(clave, ruta, query, crudo) {
  const p = ruta + (query ? `?${new URLSearchParams(query)}` : '');
  let r = await pedir('GET', p, `Bearer ${await token(clave)}`);
  if (r.status === 401) { sesion = null; r = await pedir('GET', p, `Bearer ${await token(clave)}`); }
  if (r.status === 204) return null;
  if (r.status !== 200) throw fail('garmin', `respuesta ${r.status}`);
  if (crudo) return r.body;
  const t = texto(r.body);
  return t ? JSON.parse(t) : null;
}

/** Hasta 28 días por llamada. */
export async function leerDias(clave, from, to) {
  await token(clave);
  const errors = [], q = { startDate: from, endDate: to }, arr = (x) => (Array.isArray(x) ? x : []);
  const ask = (n, p, f = (x) => x) => p.then(f).catch((e) => { errors.push([n, e.message]); return null; });
  const [summaries, sleeps, activities, hrv, vo2, weight, zones, fitness] = await Promise.all([
    ask('resumen', leer(clave, '/usersummary-service/v2/dailysummaries', q), (r) => r?.data),
    ask('sueño', leer(clave, '/sleep-service/sleep/dailySleepSummariesByDate', q)),
    ask('actividades', leer(clave, '/activitylist-service/activities/search/activities', { ...q, start: 0, limit: 99 })),
    ask('HRV', leer(clave, `/hrv-service/hrv/daily/${from}/${to}`), (r) => r?.hrvSummaries),
    ask('VO2 máx', leer(clave, `/metrics-service/metrics/maxmet/daily/${from}/${to}`)),
    ask('peso', leer(clave, `/weight-service/weight/range/${from}/${to}`, { includeAll: false })),
    ask('zonas', leer(clave, '/biometric-service/heartRateZones/v2')),
    ask('Fitness Age', leer(clave, `/fitnessage-service/fitnessage/v2/${to}`)),
  ]);
  const raw = { summaries: arr(summaries), sleeps: arr(sleeps), activities: arr(activities), hrv: arr(hrv), vo2: arr(vo2) };
  const out = extend(normalize(raw), { ...raw, weight, zones, fitness });
  const hayVo2 = Object.values(out.days).some((d) => num(d.vo2max));
  return { ...out, errors: errors.filter(([n]) => !(n === 'VO2 máx' && hayVo2)).map(([n, m]) => `${n} (${m})`) };
}
/** Curva de pulso y vueltas, del archivo original de la actividad. */
export async function leerActividad(clave, id) {
  if (!/^\d{1,20}$/.test(id)) throw fail('dato', 'Actividad no válida.');
  return readFit(await unzipFit(await leer(clave, `/download-service/files/activity/${id}`, null, true)));
}
