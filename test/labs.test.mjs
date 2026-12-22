import test from 'node:test';
import assert from 'node:assert/strict';
import { leerFilas, estado, numero, escrito } from '../web/labs.js';

const una = (...celdas) => leerFilas([{ celdas }]).valores[0];
test('números con coma o punto', () => {
  assert.equal(numero('5,2', ','), 5.2); assert.equal(numero('6.450', ','), 6450); assert.equal(numero('7,250', '.'), 7250);
  assert.equal(numero('1.234,5', null), 1234.5); assert.equal(numero('1,018', ','), 1.018); assert.equal(numero('0.980', ','), 0.98);
});
test('fila en columnas y fila seguida', () => {
  for (const x of [una('GLUCOSA EN AYUNAS', '88', 'mg/dL', '70 - 99'), una('Glucosa: 88 mg/dL (70 - 99)')]) assert.deepEqual([x.nombre, x.valor, x.unidad, x.min, x.max], ['Glucosa', 88, 'mg/dL', 70, 99]);
});
test('números dentro del nombre', () => {
  assert.equal(una('Vitamina B12 345 pg/mL 200 - 900').valor, 345); assert.equal(una('CA 19-9 12.4 U/mL < 37').valor, 12.4); assert.equal(una('VITAMINA D 25-OH', '26', 'ng/mL', '30 - 100').valor, 26);
});
test('usa el rango normal, también si está debajo', () => {
  assert.equal(una('Hemoglobina A1c 5.4 % Normal: < 5.7 Prediabetes: 5.7 - 6.4').max, 5.7);
  assert.equal(leerFilas([{ celdas: ['Colesterol total', '212', 'mg/dL'] }, { celdas: ['Límite alto: 200 - 239'] }, { celdas: ['Deseable: menor de 200'] }]).valores[0].max, 200);
});
test('no confunde los datos del paciente con resultados', () => {
  assert.equal(leerFilas(['Edad: 34 Años', 'Tel: 555 0100', 'Dirección: Calle 45 # 12 - 30', 'Página 1 de 2', 'Fecha: 12/11/2026 07:15'].map((c) => ({ celdas: [c] }))).valores.length, 0);
});
test('fecha de toma, no de nacimiento ni de impresión', () => {
  assert.equal(leerFilas([{ celdas: ['Fecha de nacimiento: 14/05/1992'] }, { celdas: ['Impresión: 16/11/2026  Fecha de toma: 14/11/2026'] }]).fecha, '2026-11-14');
});
test('óptimo, estable y fuera', () => {
  const e = (valor, min, max) => estado({ valor, min, max });
  assert.deepEqual([e(85, 70, 100), e(72, 70, 100), e(98, 70, 100), e(101, 70, 100), e(69, 70, 100)], ['optimo', 'estable', 'estable', 'fuera', 'fuera']);
  assert.deepEqual([e(80, null, 100), e(90, null, 100), e(128, null, 100)], ['optimo', 'estable', 'fuera']);
  assert.deepEqual([e(52, 40, null), e(43, 40, null), e(39, 40, null), e(5, null, null)], ['optimo', 'estable', 'fuera', 'sin']);
  assert.equal(estado({ texto: 'Negativo', ref: 'Negativo' }), 'optimo'); assert.equal(estado({ texto: 'Positivo', ref: 'Negativo' }), 'fuera');
});
test('avisa si el laboratorio marcó un valor que parece en rango', () => assert.match(una('Glucosa', '88 *', 'mg/dL', '70 - 99').duda, /marcó/));
test('corregir a mano: miles y decimales', () => {
  const leu = { valor: 7250, min: 4500, max: 11000 }, den = { valor: 1.018, min: 1.005, max: 1.03 };
  assert.equal(escrito('6.450', leu), 6450); assert.equal(escrito('6450', leu), 6450); assert.equal(escrito('1.020', den), 1.02); assert.equal(escrito('5,2', den), 5.2);
  assert.equal(escrito('248.000', { valor: 250000, min: null, max: null }), 248000); assert.equal(escrito(' ', leu), null); assert.ok(Number.isNaN(escrito('abc', leu)) && Number.isNaN(escrito('-3', leu)));
});
