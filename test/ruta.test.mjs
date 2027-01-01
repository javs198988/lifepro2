import test from 'node:test'; import assert from 'node:assert/strict';
import { Encoder, Profile } from '@garmin/fitsdk'; import { zipSync } from 'fflate';
import { unzipFit, readFit } from '../web/garmin.js'; import * as R from '../web/ruta.js';
const S = (g) => Math.round((g * 2 ** 31) / 180), T = +new Date('2026-12-20T07:30:00Z');
async function fit(f, n = 1800) { const e = new Encoder(); e.onMesg(Profile.MesgNum.FILE_ID, { type: 'activity', manufacturer: 'garmin', product: 1, timeCreated: new Date(T) }); for (let i = 0; i < n; i++) e.onMesg(Profile.MesgNum.RECORD, { timestamp: new Date(T + i * 1000), heartRate: 140, ...f(i) }); return readFit(await unzipFit(zipSync({ '7_ACTIVITY.fit': e.close() }))); }
test('lee el GPS del archivo, también al sur y al oeste', async () => {
  const r = await fit((i) => ({ positionLat: S(-33.45 - i * 1e-5), positionLong: S(-70.66 + i * 2e-5), distance: i * 3 })), P = R.expande(r.ruta);
  assert.equal(P.length, 600); assert.ok(Math.abs(P[0][0] + 33.45) < 2e-5 && Math.abs(P[0][1] + 70.66) < 2e-5); assert.ok(Math.abs(P.at(-1)[0] + 33.46799) < 2e-5); assert.equal(P.at(-1)[2], 1799); assert.equal(P.at(-1)[3], 5397); assert.ok(r.ruta.length < 9000);
});
test('sin GPS no hay ruta; los huecos de señal se saltan', async () => {
  assert.equal((await fit((i) => ({ distance: i * 3 }))).ruta, '');
  const r = await fit((i) => (i > 100 && i < 200 ? { distance: i * 3 } : { positionLat: S(40), positionLong: S(-3 + i * 3e-5), distance: i * 3 }), 500), P = R.expande(r.ruta);
  assert.ok(P.length > 300 && P.every((p) => Math.abs(p[0] - 40) < 1e-3 && p[1] >= -3.001 && p[1] < -2.98));
});
test('comprime y expande sin perder precisión; aguanta texto cortado', () => {
  const P = [[40.41531, -3.68449, 0, 0], [40.4154, -3.68401, 7, 21], [-0.00001, 179.99999, 90, 5000]]; assert.deepEqual(R.expande(R.comprime(P)), P); assert.equal(R.expande(R.comprime(P).slice(0, -2)).length, 2); assert.deepEqual(R.expande(''), []);
});
test('ritmo por tramo y kilómetros', () => {
  const P = Array.from({ length: 400 }, (_, i) => [40, -3 + i * 1e-4, i < 200 ? i * 5 : 1000 + (i - 200) * 2.5, i * 10]), v = R.ritmos(P); // 2 m/s y luego 4 m/s
  assert.ok(Math.abs(v.lo - 2) < 0.1 && Math.abs(v.hi - 4) < 0.1); assert.ok(v.r[50] < 0.05 && v.r[350] > 0.95); assert.equal(v.r.length, 399);
  assert.deepEqual(R.hitos(P).map((h) => h[2]), [1, 2, 3]); assert.ok(Math.abs(R.hitos(P)[0][1] - -2.99) < 1e-6);
  assert.ok(R.ritmos(P.map((p) => [...p.slice(0, 2), p[3] / 3, p[3]])).r.every((x) => x === 0.5));
});
test('encuadre y losetas', () => {
  const P = [[40.40, -3.70], [40.42, -3.68]], v = R.encuadra(P, 340, 250), e = 256 * 2 ** v.z, x = (R.mX(-3.70) - v.x) * e + 170, y = (R.mY(40.42) - v.y) * e + 125; assert.ok(x >= 29.9 && y >= 29.9 && (x < 30.1 || y < 30.1));
  const L = R.losetas(v, 340, 250); assert.ok(L.length <= 20, String(L.length)); assert.ok(Math.min(...L.map((l) => l.x)) <= 0 && Math.max(...L.map((l) => l.x + l.t)) >= 340 && Math.max(...L.map((l) => l.y + l.t)) >= 250); assert.ok(L.every((l) => /^\d+\/\d+\/\d+$/.test(l.k)));
  assert.equal(R.encuadra([[40, -3], [40, -3]], 340, 250).z, 17);
});
