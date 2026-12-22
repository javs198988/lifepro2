import test from 'node:test';
import assert from 'node:assert/strict';
import { physiologicalAge, sleepRegularityIndex, vo2Median, inputsFromHistory, REF } from '../web/edad-fisiologica.js';

const ref = (age = 40, sex = 'M') => ({
  age, sex, vo2max: vo2Median(age, sex), restingHR: REF.rhr, stepsPerDay: REF.steps,
  zones: { z2: 100 / 0.6, z4: 20 }, strengthMin: REF.strength, weightKg: REF.bmi * 1.75 ** 2, heightCm: 175, sleepRegularity: REF.regularity,
});
export const ejemplo = { age: 34, sex: 'M', vo2max: 43, restingHR: 53, stepsPerDay: 8940, zones: { z2: 60, z3: 50, z4: 25, z5: 8 }, strengthMin: 100, weightKg: 78.2, heightCm: 176, sleepRegularity: 78 };

test('el adulto de referencia tiene su propia edad', () => {
  for (const s of ['M', 'F']) for (const a of [25, 40, 70]) assert.ok(Math.abs(physiologicalAge(ref(a, s)).delta) < 1e-9);
});
test('mejorar un factor nunca suma años', () => {
  const steps = { vo2max: [25, 60, 1], stepsPerDay: [1000, 20000, 500], strengthMin: [0, 200, 10], sleepRegularity: [50, 95, 1] };
  for (const [k, [lo, hi, st]] of Object.entries(steps)) {
    let prev = Infinity;
    for (let x = lo; x <= hi; x += st) { const a = physiologicalAge({ ...ejemplo, [k]: x }).age; assert.ok(a <= prev + 1e-9, `${k}=${x}`); prev = a; }
  }
  let prev = -Infinity;
  for (let x = 40; x <= 100; x++) { const a = physiologicalAge({ ...ejemplo, restingHR: x }).age; assert.ok(a >= prev - 1e-9); prev = a; }
  prev = Infinity;
  for (let x = 0; x <= 400; x += 5) { const a = physiologicalAge({ ...ejemplo, zones: { ...ejemplo.zones, z4: x } }).age; assert.ok(a <= prev + 1e-9, `z4=${x}`); prev = a; }
});
test('sin saltos bruscos al cambiar poco un dato', () => {
  for (const [k, st] of [['stepsPerDay', 50], ['vo2max', 0.1], ['restingHR', 0.5], ['sleepRegularity', 0.5]])
    for (let i = -40; i < 40; i++) {
      const a = physiologicalAge({ ...ejemplo, [k]: ejemplo[k] + i * st }).age, b = physiologicalAge({ ...ejemplo, [k]: ejemplo[k] + (i + 1) * st }).age;
      assert.ok(Math.abs(a - b) < 0.3, `${k} salta ${Math.abs(a - b)}`);
    }
});
test('pasos y minutos con signos opuestos no provocan saltos', () => {
  let prev = null;
  for (let x = 2000; x <= 8000; x += 50) { const a = physiologicalAge({ ...ejemplo, stepsPerDay: x, zones: { z2: 200, z4: 60 } }).age; if (prev !== null) assert.ok(Math.abs(a - prev) < 0.1); prev = a; }
});
test('sin VO2 máx no da un número', () => assert.equal(physiologicalAge({ ...ejemplo, vo2max: undefined }).age, null));
test('si falta un dato, el margen crece', () => {
  const a = physiologicalAge(ejemplo), b = physiologicalAge({ ...ejemplo, sleepRegularity: undefined });
  assert.ok(b.high - b.low > a.high - a.low); assert.deepEqual(b.missing, ['regularity']);
});
test('músculo: IMC alto con poca grasa no penaliza', () => {
  const x = { ...ejemplo, weightKg: 90 };
  assert.ok(physiologicalAge({ ...x, bodyFatPct: 14 }).age < physiologicalAge(x).age);
});
test('regularidad: horario fijo = 100, irregular baja', () => {
  const H = 3600e3, D = 24 * H, mk = (f) => Array.from({ length: 28 }, (_, i) => ({ start: i * D + 23 * H + f(i) * H, end: i * D + 31 * H + f(i) * H }));
  assert.equal(Math.round(sleepRegularityIndex(mk(() => 0))), 100);
  const m = sleepRegularityIndex(mk((i) => (i % 2 ? 0.5 : 0))), w = sleepRegularityIndex(mk((i) => (i % 2 ? 2 : 0)));
  assert.ok(m > w && w > 0 && m < 100);
});
test('rechaza edades fuera de rango', () => assert.throws(() => physiologicalAge({ ...ejemplo, age: 17 })));

const historial = (n) => {
  const T = Date.parse('2026-12-22'), days = [], activities = [];
  for (let i = 1; i <= n; i++) {
    const t = T - i * 864e5, date = new Date(t).toISOString().slice(0, 10);
    days.push({ date, steps: 9000, restingHR: 53, vo2max: i % 7 ? undefined : 43, weightKg: i % 5 ? undefined : 78, sleep: { start: t + 23 * 36e5, end: t + 31 * 36e5 } });
    if (i % 7 === 0) activities.push({ date, type: 'strength', minutes: 60, zones: { z2: 40 } }, { date, type: 'running', minutes: 45, zones: { z2: 20, z3: 15, z4: 10 } });
  }
  return { profile: { age: 34, sex: 'M', heightCm: 176 }, days, activities, today: '2026-12-22' };
};
test('historial de 90 días: promedios semanales correctos y edad calculable', () => {
  const x = inputsFromHistory(historial(90));
  assert.equal(x.stepsPerDay, 9000); assert.equal(x.vo2max, 43);
  assert.ok(Math.abs(x.strengthMin - 12 * 60 / (90 / 7)) < 1e-9);
  assert.ok(Math.abs(x.zones.z2 - 12 * 20 / (90 / 7)) < 1e-9, 'la fuerza no suma en zonas');
  assert.equal(Math.round(x.sleepRegularity), 100);
  assert.ok(physiologicalAge(x).age > 0);
});
test('con poco historial no inventa hábitos ni da un número', () => {
  const x = inputsFromHistory(historial(20));
  assert.equal(x.stepsPerDay, undefined); assert.equal(x.zones, undefined); assert.equal(x.strengthMin, undefined);
  assert.equal(physiologicalAge(x).age, null);
});
