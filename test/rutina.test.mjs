import test from 'node:test'; import assert from 'node:assert/strict';
import { LISTA, MUSC, PROPUESTA } from '../web/ejercicios.js';
import * as R from '../web/rutina.js';
const de = (n) => LISTA.find((x) => x.n === n), ej = (h, o = {}) => ({ n: 'Peso muerto', m: 'isquios', t: 'k', s: 3, a: 5, b: 5, h, ...o });
const llena = (p) => ({ dias: [], hora: '', ...p, ej: p.ej.map((x) => ({ ...de(x.n), ...x })) });
test('el listado es coherente y no repite nombres', () => {
  assert.equal(new Set(LISTA.map((x) => R.norm(x.n))).size, LISTA.length);
  for (const x of LISTA) { assert.ok(MUSC[x.m], x.n); assert.ok(x.x.every((m) => MUSC[m]), x.n); assert.ok('kct'.includes(x.t) && x.d > 0, x.n); }
});
test('la propuesta usa ejercicios del listado y dura en torno a una hora', () => {
  for (const p of PROPUESTA) { assert.ok(p.ej.every((x) => de(x.n)), p.nombre); const r = llena(p); assert.equal(R.revisa(r), null); assert.ok(R.duracion(r) >= 40 && R.duracion(r) <= 70, `${p.nombre} ${R.duracion(r)}`); }
  assert.deepEqual(PROPUESTA.map((p) => [p.nombre, R.numSeries(p)]), [['Push', 22], ['Pull', 20], ['Legs 1', 18], ['Torso', 21], ['Legs 2', 18]]);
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
  const r = { ...llena(PROPUESTA[4]), dias: [0, 3] }, o = Object.fromEntries(R.porMusculo([r], [{ ej: [ej([[1, 5, 2]])] }]));
  assert.deepEqual(o.isquios, { plan: 12, hecho: 1 }); assert.deepEqual(o.gemelo, { plan: 6, hecho: 0 });
  const s = { f: '2027-01-01', ini: new Date('2027-01-01T15:35').getTime() }, a = (id, kind, time, date = s.f) => ({ id, kind, time, date });
  assert.equal(R.delReloj(s, [a(1, 'run', '15:35'), a(2, 'strength', '08:00'), a(3, 'strength', '15:30')]).id, 3);
  assert.equal(R.delReloj(s, [a(2, 'strength', '08:00'), a(4, 'strength', '15:30', '2026-12-31')]), null);
});
test('revisa los datos de la rutina', () => {
  const b = llena(PROPUESTA[0]), con = (o) => R.revisa({ ...b, ej: [{ ...b.ej[0], ...o }] });
  assert.match(R.revisa({ ...b, nombre: ' ' }), /nombre/); assert.match(R.revisa({ ...b, ej: [] }), /ejercicio/); assert.match(con({ a: 9, b: 8 }), /mínimo/); assert.match(con({ s: 0 }), /series/); assert.match(con({ kg: -1 }), /peso/); assert.equal(con({ kg: 12.5 }), null);
});
test('compartir e importar conserva todos los datos', () => {
  const L = PROPUESTA.map(llena); Object.assign(L[0], { dias: [4, 0], hora: '15:30' }); Object.assign(L[0].ej[0], { kg: 22.5, d: 75 }); L[0].ej.push({ n: 'Mi <b>ejercicio</b>', m: 'pecho', x: [], t: 't', s: 2, a: 30, b: 45, kg: 0, d: 60 });
  let i = 0; const V = R.deArchivo('\uFEFF' + R.aArchivo(L), MUSC, () => 'id' + i++), q = (x) => ({ n: x.n, m: x.m, x: x.x, t: x.t, s: x.s, a: x.a, b: x.b, kg: x.kg, d: x.d });
  assert.equal(V.length, 5); V.forEach((r, k) => { assert.equal(r.nombre, L[k].nombre); assert.equal(r.hora, L[k].hora); assert.deepEqual(r.dias, [...L[k].dias].sort()); assert.deepEqual(r.ej.map(q), L[k].ej.map(q).map((x) => (x.t === 'k' ? x : { ...x, kg: x.kg ?? 0 }))); assert.equal(r.id, 'id' + k); });
  assert.equal(R.nombreArchivo([L[0]]), 'rutina-push.json'); assert.equal(R.nombreArchivo([{ nombre: '¡Día Ñ/../x!' }]), 'rutina-dia-n-x.json'); assert.equal(R.nombreArchivo([{ nombre: '💪' }]), 'rutina-gym.json'); assert.equal(R.nombreArchivo(L), 'rutinas-health-pro.json');
});
test('rechaza archivos ajenos o dañados', () => {
  const b = JSON.parse(R.aArchivo([llena(PROPUESTA[0])])), lee = (o) => R.deArchivo(typeof o === 'string' ? o : JSON.stringify(o), MUSC, () => 'x'), con = (c) => { const o = structuredClone(b); c(o.rutinas[0], o); return o; };
  for (const t of ['hola', '{}', 'null', '[]', '{"formato":"health-pro-rutina","version":1,"rutinas":[]}']) assert.throws(() => lee(t), /no es una rutina/);
  assert.throws(() => lee(con((r, o) => { o.version = 2; })), /más nueva/);
  for (const c of [(r) => { r.ejercicios[0].musculo = '"><img>'; }, (r) => { r.ejercicios[0].musculo = 'constructor'; }, (r) => { r.ejercicios[0].peso = '20'; }, (r) => { r.ejercicios[0].series = '3'; }, (r) => { r.ejercicios[0].repMin = 99; }, (r) => { r.nombre = 5; }, (r) => { r.ejercicios = []; }]) assert.throws(() => lee(con(c)), /dañado/);
  const [r] = lee(con((q) => { q.hora = '"><b>'; q.dias = [9, 1, 1, '2']; })); assert.equal(r.hora, ''); assert.deepEqual(r.dias, [1]);
});
test('nombres repetidos y orden de rotación', () => {
  assert.equal(R.nombreLibre('Push', ['Pull']), 'Push'); assert.equal(R.nombreLibre('Push', ['push', 'Push (2)']), 'Push (3)');
  const L = [{ id: 'a', dias: [] }, { id: 'f', dias: [1] }, { id: 'b', dias: [] }];
  assert.equal(R.siguiente(L, []).id, 'a'); assert.equal(R.siguiente(L, [{ rutina: 'f' }, { rutina: 'a' }]).id, 'b'); assert.equal(R.siguiente(L, [{ rutina: 'b' }]).id, 'a'); assert.equal(R.siguiente([L[1]], []), null);
});
