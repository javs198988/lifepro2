import test from 'node:test'; import assert from 'node:assert/strict';
import { LISTA, MUSC, PROPUESTA } from '../web/ejercicios.js';
import * as R from '../web/rutina.js';
const de = (n) => LISTA.find((x) => x.n === n), ej = (h, o = {}) => ({ n: 'Peso muerto', m: 'isquios', t: 'k', s: 3, a: 5, b: 5, h, ...o });
const llena = (p) => ({ ...p, ej: p.ej.map((x) => ({ ...de(x.n), ...x })) });
test('el listado es coherente y no repite nombres', () => {
  assert.equal(new Set(LISTA.map((x) => R.norm(x.n))).size, LISTA.length);
  for (const x of LISTA) { assert.ok(MUSC[x.m], x.n); assert.ok(x.x.every((m) => MUSC[m]), x.n); assert.ok('kct'.includes(x.t) && x.d > 0, x.n); }
});
test('la propuesta usa ejercicios del listado y cabe en una hora', () => {
  for (const p of PROPUESTA) { assert.ok(p.ej.every((x) => de(x.n)), p.nombre); const r = llena(p); assert.equal(R.revisa(r), null); assert.ok(R.duracion(r) >= 45 && R.duracion(r) <= 65, `${p.nombre} ${R.duracion(r)}`); }
  assert.equal(PROPUESTA.reduce((a, p) => a + R.numSeries(p), 0), 52);
});
test('sube solo con todo completo y 2 o más en reserva', () => {
  assert.equal(R.progresion(ej([[120, 5, 2], [120, 5, 3], [120, 5, 2]])).kg, 122.5);
  for (const h of [[[120, 5, 2], [120, 5, 2]], [[120, 5, 2], [120, 4, 2], [120, 5, 2]], [[120, 5, 2], [120, 5, 1], [120, 5, 2]], [[120, 5, null], [120, 5, null], [120, 5, null]], [[120, 5, 2], [110, 5, 2], [120, 5, 2]]]) assert.equal(R.progresion(ej(h)).sube, false);
  assert.equal(R.progresion(ej([[10, 5, 2], [10, 5, 2], [10, 5, 2]])).kg, 11);
  assert.equal(R.progresion(ej([[0, 5, 2], [0, 5, 2], [0, 5, 2]], { t: 'c' })).kg, 2.5);
  assert.equal(R.progresion(ej([[0, 45, 2], [0, 45, 2], [0, 45, 3]], { t: 't', a: 30, b: 45 })).b, 50);
  assert.equal(R.progresion(ej([])), null);
});
test('marcas y volumen', () => {
  assert.equal(R.unaRep(120, 5), 140); assert.equal(R.unaRep(100, 1), 100); assert.equal(R.unaRep(10, 20), 14);
  assert.equal(R.marca(ej([[100, 5, 2], [120, 5, 2]]), null).v, 140);
  assert.equal(R.marca(ej([[10, 6, 2]], { t: 'c' }), 80).v, 108); assert.equal(R.marca(ej([[10, 6, 2]], { t: 'c' }), null).modo, 'rep');
  assert.equal(R.volumen({ ej: [ej([[100, 5, 2], [50, 10, 2]]), ej([[0, 60, 2]], { t: 't' })] }), 1000);
});
test('series por músculo y unión con el reloj', () => {
  const r = llena(PROPUESTA[2]), o = Object.fromEntries(R.porMusculo([r], [{ ej: [ej([[1, 5, 2]])] }]));
  assert.deepEqual(o.isquios, { plan: 3, hecho: 1 }); assert.deepEqual(o.pecho, { plan: 4, hecho: 0 });
  const s = { f: '2027-01-01', ini: new Date('2027-01-01T15:35').getTime() }, a = (id, kind, time, date = s.f) => ({ id, kind, time, date });
  assert.equal(R.delReloj(s, [a(1, 'run', '15:35'), a(2, 'strength', '08:00'), a(3, 'strength', '15:30')]).id, 3);
  assert.equal(R.delReloj(s, [a(2, 'strength', '08:00'), a(4, 'strength', '15:30', '2026-12-31')]), null);
});
test('revisa los datos de la rutina', () => {
  const b = llena(PROPUESTA[0]), con = (o) => R.revisa({ ...b, ej: [{ ...b.ej[0], ...o }] });
  assert.match(R.revisa({ ...b, nombre: ' ' }), /nombre/); assert.match(R.revisa({ ...b, ej: [] }), /ejercicio/); assert.match(con({ a: 9, b: 8 }), /mínimo/); assert.match(con({ s: 0 }), /series/); assert.match(con({ kg: -1 }), /peso/); assert.equal(con({ kg: 12.5 }), null);
});
