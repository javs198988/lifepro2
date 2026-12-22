// Lee los resultados de una analítica a partir del texto del PDF y los clasifica. Todo ocurre en el móvil.
const sin = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// [patrón sin tildes, nombre, grupo]. El orden importa: lo específico va antes.
const G = { M: 'Metabolismo', L: 'Lípidos', H: 'Hígado', R: 'Riñón y electrolitos', S: 'Sangre', T: 'Tiroides', V: 'Vitaminas y minerales', O: 'Hormonas', I: 'Inflamación', U: 'Orina', X: 'Otros' };
const TABLA = [
  [/glicosilada|glicada|glucosilada|glicohemoglobina|a1c|hba1/, 'Hemoglobina A1c', 'M'], [/glucosa.*orina|glucosuria/, 'Glucosa en orina', 'U'], [/^(glucosa|glicemia|glucemia)/, 'Glucosa', 'M'], [/homa/, 'HOMA-IR', 'M'], [/^insulina/, 'Insulina', 'M'], [/acido urico|^uric|^urato/, 'Ácido úrico', 'M'],
  [/no[- ]?hdl/, 'Colesterol no HDL', 'L'], [/(indice|relacion|ratio).*(col|ldl|hdl)|aterogenic/, null, 'L'], [/vldl/, 'Colesterol VLDL', 'L'], [/hdl/, 'Colesterol HDL', 'L'], [/ldl/, 'Colesterol LDL', 'L'], [/^colesterol( total)?\b/, 'Colesterol total', 'L'], [/triglicerid/, 'Triglicéridos', 'L'], [/apo(lipoproteina)? ?b/, 'Apolipoproteína B', 'L'], [/lipoproteina ?\(?a/, 'Lipoproteína (a)', 'L'],
  [/\balt\b|\btgp\b|\bgpt\b|alanina|alanino/, 'ALT (TGP)', 'H'], [/\bast\b|\btgo\b|\bgot\b|aspartato/, 'AST (TGO)', 'H'], [/\bggt\b|gamma.?glut/, 'GGT', 'H'], [/fosfatasa alcalina/, 'Fosfatasa alcalina', 'H'], [/bilirrubina.*indirecta/, 'Bilirrubina indirecta', 'H'], [/bilirrubina.*directa/, 'Bilirrubina directa', 'H'], [/bilirrubina total|^bilirrubina$/, 'Bilirrubina total', 'H'], [/^albumina/, 'Albúmina', 'H'], [/proteinas totales/, 'Proteínas totales', 'H'],
  [/creatinina/, 'Creatinina', 'R'], [/\bbun\b|nitrogeno ureico/, 'Nitrógeno ureico (BUN)', 'R'], [/^urea/, 'Urea', 'R'], [/filtrado|filtracion|\btfg|egfr/, 'Filtrado glomerular', 'R'], [/^sodio/, 'Sodio', 'R'], [/^potasio/, 'Potasio', 'R'], [/^cloro|^cloruro/, 'Cloro', 'R'],
  [/hemoglobina corpuscular media|\bhcm\b|\bmch\b/, null, 'S'], [/^hemoglobina/, 'Hemoglobina', 'S'], [/^hematocrito/, 'Hematocrito', 'S'], [/hematies|eritrocitos|globulos rojos/, 'Glóbulos rojos', 'S'], [/leucocitos|globulos blancos/, 'Glóbulos blancos', 'S'], [/volumen plaquetario|\bvpm\b/, null, 'S'], [/plaquetas/, 'Plaquetas', 'S'], [/volumen corpuscular|\bvcm\b|\brdw\b|\bade\b|\bchcm\b|neutrofil|linfocit|monocit|eosinofil|basofil|cayados|segmentados/, null, 'S'],
  [/\btsh\b|tirotropina|estimulante de(l)? tiroides/, 'TSH', 'T'], [/t4 libre|tiroxina libre|\bft4\b/, 'T4 libre', 'T'], [/t3 libre|\bft3\b/, 'T3 libre', 'T'], [/\bt[34]\b|tiroid|tiroxina|triyodo/, null, 'T'],
  [/vitamina d|25.?(oh|hidroxi)/, 'Vitamina D', 'V'], [/b ?12|cobalamina/, 'Vitamina B12', 'V'], [/folato|folico/, 'Ácido fólico', 'V'], [/ferritina/, 'Ferritina', 'V'], [/transferrina/, null, 'V'], [/^hierro/, 'Hierro', 'V'], [/^magnesio/, 'Magnesio', 'V'], [/^calcio/, 'Calcio', 'V'], [/^zinc/, 'Zinc', 'V'], [/^fosforo/, 'Fósforo', 'V'], [/^vitamina/, null, 'V'],
  [/testosterona libre/, 'Testosterona libre', 'O'], [/testosterona/, 'Testosterona total', 'O'], [/cortisol/, 'Cortisol', 'O'], [/estradiol|progesterona|prolactina|\bdhea|\bigf|\bshbg|\bfsh\b|\blh\b/, null, 'O'],
  [/ultrasensible|pcr.?us|hs.?crp/, 'PCR ultrasensible', 'I'], [/proteina c reactiva|\bpcr\b/, 'Proteína C reactiva', 'I'], [/sedimentacion|\bvsg\b/, 'Velocidad de sedimentación', 'I'], [/homocisteina/, 'Homocisteína', 'I'],
];
export const GRUPOS = Object.values(G);
export function marcador(nombre, orina) {
  const n = sin(nombre).trim(), f = TABLA.find(([r]) => r.test(n));
  const propio = String(nombre).replace(/\s+/g, ' ').trim(), bonito = propio === propio.toUpperCase() && propio.length > 5 ? propio[0] + propio.slice(1).toLowerCase() : propio;
  if (orina) return { nombre: /orina/i.test(bonito) ? bonito : `${bonito} (orina)`, grupo: G.U };
  return { nombre: f?.[1] || bonito, grupo: f ? G[f[2]] : G.X };
}

const NUM = '\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?';
const UNIDAD = /(?:x\s*)?10\s*(?:\^|\*|e|E)?\s*[³36⁶⁹9]\s*\/\s*(?:[µμu]?[lL]|mm\s*[3³])|(?:mil(?:es|lones)?|cel(?:ulas|\.)?|células)?\s*\/\s*(?:mm\s*[3³]|[µμu][lL]|campo)|ml\/min(?:\/1[.,]73\s*m\s*[2²]?)?|m?[µμu]?(?:UI|IU|U)\/m?[lL]|(?:[mµμunpk]|mc)?g\/(?:d|m)?[lL](?![a-z])|(?:[mµμunp])?mol\/(?:mol|[lL])|mEq\/[lL]|mg\/g|mm\/(?:h(?:ora)?|1\s*h)|[KM]\/[µμu][lL]|\bf[lL]\b|\bpg\b|\bseg(?:undos)?\b|%/i;

/** Separador decimal del documento: el que aparece con uno o dos decimales. */
export function decimal(t) {
  const c = (t.match(/\d,\d{1,2}(?!\d)/g) || []).length, p = (t.match(/\d\.\d{1,2}(?![\d.])/g) || []).length;
  return c === p ? null : c > p ? ',' : '.';
}
export function numero(s, dec) {
  s = s.replace(/\s/g, '');
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (c >= 0 && p >= 0) { const d = c > p ? ',' : '.'; return parseFloat(s.split(d === ',' ? '.' : ',').join('').replace(d, '.')); }
  const q = c >= 0 ? ',' : p >= 0 ? '.' : ''; if (!q) return parseFloat(s);
  if (s.split(q).length > 2) return parseFloat(s.split(q).join(''));
  const miles = /[.,]\d{3}$/.test(s) && !/^0/.test(s) && (dec ? q !== dec : q === ',');
  return parseFloat(miles ? s.replace(q, '') : s.replace(q, '.'));
}

const RE = {
  dos: new RegExp(`(${NUM})\\s*(?:-|–|—|\\ba\\b|\\bhasta\\b)\\s*(${NUM})`, 'i'),
  max: new RegExp(`(?:<\\s*=?|≤|\\bmenor(?:es)?(?: o igual)?(?: a| de| que)?|\\binferior(?:es)? a|\\bhasta|\\bm[aá]x(?:imo)?\\.?:?)\\s*(${NUM})`, 'i'),
  min: new RegExp(`(?:>\\s*=?|≥|\\bmayor(?:es)?(?: o igual)?(?: a| de| que)?|\\bsuperior(?:es)? a|\\bdesde|\\bm[ií]n(?:imo)?\\.?:?)\\s*(${NUM})`, 'i'),
};
const BUENO = /(deseable|[oó]ptimo|normal(?:es)?|adecuad[oa]|suficien(?:te|cia)|no diab[eé]tic[oa]s?|bajo riesgo|riesgo bajo|recomendad[oa])\s*:?/i;
function rangoDe(t, dec) {
  const b = BUENO.exec(t); if (b) { const r = rangoSimple(t.slice(b.index + b[0].length), dec); if (r) return r; }
  return rangoSimple(t, dec);
}
function rangoSimple(t, dec) {
  const c = Object.entries(RE).map(([k, r]) => [k, r.exec(t)]).filter((x) => x[1]).sort((a, b) => a[1].index - b[1].index)[0];
  if (!c) return null;
  const [k, m] = c, a = numero(m[1], dec);
  if (k === 'dos') { const z = numero(m[2], dec); return z > a ? { min: a, max: z, txt: m[0] } : null; }
  return k === 'max' ? { min: null, max: a, txt: m[0] } : { min: a, max: null, txt: m[0] };
}

const CUAL = /^(no reactiv[oa]|reactiv[oa]|negativ[oa]|positiv[oa]|ausentes?|presentes?|normal|no se observan?|no contiene|escas[oa]s?|trazas|indetectable|no detectad[oa]|detectad[oa])\b/i;
const NO = /^(pag|hoja|tel|cel|edad|fecha|f\.|nit\b|rut\b|c\.?c\b|cedula|documento|identific|direccion|paciente|nombre|orden|medico|dr|sexo|genero|codigo|historia|sede|email|correo|registro|entidad|convenio|muestra|metodo|tecnica|examen|prueba|resultado|analisis|valor|referencia|firma|hora|impres|validad|habitacion|www|nota|observ|comentario|interpretacion|deseable|optimo|normal|limite|alto|bajo|riesgo|deficien|insuficien|suficien|prediabet|diabet|adecuad|menor|mayor|hombre|mujer|adulto|nin[oa]s|anos|trimestre|embaraz)/;

/** filas: [{ celdas: ['Glucosa', '88', 'mg/dL', '70 - 99'] }], en orden de lectura. */
export function leerFilas(filas) {
  const todo = filas.map((f) => f.celdas.join('  ')).join('\n'), dec = decimal(todo), out = [];
  let orina = false, previo = null;
  for (const { celdas } of filas) {
    const linea = celdas.join('  ').trim();
    if (!/\d/.test(linea) && linea.length < 60) {
      if (/orina|uroan[aá]lisis/i.test(linea)) orina = true;
      else if (/hemograma|hematolog|qu[ií]mica|bioqu|perfil|hormon|inmunolog|cuadro hem[aá]tico|vitaminas/i.test(linea)) orina = false;
    }
    let nombre = '', resto = '';
    const partes = celdas.map((c) => c.trim()).filter(Boolean);
    const j = partes.findIndex((c, i) => i > 0 && new RegExp(`^(?:[<>*↑↓]|\\b[HLAB]\\b)?\\s*(?:${NUM})(?![\\d/:-])`).test(c) && !/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/.test(c));
    if (j > 0 && /[a-záéíóúñ]{2}/i.test(partes.slice(0, j).join(' '))) { nombre = partes.slice(0, j).join(' '); resto = partes.slice(j).join('  '); }
    else {
      const m = new RegExp(`^(.*?[a-záéíóúñ)].*?)[\\s:.…]+((?:[<>*↑↓]\\s*)?(?:${NUM})(?=\\s|$|\\*|%|[a-zµμ]).*)$`, 'i').exec(linea);
      if (m) [, nombre, resto] = m;
    }
    nombre = nombre.replace(/[\s:.…*]+$/, '').replace(/^[\s*•·\-–]+/, '').trim();
    const v = nombre && !NO.test(sin(nombre)) && nombre.length <= 70 ? new RegExp(`^([<>]\\s*=?)?\\s*([*↑↓]|[HLAB]\\b)?\\s*(${NUM})\\s*(\\*+|↑|↓|\\[?\\(?(?:H|L|A|B|alto|bajo)\\)?\\]?(?=\\s|$))?`, 'i').exec(resto) : null;
    if (v) {
      let cola = resto.slice(v[0].length); const u = UNIDAD.exec(cola), unidad = u ? u[0].replace(/\s+/g, '') : '';
      if (u) cola = cola.slice(0, u.index) + '  ' + cola.slice(u.index + u[0].length).replace(UNIDAD, '  ');
      const marca = v[2] || v[4] || (/^\s*(\*+|↑|↓|\b(?:alto|bajo|H|L)\b)/i.exec(cola) || [])[1] || '', r = rangoDe(cola, dec);
      if (unidad || r) {
        previo = { ...marcador(nombre, orina), original: nombre, valor: numero(v[3], dec), signo: (v[1] || '').trim(), unidad, min: r?.min ?? null, max: r?.max ?? null, marca: !!marca, ambiguo: !dec && /^\d{1,3}\.\d{3}$/.test(v[3]) };
        out.push(previo); continue;
      }
    }
    const k = partes.findIndex((c, i) => i > 0 && CUAL.test(c));
    if (k > 0 && !NO.test(sin(partes[0]))) { out.push({ ...marcador(partes.slice(0, k).join(' '), orina), original: partes[0], valor: null, texto: partes[k], ref: partes[k + 1] || '', unidad: '', min: null, max: null, marca: false }); previo = null; continue; }
    const q = /^([a-záéíóúñ][^:]*?)\s*:?\s+(no reactivo|reactivo|negativo|positivo|no detectado|detectado|ausente)\.?$/i.exec(linea);
    if (q && !NO.test(sin(q[1])) && q[1].length < 60) { out.push({ ...marcador(q[1], orina), original: q[1], valor: null, texto: q[2], ref: '', unidad: '', min: null, max: null, marca: false }); previo = null; continue; }
    // Rango en las líneas de debajo: «Deseable: menor de 200»
    if (previo && previo.min === null && previo.max === null && (BUENO.test(linea) || /^(ref|valor(es)? de ref)/i.test(linea))) { const r = rangoDe(linea, dec); if (r) Object.assign(previo, { min: r.min, max: r.max }); }
  }
  const vistos = new Set();
  const valores = out.filter((x) => { const c = clave(x); if (vistos.has(c)) return false; vistos.add(c); return true; }).map((x) => ({ ...x, duda: duda(x) }));
  return { valores, fecha: fechaDe(filas.map((f) => f.celdas.join(' '))) };
}
export const clave = (x) => `${sin(x.nombre)}|${x.unidad === '%' ? '%' : ''}`; // neutrófilos en % y en número son distintos

function duda(x) {
  if (x.texto) return x.ref ? '' : 'Sin referencia en el PDF';
  if (x.ambiguo) return 'Comprueba el decimal';
  if (x.min === null && x.max === null) return 'Sin rango en el PDF';
  const e = estado(x);
  if (x.marca && e !== 'fuera') return 'El laboratorio lo marcó';
  if ((x.max && x.valor > x.max * 20) || (x.min && x.valor < x.min / 20)) return 'Comprueba el valor';
  return '';
}

function fechaDe(lineas) {
  const F = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/, D = /(\d{1,2}) (?:de )?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z.]* (?:de(?:l)? )?(\d{4})/;
  const MES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' '), hoy = new Date().toISOString().slice(0, 10), c = [];
  lineas.forEach((l0, i) => {
    let l = sin(l0), corrido = 0;
    for (let n = 0; n < 6; n++) {
      const a = F.exec(l), b = D.exec(l), m = a && (!b || a.index < b.index) ? a : b; if (!m) break;
      let y, mo, d; if (m === b) [y, mo, d] = [m[3], MES.indexOf(m[2]) + 1, m[1]]; else if (m[1]) [y, mo, d] = [m[1], m[2], m[3]]; else { [d, mo, y] = [m[4], m[5], m[6]]; if (+mo > 12) [d, mo] = [mo, d]; }
      const f = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, antes = l.slice(Math.max(0, m.index - 32), m.index);
      if (f <= hoy && f > '1990' && +mo <= 12 && +d <= 31 && !/nac/.test(antes)) c.push([/toma|muestra|extrac|recolec/.test(antes) ? 0 : /recep|ingreso|orden|solicit/.test(antes) ? 1 : /fecha/.test(antes) ? 2 : 3, i, corrido + m.index, f]);
      corrido += m.index + m[0].length; l = l.slice(m.index + m[0].length);
    }
  });
  c.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return c[0]?.[3] || null;
}

/**
 * fuera: no cumple el rango del laboratorio. estable: dentro, pero en el 15 % pegado a un límite.
 * optimo: dentro y con holgura. sin: el informe no trae rango.
 * Es una regla de posición, no un criterio médico para cada marcador.
 */
export function estado(x) {
  if (x.texto) { const n = (s) => sin(s).replace(/[^a-z ]/g, '').trim().replace(/[oa]s?$/, ''); return !x.ref ? 'sin' : n(x.ref).startsWith(n(x.texto)) ? 'optimo' : 'fuera'; }
  const { valor: v, min, max } = x, B = 0.15;
  if (v === null || (min === null && max === null)) return 'sin';
  if ((min !== null && v < min) || (max !== null && v > max)) return 'fuera';
  if (x.signo?.startsWith('>') && max !== null) return 'sin'; // «> 90» con máximo: no se sabe
  if (!min) return v > max * (1 - B) ? 'estable' : 'optimo';
  if (max === null) return v < min * (1 + B) ? 'estable' : 'optimo';
  const m = (max - min) * B;
  return v < min + m || v > max - m ? 'estable' : 'optimo';
}

/** Número escrito a mano al corregir x. '' = null; no válido = NaN. «6.450» son miles si el marcador ya se mueve en miles. */
export function escrito(t, x) {
  t = t.trim(); if (!t) return null;
  if (!/^\d+(?:[.,]\d+)?$|^\d{1,3}(?:[.,]\d{3})+$/.test(t)) return NaN;
  const miles = Math.max(x.valor || 0, x.min || 0, x.max || 0) >= 1000 && /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(t);
  return miles || (t.match(/[.,]/g) || []).length > 1 ? parseFloat(t.replace(/[.,]/g, '')) : parseFloat(t.replace(',', '.'));
}
