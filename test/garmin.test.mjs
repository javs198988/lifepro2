import test from 'node:test';
import assert from 'node:assert/strict';
import { Encoder, Profile } from '@garmin/fitsdk';
import { zipSync } from 'fflate';
import { normalize, extend, unzipFit, readFit } from '../web/garmin.js';

const carrera = { activityId: 7, startTimeLocal: '2026-12-20 07:30:00', activityType: { typeKey: 'running' }, distance: 5000, duration: 1500, vO2MaxValue: 44, hrTimeInZone_1: 60, hrTimeInZone_2: 600 };

test('VO2 máx: manda el dato diario de correr, no el de bici', () => {
  const vo2 = [{ generic: { calendarDate: '2026-12-19', vo2MaxPreciseValue: 43.44 }, cycling: { calendarDate: '2026-12-19', vo2MaxPreciseValue: 55 } }];
  const r = extend(normalize({ activities: [carrera], vo2 }), { activities: [carrera] });
  assert.equal(r.days['2026-12-19'].vo2max, 43.4);
  assert.equal(r.days['2026-12-20'], undefined);
});
test('VO2 máx: sin dato diario, vale el de la carrera', () => {
  const r = extend(normalize({ activities: [carrera] }), { activities: [carrera] });
  assert.equal(r.days['2026-12-20'].vo2max, 44);
  assert.deepEqual(r.activities[0].zones, [1, 10, 0, 0, 0]);
});
test('peso en gramos o en kilos', () => {
  for (const w of [78200, 78.2]) assert.equal(extend(normalize({}), { weight: { dailyWeightSummaries: [{ summaryDate: '2026-12-20', latestWeight: { weight: w } }] } }).days['2026-12-20'].weightKg, 78.2);
});
test('lee pulso y vueltas de un FIT creado con el SDK oficial', async () => {
  const e = new Encoder(), t = +new Date('2026-12-20T07:30:00Z');
  e.onMesg(Profile.MesgNum.FILE_ID, { type: 'activity', manufacturer: 'garmin', product: 1, timeCreated: new Date(t) });
  for (let i = 0; i < 600; i++) e.onMesg(Profile.MesgNum.RECORD, { timestamp: new Date(t + i * 1000), heartRate: 140 });
  e.onMesg(Profile.MesgNum.LAP, { timestamp: new Date(t + 600e3), totalDistance: 2000, totalTimerTime: 600, avgHeartRate: 140 });
  const r = readFit(await unzipFit(zipSync({ '7_ACTIVITY.fit': e.close() })));
  assert.ok(r.hr.length > 100 && r.hr.every((x) => x.v === 140));
  assert.deepEqual(r.laps, [{ km: 2, sec: 600, avgHR: 140 }]);
});
