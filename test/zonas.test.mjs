import test from 'node:test';
import assert from 'node:assert/strict';
import { physiologicalAge, zonesToMinutes } from '../web/edad-fisiologica.js';

const p = { age: 34, sex: 'M', vo2max: 43, restingHR: 53, stepsPerDay: 8940, strengthMin: 100, weightKg: 78.2, heightCm: 176, sleepRegularity: 78 };
const f = (z) => physiologicalAge({ ...p, zones: z }).factors;
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} no es ${b}`);

test('ejemplo explicado: 60, 50, 25 y 8 min', () => {
  const x = f({ z1: 40, z2: 60, z3: 50, z4: 25, z5: 8 });
  cerca(x.base, 0.054); cerca(x.intensity, -0.153);
});
test('límites de cada factor', () => {
  const nada = f({}), max = f({ z3: 900, z4: 900 });
  cerca(nada.base, 0.50); cerca(nada.intensity, 0.235); cerca(max.base, -0.66); cerca(max.intensity, -0.58);
});
test('cada zona va solo a su factor y la 1 no cuenta', () => {
  const a = f({ z2: 60, z4: 30 });
  assert.equal(f({ z1: 500, z2: 60, z4: 30 }).base, a.base);
  assert.equal(f({ z2: 60, z3: 40, z4: 30 }).intensity, a.intensity);
  assert.equal(f({ z2: 60, z4: 30, z5: 20 }).base, a.base);
  assert.deepEqual(zonesToMinutes({ z1: 10, z2: 10, z3: 10, z4: 10, z5: 10 }), { moderate: 16, vigorous: 20 });
});
test('más minutos nunca suman años', () => {
  for (const k of ['z2', 'z3', 'z4', 'z5']) for (let m = 0; m < 600; m += 20) assert.ok(physiologicalAge({ ...p, zones: { [k]: m + 20 } }).age <= physiologicalAge({ ...p, zones: { [k]: m } }).age + 1e-9);
});
test('separar las zonas no rebaja los datos mínimos', () => {
  assert.equal(physiologicalAge({ age: 34, sex: 'M', vo2max: 43, restingHR: 53, stepsPerDay: 8000, zones: { z2: 60 } }).age, null);
});
