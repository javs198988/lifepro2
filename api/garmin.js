// Vercel serverless function for Life pro 2.0: reads the signed-in user's Garmin data
// with Garmin's official personal API (personal.connectapi.garmin.com).
// GET /api/garmin?from=YYYY-MM-DD&to=YYYY-MM-DD   (max 28 days)
// Headers:
//   Authorization: Bearer <Firebase ID token>   -> only signed-in Life pro users can call it
//   x-garmin-key: <the user's Garmin personal API key> (falls back to env GARMIN_API_KEY)
import { createHash } from 'node:crypto';

const BASE = process.env.GARMIN_BASE_URL || 'https://personal.connectapi.garmin.com';
const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';
const MAX_DAYS = 28;
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC3eBr_nShUnt7z8xqihvkAgpCwB0mQ4HU';
const tokens = new Map(); // sha256(key) -> { token, exp }, reused while the function stays warm

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const get = (o, ...k) => k.reduce((v, key) => (v && typeof v === 'object' ? v[key] : undefined), o);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function jwtExp(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : Date.now() + 23 * 3600e3;
  } catch {
    return Date.now() + 23 * 3600e3;
  }
}

async function verifyUser(idToken) {
  if (!idToken) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
  });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  return j && Array.isArray(j.users) && j.users[0] ? j.users[0] : null;
}

async function getToken(apiKey) {
  const id = createHash('sha256').update(apiKey).digest('hex');
  const c = tokens.get(id);
  if (c && c.exp - Date.now() > 10 * 60e3) return c.token;
  const res = await fetch(`${BASE}${TOKEN_PATH}`, { method: 'POST', headers: { Accept: '*/*', Authorization: `ApiKey ${apiKey}` } });
  if (!res.ok) {
    const err = new Error(res.status === 401 || res.status === 403
      ? 'Garmin rejected the key: check it or create a new one (it may have expired).'
      : `Garmin answered ${res.status} when asked for a token.`);
    err.status = 502;
    throw err;
  }
  const token = (await res.text()).trim();
  tokens.set(id, { token, exp: jwtExp(token) });
  return token;
}

function client(apiKey) {
  return async (path, query = {}) => {
    const url = new URL(`${BASE}${path}`);
    Object.entries(query).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, String(v)));
    const doFetch = async () => fetch(url, { headers: { Accept: 'application/json', Authorization: `Bearer ${await getToken(apiKey)}` } });
    let res = await doFetch();
    if (res.status === 401) { tokens.delete(createHash('sha256').update(apiKey).digest('hex')); res = await doFetch(); }
    if (!res.ok) throw new Error(`${path} -> ${res.status}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  };
}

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
    for (const v of Object.values(rec || {})) {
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

/** Checks which training endpoints the personal API exposes: custom workouts and strength sets. */
async function probe(garmin, apiKey, res) {
  const out = { ok: true, probe: true, checkedAt: new Date().toISOString() };
  const tryGet = async (path, q) => { try { return { ok: true, data: await garmin(path, q) }; } catch (e) { return { ok: false, error: String(e.message || e) }; } };
  try { await getToken(apiKey); } catch (e) { return res.status(e.status || 500).json({ ok: false, error: e.message }); }
  const w = await tryGet('/workout-service/workouts', { start: 0, limit: 50 });
  const list = w.ok && Array.isArray(w.data) ? w.data : [];
  out.workouts = { ok: w.ok, error: w.error || null, count: list.length,
    items: list.slice(0, 15).map((x) => ({ id: x.workoutId, name: x.workoutName, sport: x.sportType?.sportTypeKey || null, updated: x.updatedDate || x.createdDate || null })) };
  if (list[0]?.workoutId) {
    const d = await tryGet(`/workout-service/workout/${list[0].workoutId}`);
    const steps = [];
    const walk = (arr) => (arr || []).forEach((st) => { if (st.workoutSteps) walk(st.workoutSteps); else steps.push({ cat: st.category || null, ex: st.exerciseName || null, type: st.stepType?.stepTypeKey || null, end: st.endCondition?.conditionTypeKey || null, val: st.endConditionValue ?? null, weight: st.weightValue ?? null }); });
    if (d.ok) (d.data?.workoutSegments || []).forEach((sg) => walk(sg.workoutSteps));
    out.workoutDetail = { ok: d.ok, error: d.error || null, name: d.data?.workoutName || null, steps: steps.slice(0, 20) };
  }
  const to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 27 * 864e5).toISOString().slice(0, 10);
  const acts = await tryGet('/activitylist-service/activities/search/activities', { startDate: from, endDate: to, start: 0, limit: 100 });
  const strength = (acts.ok && Array.isArray(acts.data) ? acts.data : []).filter((a) => activityKind(typeof a.activityType === 'object' ? a.activityType?.typeKey : a.activityType) === 'strength');
  out.strength = { found: strength.length, last: strength[0] ? { id: strength[0].activityId, name: strength[0].activityName, date: (strength[0].startTimeLocal || '').slice(0, 10) } : null };
  if (strength[0]?.activityId) {
    const e = await tryGet(`/activity-service/activity/${strength[0].activityId}/exerciseSets`);
    const sets = e.ok ? (e.data?.exerciseSets || []) : [];
    out.exerciseSets = { ok: e.ok, error: e.error || null, count: sets.length,
      sample: sets.filter((x) => x.setType === 'ACTIVE').slice(0, 12).map((x) => ({ cat: x.exercises?.[0]?.category || null, ex: x.exercises?.[0]?.name || null, reps: x.repetitionCount ?? null, kg: typeof x.weight === 'number' ? Math.round(x.weight / 100) / 10 : null, sec: x.duration ? Math.round(x.duration) : null })) };
  }
  return res.status(200).json(out);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'GET only.' });
  const auth = String(req.headers.authorization || '');
  const user = await verifyUser(auth.startsWith('Bearer ') ? auth.slice(7) : '');
  if (!user) return res.status(401).json({ ok: false, error: 'Sign in to Life pro first.' });
  const apiKey = String(req.headers['x-garmin-key'] || process.env.GARMIN_API_KEY || '').trim();
  if (!apiKey) return res.status(400).json({ ok: false, error: 'Missing Garmin key.' });
  if ((req.query || {}).probe === '1') return probe(client(apiKey), apiKey, res);
  const { from, to } = req.query || {};
  if (!isoDate.test(from || '') || !isoDate.test(to || '') || dayDiff(from, to) < 0 || dayDiff(from, to) >= MAX_DAYS) {
    return res.status(400).json({ ok: false, error: `Use from and to (YYYY-MM-DD), at most ${MAX_DAYS} days.` });
  }
  const garmin = client(apiKey);
  try {
    await getToken(apiKey);
    const [summaries, sleeps, activities, hrv, vo2] = await Promise.allSettled([
      garmin('/usersummary-service/v2/dailysummaries', { startDate: from, endDate: to }).then((r) => r?.data ?? []),
      garmin('/sleep-service/sleep/dailySleepSummariesByDate', { startDate: from, endDate: to }),
      garmin('/activitylist-service/activities/search/activities', { startDate: from, endDate: to, start: 0, limit: 100 }),
      garmin(`/hrv-service/hrv/daily/${from}/${to}`).then((r) => r?.hrvSummaries ?? []),
      garmin(`/metrics-service/metrics/maxmet/daily/${from}/${to}`).then((r) => (Array.isArray(r) ? r : [])),
    ]);
    const errors = [['daily summary', summaries], ['sleep', sleeps], ['activities', activities]]
      .filter(([, r]) => r.status === 'rejected').map(([n, r]) => `${n}: ${r.reason?.message || r.reason}`);
    const data = normalize({
      summaries: summaries.status === 'fulfilled' ? summaries.value : [],
      sleeps: sleeps.status === 'fulfilled' ? sleeps.value : [],
      activities: activities.status === 'fulfilled' ? activities.value : [],
      hrv: hrv.status === 'fulfilled' ? hrv.value : [],
      vo2: vo2.status === 'fulfilled' ? vo2.value : [],
    });
    return res.status(200).json({ ok: true, from, to, fetchedAt: new Date().toISOString(), ...data, errors });
  } catch (e) {
    return res.status(e.status || 500).json({ ok: false, error: e.message || 'Could not read Garmin.' });
  }
}
