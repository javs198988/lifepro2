import test from 'node:test';
import assert from 'node:assert/strict';
import { esfuerzo, cargaDiaria } from '../web/notas.js';

const D = '2026-12-20', dia = { steps: 9000, activeCalories: 350, totalCalories: 2100, floors: 8 };
const run = { date: D, zones: [6, 14, 13, 9, 3], minutes: 45, steps: 7400, calories: 498, floors: 2 }, gym = { date: D, zones: [22, 20, 11, 0, 0], minutes: 58, calories: 372 };
const nota = (d, a = []) => esfuerzo({ [D]: d }, a, D, 188).score;
test('un día normal sin entrenar suma, pero poco', () => { const n = nota(dia); assert.ok(n >= 6 && n <= 12, `${n}`); });
test('el día más activo pesa menos que una sesión de gym o running', () => {
  const max = nota({ steps: 60000, activeCalories: 4000, totalCalories: 7000, floors: 200 });
  assert.equal(max, 14); assert.ok(max < nota(null, [gym]) / 2 && max < nota(null, [run]) / 2);
});
test('entrenar y moverse suma más que solo entrenar', () => assert.ok(nota(dia, [gym]) > nota(null, [gym])));
test('lo del entrenamiento no se cuenta dos veces', () => {
  const p = Object.fromEntries(cargaDiaria({ ...dia, activeCalories: 444 }, [run]).map((x) => [x.name, x.load]));
  assert.ok(Math.abs(p.Pasos - 2.4) < 1e-9); assert.equal(p['Calorías activas'], undefined); assert.equal(p.Pisos, 1.5);
});
test('los puntos del desglose suman la nota y faltan datos sin romper', () => {
  const e = esfuerzo({ [D]: dia }, [run], D, 188); assert.ok(Math.abs(e.parts.reduce((s, x) => s + x.pts, 0) - e.score) < 1e-9);
  assert.equal(nota({}), 0); assert.equal(nota({ steps: null, restingCalories: 1700 }), 1);
});
