// Pantallas de la rutina de gym: semana, día, sesión, descanso, resumen, progreso y editor.
import { LISTA, MUSC, PROPUESTA } from './ejercicios.js';
import { norm, numSeries, duracion, marca, volumen, hechas, progresion, porMusculo, delReloj, revisa, aArchivo, nombreArchivo, deArchivo, nombreLibre, siguiente } from './rutina.js';

export function crearGym(K) { // K: piezas y estado de app.js
  const { $, esc, ic, card, hd, tile, f0, hm, fecha, hoy, dia, aviso, nume, addDays, pintar, guardar, D } = K;
  const AM = '#ffb26b', DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], L1 = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const TIPO = { k: 'Con peso', c: 'Corporal', t: 'Tiempo' }, sg = (a, b) => `<button data-g="${a}" ${b}`;
  const G = { sub: 'hoy', p: null, cab: null }; // p: pantalla interior (dia, ed, lib, nuevo, ses, res)
  let sesiones = [], ses = null, bor = null, antes = '', suave = false, vista = null, grupo = '', busca = '', eleg = [], nuevo = null, ejp = '', reloj = null, audio = null, yaGuarda = false, imp = null;
  const C = () => K.C(), rut = () => C().rutinas || [], propios = () => C().ejercicios || [], todos = () => [...propios().map((x) => ({ ...x, propio: true })), ...LISTA];
  const num = (v) => v.toLocaleString('es-ES', { maximumFractionDigits: 2 }), diaSem = (d) => (new Date(d + 'T12:00:00').getDay() + 6) % 7, lunes = (d) => addDays(d, -diaSem(d));
  const peso = () => nume(C().perfil.peso) ?? K.reciente('weightKg')?.v ?? null;
  const rep = (x) => `${x.s} × ${x.a === x.b ? x.a : `${x.a} a ${x.b}`}${x.t === 't' ? ' s' : ''}`;
  const kgTxt = (x, kg = x.kg) => (x.t === 't' ? '' : x.t === 'c' ? (kg ? `+${num(kg)} kg` : 'Corporal') : kg === null ? '– kg' : `${num(kg)} kg`);
  const serTxt = (t, s) => (t === 't' ? `${s[1]} s` : `${t === 'c' ? (s[0] ? `+${num(s[0])} kg` : 'Corporal') : `${num(s[0] || 0)} kg`} × ${s[1]}`);
  const reloj2 = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const LS = () => 'hp-gym-' + K.uid(), recuerda = () => { try { ses ? localStorage.setItem(LS(), JSON.stringify(ses)) : localStorage.removeItem(LS()); } catch { /* sin almacenamiento */ } };
  const orden = () => sesiones.sort((a, b) => b.ini - a.ini);
  const ultima = (n) => { for (const s of sesiones) { const x = s.ej.find((e) => e.n === n && e.h.length); if (x) return { s, x }; } return null; };
  const deHoy = () => rut().filter((r) => r.dias.includes(diaSem(hoy()))), hecha = (r, d = hoy()) => sesiones.find((s) => s.rutina === r.id && s.f === d);
  const ser = (n) => `${n} ${n === 1 ? 'serie' : 'series'}`, eje = (n) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`;

  function figura(ejs, alto = 400) {
    const w = {}; for (const x of ejs) { w[x.m] = 1; for (const m of x.x || []) w[m] ??= 0.45; }
    const pierna = w.cuadriceps === 1 || w.gemelo === 1 || w.aductor === 1, h = pierna ? Math.round(alto * 0.72) : alto;
    const F = { f: ['pecho', 'hombro', 'biceps', 'abdomen', 'aductor', 'cuadriceps'], b: ['aductor', 'hombro', 'triceps', 'dorsal', 'trapecio', 'lumbar', 'gluteo', 'isquios', 'gemelo'] };
    return (l) => `<span class="cu ${pierna ? 'ent' : ''}" style="height:${h}px;width:${(h * 0.3375).toFixed(0)}px"><img src="m/${l}.webp" alt="">${F[l].filter((m) => w[m]).map((m) => `<img src="m/${l}-${m}.webp" alt="" style="opacity:${w[m]}">`).join('')}</span>`;
  }
  const lado = (r) => { const at = (L) => r.ej.filter((x) => L.includes(x.m)).length; return at(['dorsal', 'trapecio', 'lumbar', 'gluteo', 'isquios', 'triceps', 'gemelo']) >= at(['pecho', 'biceps', 'abdomen', 'cuadriceps', 'hombro']) ? 'b' : 'f'; };
  const filaEj = (x, a, b, extra = '') => `<div class="ej">${extra}<div><strong>${esc(x)}</strong><br><span class="sub">${a}</span></div><div class="r">${b}</div></div>`;
  const pie = (...b) => `<div class="velo alto"></div><div class="pie">${b.join('')}</div>`;
  const enCurso = () => (ses ? `<section class="card fila2"><span class="red" style="color:${AM}">${ic('strength', 20)}</span><div><strong>Sesión en curso</strong><br><span class="sub">${esc(ses.nombre)}, ${hechas(ses)} de ${ser(ses.total)}</span></div>${sg('seguir', 'class="bt p ch2"')}>Seguir</button></section>` : '');

  /* ---------- pestañas de Esfuerzo ---------- */
  G.pestanas = () => `<div class="seg">${[['hoy', 'Hoy'], ['rut', 'Rutina'], ['pro', 'Progreso']].map(([k, t]) => `${sg('sub', `data-x="${k}" aria-pressed="${G.sub === k}"`)}>${t}</button>`).join('')}</div>`;
  G.inicio = () => { if (ses) return enCurso(); const fija = deHoy().find((q) => !hecha(q)), r = fija || (!deHoy().length && !sesiones.some((s) => s.f === hoy()) ? siguiente(rut(), sesiones) : null); return r ? `<section class="card fila2"><span class="red" style="color:${AM}">${ic('strength', 20)}</span><div><strong>${fija ? '' : 'Siguiente: '}${esc(r.nombre)}${fija && r.hora ? `, ${r.hora}` : ''}</strong><br><span class="sub">${eje(r.ej.length)}, ${duracion(r)} min</span></div>${sg('dia', `data-x="${r.id}" class="bt p ch2"`)}>Ver</button></section>` : ''; };
  G.toca = () => !ses && !K.acts().some((a) => a.date === hoy() && a.kind === 'strength') && deHoy().some((r) => !hecha(r));

  function semana() {
    const T = hoy(), lu = lunes(T), R = rut(), h = diaSem(T), deSem = sesiones.filter((s) => s.f >= lu), plan = R.reduce((a, r) => a + numSeries(r) * r.dias.length, 0), he = deSem.reduce((a, s) => a + hechas(s), 0);
    K.cab(`Semana del ${fecha(lu, { day: 'numeric', month: 'short' })}`);
    if (!R.length && !ses) return card(`<div class="cen" style="display:grid;gap:12px;justify-items:center;padding:22px 4px"><span class="red" style="color:${AM};width:56px;height:56px">${ic('strength', 26)}</span><h1>Crea tu rutina</h1><p class="sub">Elige ejercicios del listado o añade los tuyos, con series, repeticiones y peso.</p>${sg('nueva', 'class="bt p"')}>Crear rutina</button>${botonImp()}</div>`)
      + card(hd('', 'O empieza con la propuesta', `${PROPUESTA.length} rutinas`), `<div>${PROPUESTA.map((p, i) => filaEj(`${i + 1}. ${p.nombre}`, p.ej.map((x) => esc(x.n)).join(', '), '')).join('')}</div>`, `${sg('propuesta', 'class="bt"')}>Usar esta rutina</button>`, '<p class="sub">Van en orden y sin día fijo. Después puedes cambiarlo todo.</p>');
    const dias = DIAS.map((n, i) => { const d = addDays(lu, i), toca = R.some((r) => r.dias.includes(i)), A = K.acts().filter((a) => a.date === d), gym = sesiones.some((s) => s.f === d) || A.some((a) => a.kind === 'strength'), run = A.some((a) => a.kind === 'run'), i2 = gym || toca ? 'strength' : run ? 'run' : ''; return `<div class="${i === h ? 'y' : ''}" aria-label="${n}: ${gym ? 'gym hecho' : run ? 'running hecho' : toca ? 'toca gym' : 'libre'}"><i class="${gym || (run && !toca) ? 'h' : i < h && toca ? 'no' : ''}">${i2 ? ic(i2, 18) : ''}</i>${L1[i]}</div>`; }).join('');
    const sg2 = siguiente(R, sesiones), hizo = sesiones.find((s) => s.f === T), faltan = PROPUESTA.filter((p) => !R.some((r) => norm(r.nombre) === norm(p.nombre)));
    const hoyR = deHoy(), prox = !hoyR.length && R.flatMap((r) => r.dias.map((d) => ({ r, k: (d - h + 7) % 7 || 7 }))).sort((a, b) => a.k - b.k)[0];
    const tar = (r) => { const s = hecha(r); return `<section class="card hoyc">${figura(r.ej, 352)(lado(r))}<div><span class="am">${s ? 'Hecha hoy' : !r.dias.length ? 'Siguiente' : `Hoy${r.hora ? `, ${r.hora}` : ''}`}</span><h1>${esc(r.nombre)}</h1><p class="sub">${eje(r.ej.length)}, ${ser(numSeries(r))}<br>Unos ${duracion(r)} min</p>${s ? `${sg('res', `data-x="${s.id}" class="bt ch2"`)}>Ver resumen</button>` : `${sg('dia', `data-x="${r.id}" class="bt p ch2"`)}>Ver sesión</button>`}</div></section>`; };
    const mus = porMusculo(R, deSem), mx = Math.max(1, ...mus.map(([, v]) => Math.max(v.plan, v.hecho)));
    return enCurso() + card(hd('', 'Tu semana', plan ? `${he} de ${plan} series` : ser(he)), `<div class="wk">${dias}</div>`)
      + (hoyR.length ? hoyR.map(tar).join('') : sg2 && (!hizo || !prox) ? (hizo ? card(`<div class="fila2" style="padding:0;display:flex;gap:12px"><div><strong>${esc(hizo.nombre)}</strong><br><span class="sub">Hecha hoy, ${ser(hechas(hizo))}</span></div>${sg('res', `data-x="${hizo.id}" class="bt ch2"`)}>Ver resumen</button></div>`) : '') + tar(sg2) : card(`<p><strong>Hoy no toca gym.</strong></p><p class="sub">${prox ? `Lo próximo: ${esc(prox.r.nombre)}, ${prox.k === 1 ? 'mañana' : DIAS[(h + prox.k) % 7].toLowerCase()}${prox.r.hora ? ` a las ${prox.r.hora}` : ''}.` : 'Tus rutinas no tienen día fijo. Abre una para empezar.'}</p>`))
      + card(hd('', 'Tus rutinas', String(R.length)), `<div>${R.map((r) => `${sg('dia', `data-x="${r.id}" class="act"`)}><span class="ic2" style="color:${AM}">${ic('strength', 21)}</span><span class="tx"><strong>${esc(r.nombre)}</strong><span>${r.dias.length ? r.dias.map((d) => DIAS[d]).join(', ') : 'Sin día fijo'} · ${eje(r.ej.length)}</span></span>${ic('next', 18)}</button>`).join('')}</div>`, `${sg('nueva', 'class="bt"')}>Crear otra rutina</button><div class="dos">${botonImp()}${sg('comparte', 'data-x="" class="bt"')}>Compartir${R.length > 1 ? ' todas' : ''}</button></div>${faltan.length ? `${sg('propuesta', 'class="tx-b"')}>Añadir la rutina propuesta (${faltan.map((p) => p.nombre).join(', ')})</button>` : ''}`)
      + (mus.length ? card(hd('', 'Series por músculo', mus.some(([, v]) => v.plan) ? 'hechas de las previstas' : 'esta semana'), `<div style="display:grid;gap:9px">${mus.map(([m, v]) => `<div class="fila"><span>${MUSC[m]}</span><span class="pista" style="position:relative"><i style="position:absolute;width:${(100 * v.plan) / mx}%;background:rgba(255,178,107,.28)"></i><i style="position:relative;width:${(100 * v.hecho) / mx}%;background:${AM}"></i></span><b>${v.plan ? `${v.hecho} de ${v.plan}` : v.hecho}</b></div>`).join('')}</div>`) : '');
  }

  function progreso() {
    K.cab('Tus sesiones de gym'); const cu = {};
    for (const s of sesiones) for (const x of s.ej) if (x.h.length) (cu[x.n] ??= []).push({ s, x, m: marca(x, s.pc) });
    const N = Object.keys(cu).sort((a, b) => cu[b].length - cu[a].length); if (!N.length) return card(`<div class="cen" style="padding:24px 6px;display:grid;gap:8px"><h1>Aún no hay sesiones</h1><p class="sub">Cuando termines la primera verás aquí tus pesos, tus récords y las series de cada semana.</p></div>`);
    if (!cu[ejp]) ejp = N[0];
    const modo = cu[ejp][0].m.modo, P = cu[ejp].filter((p) => p.m.modo === modo).slice(0, 24).reverse(), v = P.map((p) => p.m.v), lo = Math.min(...v), hi = Math.max(...v), un = modo === 'kg' ? 'kg' : modo === 's' ? 's' : 'rep.', dif = v.at(-1) - v[0];
    const xy = v.map((q, i) => `${(6 + (i * 284) / Math.max(1, v.length - 1)).toFixed(1)} ${(hi === lo ? 60 : 104 - ((q - lo) / (hi - lo)) * 86).toFixed(1)}`), pl = 'M' + xy.join('L'), [cx, cy] = xy.at(-1).split(' ');
    const lu = lunes(hoy()), sem = Array.from({ length: 8 }, (_, i) => { const a = addDays(lu, (i - 7) * 7), b = addDays(a, 7); return sesiones.filter((s) => s.f >= a && s.f < b).reduce((t, s) => t + hechas(s), 0); }), ms = Math.max(1, ...sem), plan = rut().reduce((a, r) => a + numSeries(r) * r.dias.length, 0);
    return card(`<div class="campo"><label for="ejp">Ejercicio</label><select id="ejp" data-gi="ejp">${N.map((n) => `<option ${n === ejp ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`,
      `<div style="display:flex;justify-content:space-between;align-items:flex-end"><span class="n" style="font-size:54px">${num(Math.round(v.at(-1) * 10) / 10)} <small>${un}</small></span>${Math.abs(dif) >= 0.5 ? `<span class="tag ${dif < 0 ? 'gr' : ''}">${dif > 0 ? '+' : '−'}${num(Math.round(Math.abs(dif) * 10) / 10)} ${un}</span>` : ''}</div><p class="sub" style="margin-top:-8px">${modo === 'kg' ? `Máximo estimado a 1 repetición${cu[ejp][0].x.t === 'c' ? ', con tu peso' : ''}` : modo === 's' ? 'Serie más larga' : 'Más repeticiones en una serie'}</p>`,
      v.length > 1 ? `<svg viewBox="0 0 296 112" width="100%" role="img" aria-label="Evolución de ${esc(ejp)}"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${AM}" stop-opacity=".34"/><stop offset="1" stop-color="${AM}" stop-opacity="0"/></linearGradient></defs><path d="${pl}L${cx} 112L6 112z" fill="url(#gg)"/><path d="${pl}" fill="none" stroke="${AM}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#fff"/></svg><div class="sub" style="display:flex;justify-content:space-between"><span>${fecha(P[0].s.f, { day: 'numeric', month: 'short' })}</span><span>${fecha(P.at(-1).s.f, { day: 'numeric', month: 'short' })}</span></div>` : '<p class="sub">Con la segunda sesión verás la evolución.</p>')
      + card(hd('', 'Series por semana', plan ? `plan: ${plan}` : '8 semanas'), `<div class="sem" style="grid-template-columns:repeat(8,1fr)">${sem.map((q) => `<div><u><i style="height:${(q / ms) * 100}%;background:${AM}"></i></u>${q}</div>`).join('')}</div>`)
      + card(hd('', 'Récords', ''), `<div>${N.slice(0, 8).map((n) => { const b = cu[n].reduce((a, p) => (p.m.v > a.m.v ? p : a)); return filaEj(n, dia(b.s.f), serTxt(b.x.t, b.m.s)); }).join('')}</div>`)
      + card(hd('', 'Sesiones', String(sesiones.length)), `<div>${sesiones.slice(0, 20).map((s) => `${sg('res', `data-x="${s.id}" class="act"`)}><span class="tx"><strong>${esc(s.nombre)}</strong><span>${dia(s.f)} · ${ser(hechas(s))} · ${hm((s.fin - s.ini) / 6e4)}</span></span>${ic('next', 18)}</button>`).join('')}</div>`);
  }

  /* ---------- día ---------- */
  function verDia() {
    const r = rut().find((q) => q.id === vista); if (!r) { G.p = null; return semana(); }
    G.cab = { t: esc(r.nombre), s: `${r.dias.map((d) => DIAS[d]).join(', ') || 'Sin día fijo'}${r.hora ? `, ${r.hora}` : ''}`, der: `${sg('editar', `data-x="${r.id}" class="red" aria-label="Editar rutina"`)}>${ic('lapiz', 18)}</button>` };
    const R = K.recuperacion(), f = figura(r.ej), T = suave ? r.ej.map((x) => ({ ...x, s: Math.max(1, x.s - 1) })) : r.ej;
    return `<div class="duo">${f('f')}${f('b')}</div><div class="ley"><span><i style="background:${AM}"></i>Principal</span><span><i style="background:#8d7f70"></i>Secundario</span></div>`
      + (R === null ? '' : card(`<div style="display:flex;align-items:center;gap:12px"><span class="n" style="font-size:31px;color:${K.colorRec(R)}">${R}</span><span style="line-height:1.35;flex:1">${R < 34 ? 'Recuperación baja.' : R < 67 ? 'Recuperación media.' : 'Recuperación alta.'}<br><span class="sub">${suave ? 'Una serie menos en cada ejercicio.' : R < 34 ? 'Mejor quita una serie por ejercicio.' : R < 67 ? 'Haz la sesión sin llegar al límite.' : 'Haz la sesión completa.'}</span></span></div>`, R < 67 || suave ? `${sg('suave', 'class="bt" style="min-height:44px"')}>${suave ? 'Volver a la sesión completa' : 'Quitar una serie'}</button>` : ''))
      + card(hd('', 'Ejercicios', `${ser(T.reduce((a, x) => a + x.s, 0))}, unos ${duracion({ ej: T })} min`), `<div>${T.map((x) => { const u = ultima(x.n); return filaEj(x.n, `${rep(x)}${u ? ` · Última: ${serTxt(x.t, marca(u.x, u.s.pc).s)}` : ''}`, kgTxt(x)); }).join('')}</div>`)
      + `<div class="dos">${sg('comparte', `data-x="${r.id}" class="bt"`)}>${ic('comp', 18)}Compartir</button>${sg('editar', `data-x="${r.id}" class="bt"`)}>${ic('lapiz', 17)}Editar</button></div>`
      + pie(ses ? `${sg('seguir', 'class="bt p"')}>Seguir la sesión en curso</button>` : `${sg('empezar', `data-x="${r.id}" class="bt p"`)}>Empezar sesión</button>`);
  }

  /* ---------- sesión ---------- */
  function empezar(r) {
    const t = (x) => Math.max(1, x.s - (suave ? 1 : 0));
    ses = { id: crypto.randomUUID(), rutina: r.id, nombre: r.nombre, f: hoy(), ini: Date.now(), pc: peso(), total: r.ej.reduce((a, x) => a + t(x), 0), i: 0, p: 'serie',
      ej: r.ej.map((x) => { const u = ultima(x.n)?.x.h, kg = x.kg ?? (u ? Math.max(...u.map((s) => s[0] || 0)) : x.t === 'k' ? null : 0); return { n: x.n, m: x.m, x: x.x, t: x.t, a: x.a, b: x.b, d: x.d, s: t(x), F: Array.from({ length: t(x) }, () => ({ kg, r: x.b, ok: false, q: null })), h: [] }; }) };
    G.p = 'ses'; recuerda();
  }
  const sig = (x) => x.F.findIndex((s) => !s.ok), cuenta = () => { for (const x of ses.ej) x.h = x.F.filter((s) => s.ok).map((s) => [s.kg || 0, s.r, s.q]); };
  const paso = (x, kg) => (x.t === 'k' && (kg || 0) < 20 ? 1 : 2.5);
  function verSesion() {
    const x = ses.ej[ses.i], j = ses.j ?? sig(x), s = x.F[j], u = ultima(x.n)?.x, t = x.t === 't';
    G.cab = { t: esc(ses.p === 'serie' ? x.n : ses.p === 'fin' ? 'Última serie hecha' : 'Descanso'), s: ses.p === 'serie' ? `Ejercicio ${ses.i + 1} de ${ses.ej.length}` : esc(ses.de || ''), der: `<span class="n" id="gt" style="font-size:25px">${reloj2(Date.now() - ses.ini)}</span>` };
    const bar = `<div class="bar">${ses.ej.map((e, i) => `${sg('ir', `data-x="${i}" aria-label="${esc(e.n)}" style="flex:${e.F.length}" ${i === ses.i ? 'aria-current="step"' : ''}`)}><i style="width:${(100 * e.F.filter((q) => q.ok).length) / e.F.length}%"></i></button>`).join('')}</div>`;
    const quedan = `${card(hd('', '¿Cuántas te quedaban?', ''), `<div class="seg cinco">${[0, 1, 2, 3, 4].map((n) => `${sg('rir', `data-x="${n}" aria-pressed="${ses.ult && ses.ej[ses.ult[0]].F[ses.ult[1]].q === n}"`)}>${n === 4 ? '4+' : n}</button>`).join('')}</div><p class="sub">Sirve para decidir si subes de peso.</p>`)}`;
    if (ses.p === 'descanso') {
      let tk = ''; for (let i = 0; i < 90; i++) { const a = (i / 90) * 2 * Math.PI - Math.PI / 2, q = (r) => `${(150 + r * Math.cos(a)).toFixed(1)} ${(140 + r * Math.sin(a)).toFixed(1)}`; tk += `<path d="M${q(128)}L${q(112)}"/>`; }
      return `<svg id="gd" viewBox="0 0 300 280" style="width:290px;max-width:100%;margin:6px auto 0;display:block" role="timer"><g stroke="#62e3ea" stroke-width="2.7" stroke-linecap="round">${tk}</g><text id="gn" x="148" y="158" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="200" font-size="84" letter-spacing="-3" fill="#fff"></text><text id="gp" x="150" y="190" text-anchor="middle" font-family="Urbanist,sans-serif" font-size="15" fill="#93adbb"></text></svg>
<div style="display:flex;justify-content:center;gap:10px">${sg('mas15', 'data-x="-15" class="bt ch2"')}>− 15 s</button>${sg('mas15', 'data-x="15" class="bt ch2"')}>+ 15 s</button></div>${quedan}`
        + card(hd('', 'Después', ''), filaEj(x.n, `Serie ${sig(x) + 1} de ${x.F.length}${u?.h[sig(x)] ? ` · Última vez: ${serTxt(x.t, u.h[sig(x)])}` : ''}`, kgTxt(x, x.F[sig(x)].kg))) + pie(`${sg('ya', 'class="bt p"')}>Seguir ya</button>`);
    }
    if (ses.p === 'fin') return `${bar}<p class="gran" style="font-size:88px">${hechas(ses)}<small>de ${ser(ses.ej.reduce((a, e) => a + e.F.length, 0))}</small></p>${quedan}${pie(`${sg('acabar', 'class="bt p"')}>Terminar sesión</button>`)}`;
    const ca = (k, n, v, p, mode) => `<div><p class="sub cen" id="l${k}">${n}</p><div class="pas">${sg('paso', `data-x="${k}" data-d="${-p}" class="red" aria-label="Menos ${n.toLowerCase()}"`)}>${ic('menos')}</button><input class="n" inputmode="${mode}" data-gi="${k}" aria-labelledby="l${k}" value="${v}" placeholder="–" autocomplete="off">${sg('paso', `data-x="${k}" data-d="${p}" class="red" aria-label="Más ${n.toLowerCase()}"`)}>${ic('plus')}</button></div></div>`;
    const acabado = j < 0;
    return bar + (acabado ? `<div><p class="am" style="font-size:16px">Ejercicio completo</p><h1 style="font-size:30px;margin-top:6px">${esc(x.n)}</h1></div>`
      : `<div><p class="am" style="font-size:16px">Serie ${j + 1} de ${x.F.length}</p><p class="gran" id="gk" style="font-size:${t ? 100 : x.t === 'c' && !s.kg ? 62 : 96}px">${granTxt(x, s)}</p><p style="font-size:24px;font-weight:300;margin-top:4px">Objetivo: ${x.a === x.b ? x.a : `${x.a} a ${x.b}`} ${t ? 'segundos' : 'repeticiones'}</p></div>`
        + card(`<div style="display:grid;gap:14px">${t ? '' : ca('kg', x.t === 'c' ? 'Lastre (kg)' : 'Peso (kg)', s.kg === null ? '' : num(s.kg), paso(x, s.kg), 'decimal')}${ca('r', t ? 'Segundos' : 'Repeticiones', s.r, t ? 5 : 1, 'numeric')}</div>`))
      + card(hd('', 'Series', u ? `Última vez: ${u.h.map((q) => serTxt(x.t, q)).slice(0, 1)}` : ''), `<div>${x.F.map((q, i) => `${sg('serie', `data-x="${i}" class="ser ${q.ok || i === j ? '' : 'of'}" aria-label="Serie ${i + 1}${q.ok ? ', hecha' : ''}"`)}><b ${i === j ? `style="color:${AM}"` : ''}>${i + 1}</b><span class="n">${serTxt(x.t, [q.kg, q.r]).replace(/ (kg|s)\b/g, ' <small>$1</small>').replace('×', '<small>×</small>')}</span><span class="ck ${q.ok ? 'si' : ''}">${q.ok ? ic('hecho', 18) : ''}</span></button>`).join('')}</div>`, `<div class="dos">${sg('otraserie', 'class="tx-b"')}>Añadir serie</button>${sg('quitaserie', 'class="tx-b"')} ${x.F.length < 2 || x.F.at(-1).ok ? 'disabled' : ''}>Quitar serie</button></div>`)
      + `<div class="dos">${sg('ir', `data-x="${ses.i - 1}" class="bt"`)} ${ses.i ? '' : 'disabled'}>Anterior</button>${sg('ir', `data-x="${ses.i + 1}" class="bt"`)} ${ses.i < ses.ej.length - 1 ? '' : 'disabled'}>Siguiente</button></div>${sg('acabar', 'class="tx-b"')}>Terminar sesión</button>`
      + (acabado ? '' : pie(`${sg('hecha', 'class="bt p"')}>${ic('hecho', 20)}${x.F[j].ok ? 'Guardar cambio' : 'Serie hecha'}</button>`));
  }
  const granTxt = (x, s) => (x.t === 't' ? `${s.r}<small>s</small>` : x.t === 'c' ? (s.kg ? `+${num(s.kg)}<small>kg</small>` : 'Corporal') : s.kg === null ? '–<small>kg</small>' : `${num(s.kg)}<small>kg</small>`);
  const actual = () => { const x = ses.ej[ses.i]; return x.F[ses.j ?? sig(x)]; };
  function cambia(k, v) { // el valor pasa también a las series que faltan
    const x = ses.ej[ses.i], j = ses.j ?? sig(x), s = x.F[j]; s[k] = v; if (k === 'kg' && !s.ok) x.F.forEach((q, i) => { if (i > j && !q.ok) q.kg = v; }); recuerda();
  }
  function serieHecha() {
    const x = ses.ej[ses.i], j = ses.j ?? sig(x), s = x.F[j], editando = s.ok;
    if (x.t === 'k' && s.kg === null) { aviso('Escribe el peso de la serie.'); return $('[data-gi=kg]')?.focus(); }
    if (!(s.r > 0)) { aviso(x.t === 't' ? 'Escribe los segundos.' : 'Escribe las repeticiones.'); return $('[data-gi=r]')?.focus(); }
    s.ok = true; ses.j = null; cuenta(); if (editando) { recuerda(); return pintar(); }
    ses.ult = [ses.i, j]; ses.de = `${x.n}, serie ${j + 1} hecha`;
    try { audio ??= new AudioContext(); audio.resume(); } catch { /* sin sonido */ }
    if (sig(x) < 0) { const q = ses.ej.findIndex((e, i) => i > ses.i && sig(e) >= 0), q2 = q < 0 ? ses.ej.findIndex((e) => sig(e) >= 0) : q; if (q2 < 0) { ses.p = 'fin'; recuerda(); pintar(); return scrollTo(0, 0); } ses.i = q2; }
    if (x.d) { ses.p = 'descanso'; ses.dur = x.d; ses.hasta = Date.now() + x.d * 1000; } recuerda(); pintar(); scrollTo(0, 0);
  }
  function tic() {
    if (!ses) return; const g = $('#gt'); if (g) g.textContent = reloj2(Date.now() - ses.ini);
    if (ses.p !== 'descanso') return; const q = Math.ceil((ses.hasta - Date.now()) / 1000);
    if (q <= 0) {
      const tarde = q < -5; ses.p = 'serie'; recuerda(); if (G.p === 'ses' && K.vista() === 'esf') { pintar(); scrollTo(0, 0); } if (tarde) return;
      try { navigator.vibrate?.([250, 120, 250]); } catch { /* sin vibración */ }
      try { for (const [a, f] of [[0, 660], [0.18, 880]]) { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + a; o.frequency.value = f; v.gain.setValueAtTime(0.18, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.32); } } catch { /* sin sonido */ }
      return;
    }
    const d = $('#gd'); if (!d) return; $('#gn').textContent = reloj2(q * 1000); $('#gp').textContent = `de ${reloj2(ses.dur * 1000)}`; const on = (q / ses.dur) * 90; [...d.querySelectorAll('path')].forEach((p, i) => { p.style.opacity = i < on ? 1 : 0.16; });
  }
  async function acabar() {
    cuenta(); const n = hechas(ses); if (yaGuarda) return;
    if (!n) { if (!confirm('No has marcado ninguna serie. ¿Descartar la sesión?')) return; ses = null; G.p = null; recuerda(); return pintar(); }
    if (n < ses.ej.reduce((a, x) => a + x.F.length, 0) && !confirm(`Has hecho ${n} de ${ser(ses.ej.reduce((a, x) => a + x.F.length, 0))}. ¿Terminar ya?`)) return;
    const fin = { id: ses.id, rutina: ses.rutina, nombre: ses.nombre, f: ses.f, ini: ses.ini, fin: Date.now(), pc: ses.pc, total: ses.total, ej: ses.ej.filter((x) => x.h.length).map(({ n: no, m, x, t, a, b, s, h }) => ({ n: no, m, x, t, a, b, s, h })) };
    yaGuarda = true;
    try { await D.guardarSesion(K.uid(), fin); } catch (e) { aviso(D.textoError(e)); return; } finally { yaGuarda = false; }
    sesiones = [fin, ...sesiones.filter((s) => s.id !== fin.id)]; orden(); ses = null; recuerda(); vista = fin.id; G.p = 'res'; suave = false;
    // La rutina recuerda el peso más alto que usaste.
    const r = rut().find((q) => q.id === fin.rutina), pone = (x) => { const e = fin.ej.find((q) => q.n === x.n); return e && x.t !== 't' ? { ...x, kg: Math.max(...e.h.map((s) => s[0] || 0)) } : x; };
    if (r) await guardar({ rutinas: rut().map((q) => (q.id === r.id ? { ...q, ej: q.ej.map(pone) } : q)) }, 'Sesión guardada'); else { pintar(); aviso('Sesión guardada'); }
    scrollTo(0, 0);
  }

  /* ---------- resumen ---------- */
  function verResumen() {
    const s = sesiones.find((q) => q.id === vista); if (!s) { G.p = null; return progreso(); }
    const a = delReloj(s, K.acts()), nota = a && K.nota(a), hh = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), r = rut().find((q) => q.id === s.rutina), es = r && sesiones.find((q) => q.rutina === s.rutina)?.id === s.id, v = volumen(s);
    G.cab = { t: esc(s.nombre), s: `${dia(s.f).replace(/^./, (c) => c.toUpperCase())}, ${hh(s.ini)} a ${hh(s.fin)}`, der: a ? `<div class="cen" style="line-height:1.1"><span class="n" style="font-size:33px;color:${K.colorEsf(nota)}">${nota}</span><br><small class="sub">esfuerzo</small></div>` : '' };
    const sub = es ? s.ej.map((x) => { const p = progresion(x), q = r.ej.find((e) => e.n === x.n); if (!p || !q) return ''; const ya = p.sube && (p.unidad === 's' ? q.b >= p.b : q.kg >= p.kg), val = p.unidad === 's' ? `${p.b} s` : `${x.t === 'c' ? '+' : ''}${num(p.kg)} kg`; return filaEj(x.n, `${p.por}`, !p.sube ? '<span class="tag gr">Mantén</span>' : ya ? `<span class="tag">${ic('hecho', 15)} ${val}</span>` : `${sg('subir', `data-x="${esc(x.n)}" class="tag"`)}>Subir a ${val}</button>`); }).join('') : '';
    return `<p class="gran" style="font-size:88px">${hechas(s)}<small>de ${ser(Math.max(s.total, hechas(s)))}</small></p><div class="dat">${tile('Duración', f0((s.fin - s.ini) / 6e4), 'min')}${tile('Volumen', f0(v), 'kg', s.ej.some((x) => x.t === 'c') ? 'Sin tu peso' : '')}${a?.calories ? tile('Calorías', f0(a.calories), 'kcal') : ''}</div>`
      + (sub ? card(hd('', 'La próxima vez', ''), `<div>${sub}</div>`) : '')
      + (a ? card(hd('', 'Con tu reloj', `Gym, ${hm(a.minutes ?? a.durationMin ?? 0)}`), a.zones ? `<div style="display:grid;gap:7px">${K.zonas(a.zones)}</div>` : '', `<p class="sub">${a.avgHR ? `Pulso medio ${f0(a.avgHR)} ppm${a.maxHR ? `, máximo ${f0(a.maxHR)}` : ''}. ` : ''}El esfuerzo sale del reloj y se cuenta una sola vez.</p>`, `<button class="tx-b" data-act="${esc(a.id)}">Ver la actividad</button>`)
        : card(hd('', 'Con tu reloj', ''), '<p class="sub">Aún no hay una actividad de fuerza a esa hora. Cuando sincronices, aparecerán aquí el pulso, las calorías y el esfuerzo.</p>'))
      + card(hd('', 'Ejercicios', String(s.ej.length)), `<div>${s.ej.map((x) => filaEj(x.n, x.h.map((h) => serTxt(x.t, h)).join(', '), '')).join('')}</div>`)
      + `${sg('borrases', 'class="tx-b"')}>Borrar sesión</button>`;
  }

  /* ---------- editor ---------- */
  const nueva = () => ({ id: crypto.randomUUID(), nombre: '', dias: [], hora: '', ej: [] });
  const abre = (r) => { bor = structuredClone(r); antes = JSON.stringify(bor); G.p = 'ed'; G.de = vista && rut().some((q) => q.id === vista) ? 'dia' : null; };
  const deLista = (x) => ({ n: x.n, m: x.m, x: x.x || [], t: x.t, s: 3, a: x.t === 't' ? 30 : 8, b: x.t === 't' ? 45 : 10, kg: x.t === 'k' ? ultima(x.n) ? Math.max(...ultima(x.n).x.h.map((s) => s[0] || 0)) : null : 0, d: x.d });
  const resEj = (x) => `${rep(x)}${kgTxt(x) ? ` · ${kgTxt(x)}` : ''}`;
  function verEditor() {
    const es = rut().some((q) => q.id === bor.id); G.cab = { t: es ? 'Editar rutina' : 'Nueva rutina', s: bor.ej.length ? `${ser(numSeries(bor))}, unos ${duracion(bor)} min` : 'Nombre, días y ejercicios', der: '' };
    const c = (i, k, t, v, m = 'numeric') => `<div class="campo"><label for="e${i}${k}">${t}</label><input id="e${i}${k}" inputmode="${m}" data-gi="e" data-i="${i}" data-k="${k}" value="${v}" autocomplete="off"></div>`;
    return card(`<div class="campo"><label for="rn">Nombre</label><input id="rn" data-gi="nombre" maxlength="40" placeholder="Por ejemplo, Torso" value="${esc(bor.nombre)}" autocomplete="off"></div>`,
      `<div class="campo"><span class="et">Días</span><div class="seg siete">${L1.map((l, i) => `${sg('dsem', `data-x="${i}" aria-pressed="${bor.dias.includes(i)}" aria-label="${DIAS[i]}"`)}>${l}</button>`).join('')}</div></div>`,
      `<div class="campo"><label for="rh">Hora <span class="ch">Opcional</span></label><input id="rh" type="time" data-gi="hora" value="${bor.hora}"></div>`)
      + card(hd('', 'Ejercicios', String(bor.ej.length)), `<div>${bor.ej.map((x, i) => `<details class="edj" data-i="${i}" ${bor.ab === i ? 'open' : ''}><summary><span class="tx"><strong>${esc(x.n)}</strong><span class="sub" id="re${i}">${resEj(x)}</span></span>${ic('lapiz', 17)}</summary>
<div class="tresc">${c(i, 's', 'Series', x.s)}${c(i, 'a', x.t === 't' ? 'Seg. mín.' : 'Rep. mín.', x.a)}${c(i, 'b', x.t === 't' ? 'Seg. máx.' : 'Rep. máx.', x.b)}</div><div class="dos">${x.t === 't' ? '' : c(i, 'kg', x.t === 'c' ? 'Lastre (kg)' : 'Peso (kg)', x.kg === null ? '' : num(x.kg), 'decimal')}${c(i, 'd', 'Descanso (s)', x.d)}</div>
<div class="mov">${sg('sube', `data-x="${i}" class="red" aria-label="Subir ${esc(x.n)}"`)} ${i ? '' : 'disabled'}>${ic('sube', 19)}</button>${sg('baja', `data-x="${i}" class="red" aria-label="Bajar ${esc(x.n)}"`)} ${i < bor.ej.length - 1 ? '' : 'disabled'}>${ic('baja', 19)}</button>${sg('fuera', `data-x="${i}" class="tx-b"`)}>Quitar de la rutina</button></div></details>`).join('') || '<p class="sub">Aún no hay ninguno.</p>'}</div>`, `${sg('lib', 'class="bt"')}>Añadir ejercicios</button>`, bor.ej.some((x) => x.kg === null) ? '<p class="sub">Si dejas el peso vacío, se guarda el de tu primera sesión.</p>' : '')
      + (es ? `${sg('borrarut', 'class="tx-b"')}>Borrar rutina</button>` : '') + pie(`${sg('guardarut', 'class="bt p"')}>Guardar rutina</button>`);
  }
  function lista() {
    const q = norm(busca), L = todos().filter((x) => (!grupo || (grupo === 'mios' ? x.propio : x.m === grupo)) && q.split(/\s+/).every((p) => norm(`${x.n} ${MUSC[x.m]}`).includes(p)));
    return (L.map((x) => { const on = eleg.includes(x.n), ya = bor.ej.some((e) => e.n === x.n); return `${sg('elige', `data-x="${esc(x.n)}" class="act" aria-pressed="${on}"`)} ${ya ? 'disabled' : ''}><span class="tx"><strong>${esc(x.n)}</strong><span>${MUSC[x.m]} · ${TIPO[x.t]}${x.propio ? ' · Tuyo' : ''}${ya ? ' · Ya está' : ''}</span></span><span class="ck ${on || ya ? 'si' : ''}">${on || ya ? ic('hecho', 18) : ''}</span></button>`; }).join('') || `<p class="sub" style="padding:10px 0">${grupo === 'mios' && !q ? 'Todavía no has creado ninguno.' : 'No está en el listado. Puedes crearlo tú.'}</p>`);
  }
  function verLista() {
    G.cab = { t: 'Añadir ejercicios', s: `${todos().length} en el listado`, der: '' };
    return `<input type="search" data-gi="busca" aria-label="Buscar ejercicio" placeholder="Buscar ejercicio o músculo" value="${esc(busca)}" autocomplete="off"><div class="seg des">${[['', 'Todos'], ['mios', 'Míos'], ...Object.entries(MUSC)].map(([k, t]) => `${sg('grupo', `data-x="${k}" aria-pressed="${grupo === k}"`)}>${t}</button>`).join('')}</div>`
      + `${sg('crea', 'class="bt"')}>Crear un ejercicio propio</button><section class="card" style="padding-top:4px;padding-bottom:4px"><div id="gl">${lista()}</div></section>` + pie(botonLista());
  }
  const botonLista = () => `${sg('anade', 'class="bt p"')} ${eleg.length ? '' : 'disabled'}>${eleg.length ? `Añadir ${eje(eleg.length)}` : 'Elige ejercicios'}</button>`;
  function verNuevo() {
    G.cab = { t: 'Ejercicio propio', s: 'Se guarda en tu listado', der: '' };
    return card(`<div class="campo"><label for="nn">Nombre</label><input id="nn" data-gi="nn" maxlength="50" value="${esc(nuevo.n)}" autocomplete="off"></div>`, `<div class="campo"><label for="nm">Músculo principal</label><select id="nm" data-gi="nm">${Object.entries(MUSC).map(([k, t]) => `<option value="${k}" ${k === nuevo.m ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`, `<div class="campo"><span class="et">Cómo se mide</span><div class="seg des" style="margin:0;padding:0">${Object.entries(TIPO).map(([k, t]) => `${sg('ntipo', `data-x="${k}" aria-pressed="${nuevo.t === k}"`)}>${t}</button>`).join('')}</div></div>`)
      + pie(`${sg('creaok', 'class="bt p"')}>Crear y añadir</button>`);
  }

  /* ---------- compartir e importar ---------- */
  const botonImp = () => `<label class="bt pdf">${ic('baja', 18)}Importar<input type="file" data-gf accept=".json,application/json" aria-label="Importar rutina desde un archivo"></label>`;
  async function comparte(L) {
    const n = nombreArchivo(L), t = aArchivo(L);
    if (window.HealthProNative?.compartir) return window.HealthProNative.compartir(n, t);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  G.importa = async (i) => {
    const f = i.files[0]; if (!f) return;
    try { if (f.size > 500000) throw new Error('Ese archivo no es una rutina de Health Pro.'); const L = deArchivo(await f.text(), MUSC, () => crypto.randomUUID()), us = rut().map((r) => r.nombre); for (const r of L) { r.antes = r.nombre; r.nombre = nombreLibre(r.nombre, us); us.push(r.nombre); } imp = L; G.p = 'imp'; pintar(); scrollTo(0, 0); } catch (e) { i.value = ''; aviso(e.message); }
  };
  const propiosDe = (L) => { const ya = new Set(todos().map((x) => norm(x.n))), o = []; for (const r of L) for (const x of r.ej) if (!ya.has(norm(x.n))) { ya.add(norm(x.n)); o.push({ n: x.n, m: x.m, x: x.x, t: x.t, d: x.d }); } return o; };
  function verImportar() {
    const p = propiosDe(imp).length; G.cab = { t: 'Importar', s: `${imp.length} ${imp.length === 1 ? 'rutina' : 'rutinas'} en el archivo`, der: '' };
    return imp.map((r) => card(hd('', esc(r.nombre), `${r.dias.map((d) => DIAS[d].slice(0, 3)).join(', ') || 'Sin día fijo'}${r.hora ? `, ${r.hora}` : ''}`), r.nombre !== r.antes ? `<p class="sub">Ya tienes una llamada «${esc(r.antes)}»: se guardará con este nombre.</p>` : '', `<div>${r.ej.map((x) => filaEj(x.n, rep(x), kgTxt(x))).join('')}</div>`)).join('') + (p ? card(`<p class="sub">${p === 1 ? 'Un ejercicio no está en tu listado y se añadirá' : `${p} ejercicios no están en tu listado y se añadirán`} a «Míos».</p>`) : '')
      + pie(`${sg('importaok', 'class="bt p"')}>Importar ${imp.length === 1 ? 'rutina' : `${imp.length} rutinas`}</button>`);
  }

  /* ---------- enlace con app.js ---------- */
  G.html = () => { G.cab = null; if (G.p === 'ses' && !ses) G.p = null; const f = { dia: verDia, ses: verSesion, res: verResumen, ed: verEditor, lib: verLista, nuevo: verNuevo, imp: verImportar }[G.p]; return f ? f() : G.pestanas() + (G.sub === 'rut' ? semana() : progreso()); };
  G.activa = () => !!G.p || G.sub !== 'hoy';
  G.despierta = (si) => { try { window.HealthProNative?.pantalla?.(si); } catch { /* fuera de Android */ } };
  const sucio = () => G.p && ['ed', 'lib', 'nuevo'].includes(G.p) && bor && JSON.stringify({ ...bor, ab: undefined }) !== antes;
  G.sale = () => { if (sucio() && !confirm('¿Salir sin guardar los cambios de la rutina?')) return false; G.p = null; bor = null; suave = false; return true; };
  G.atras = () => {
    if (!G.p) { if (G.sub === 'hoy') return false; G.sub = 'hoy'; } else if (G.p === 'nuevo') G.p = 'lib'; else if (G.p === 'lib') G.p = 'ed';
    else if (G.p === 'ed') { const v = G.de; if (!G.sale()) return true; G.p = v; } else if (G.p === 'ses' && ses?.j !== null && ses?.j !== undefined) ses.j = null; else { G.p = null; if (G.sub === 'hoy') G.sub = 'rut'; }
    pintar(); scrollTo(0, 0); return true;
  };
  G.carga = async (uid) => { sesiones = []; ses = null; bor = null; G.p = null; G.sub = 'hoy'; try { sesiones = await D.leerGym(uid); orden(); } catch { /* se verá vacío */ } if (K.uid() !== uid) return; try { ses = JSON.parse(localStorage.getItem(LS()) || 'null'); } catch { ses = null; } if (!reloj) reloj = setInterval(tic, 250); };
  G.tras = () => { tic(); G.despierta(!!ses && G.p === 'ses' && K.vista() === 'esf'); };
  G.campo = (t) => {
    const k = t.dataset.gi, v = t.value;
    if (k === 'kg' || k === 'r') { const n = k === 'kg' ? nume(v) : parseInt(v, 10); cambia(k, k === 'kg' ? (n === null ? (ses.ej[ses.i].t === 'k' ? null : 0) : Math.min(600, Math.max(0, n))) : Number.isFinite(n) ? Math.min(900, Math.max(0, n)) : 0); const g = $('#gk'), x = ses.ej[ses.i]; if (g) g.innerHTML = granTxt(x, actual()); } else if (k === 'nombre' || k === 'hora') bor[k] = v; else if (k === 'nn' || k === 'nm') nuevo[k[1]] = v;
    else if (k === 'busca') { busca = v; $('#gl').innerHTML = lista(); } else if (k === 'ejp') { ejp = v; const y = scrollY; pintar(); scrollTo(0, y); }
    else if (k === 'e') { const x = bor.ej[+t.dataset.i], c = t.dataset.k; x[c] = c === 'kg' ? (v.trim() ? nume(v) ?? NaN : x.t === 'k' ? null : 0) : /^\d+$/.test(v.trim()) ? +v : NaN; bor.ab = +t.dataset.i; if (!Number.isNaN(x[c])) $(`#re${t.dataset.i}`).textContent = resEj(x); }
  };
  const repinta = () => { const y = scrollY; pintar(); scrollTo(0, y); }, arriba = () => { pintar(); scrollTo(0, 0); };
  const A = {
    sub: (x) => { G.sub = x; G.p = null; arriba(); }, dia: (x) => { vista = x; suave = false; K.ir(); G.p = 'dia'; G.sub = 'rut'; arriba(); }, res: (x) => { vista = x; G.p = 'res'; arriba(); }, seguir: () => { K.ir(); G.p = 'ses'; G.sub = 'rut'; arriba(); },
    suave: () => { suave = !suave; repinta(); }, empezar: (x) => { empezar(rut().find((r) => r.id === x)); arriba(); }, atras: () => G.atras(),
    nueva: () => { vista = null; abre(nueva()); arriba(); }, editar: (x) => { abre(rut().find((r) => r.id === x)); arriba(); },
    comparte: (x) => comparte(x ? rut().filter((r) => r.id === x) : rut()),
    importaok: async () => { const L = imp.map(({ antes: _, ...r }) => r), ps = propiosDe(L); G.p = null; if (await guardar({ rutinas: [...rut(), ...L], ...(ps.length ? { ejercicios: [...propios(), ...ps] } : {}) }, L.length === 1 ? 'Rutina importada' : 'Rutinas importadas')) { imp = null; scrollTo(0, 0); } else { G.p = 'imp'; pintar(); } },
    propuesta: () => guardar({ rutinas: [...rut(), ...PROPUESTA.filter((p) => !rut().some((r) => norm(r.nombre) === norm(p.nombre))).map((p) => ({ ...nueva(), ...p, ej: p.ej.map((e) => { const b = deLista(LISTA.find((l) => l.n === e.n)); return { ...b, ...e, kg: b.kg }; }) }))] }, 'Rutina añadida'),
    dsem: (x) => { const d = +x; bor.dias = bor.dias.includes(d) ? bor.dias.filter((q) => q !== d) : [...bor.dias, d].sort(); repinta(); },
    sube: (x) => mueve(+x, -1), baja: (x) => mueve(+x, 1), fuera: (x) => { bor.ej.splice(+x, 1); delete bor.ab; repinta(); },
    lib: () => { eleg = []; busca = ''; grupo = ''; G.p = 'lib'; arriba(); }, grupo: (x) => { grupo = x; const l = $('.des').scrollLeft; repinta(); $('.des').scrollLeft = l; },
    elige: (x) => { eleg = eleg.includes(x) ? eleg.filter((q) => q !== x) : [...eleg, x]; const s = $('#gl'); s.innerHTML = lista(); $('.pie').innerHTML = botonLista(); },
    anade: () => { bor.ej.push(...eleg.map((n) => deLista(todos().find((x) => x.n === n)))); G.p = 'ed'; pintar(); scrollTo(0, 1e5); },
    crea: () => { nuevo = { n: busca.trim(), m: MUSC[grupo] ? grupo : 'pecho', t: 'k' }; G.p = 'nuevo'; arriba(); }, ntipo: (x) => { nuevo.t = x; repinta(); },
    creaok: async () => {
      const n = nuevo.n.trim().replace(/\s+/g, ' '); if (!n) { aviso('Escribe el nombre del ejercicio.'); return $('#nn').focus(); }
      const ya = todos().find((x) => norm(x.n) === norm(n)); if (ya && bor.ej.some((x) => x.n === ya.n)) return aviso('Ese ejercicio ya está en la rutina.');
      const x = ya || { n, m: nuevo.m, x: [], t: nuevo.t, d: nuevo.t === 't' ? 60 : 90 }; if (!ya && !(await guardar({ ejercicios: [...propios(), x] }, 'Ejercicio creado'))) return;
      bor.ej.push(...[...eleg.map((q) => todos().find((e) => e.n === q)), x].filter((e, i, L) => L.findIndex((z) => z.n === e.n) === i).map(deLista)); eleg = []; G.p = 'ed'; pintar(); scrollTo(0, 1e5); if (ya) aviso('Ya estaba en el listado: lo he añadido.');
    },
    guardarut: async () => { const e = revisa(bor); if (e) return aviso(e); const { ab, ...r } = bor; r.nombre = r.nombre.trim(); const L = rut(), id = r.id; G.p = 'dia'; vista = id; if (await guardar({ rutinas: L.some((q) => q.id === id) ? L.map((q) => (q.id === id ? r : q)) : [...L, r] }, 'Rutina guardada')) { bor = null; scrollTo(0, 0); } else { G.p = 'ed'; pintar(); } },
    borrarut: async () => { if (!confirm(`¿Borrar la rutina «${bor.nombre}»? Tus sesiones se conservan.`)) return; const id = bor.id; if (await guardar({ rutinas: rut().filter((r) => r.id !== id) }, 'Rutina borrada')) { G.p = null; bor = null; arriba(); } },
    ir: (x) => { const i = +x; if (!ses.ej[i]) return; ses.i = i; ses.j = null; ses.p = 'serie'; recuerda(); arriba(); }, paso: (x, s) => { const q = actual(), b = (q[x] || 0) + +s.d; cambia(x, Math.max(x === 'r' ? 1 : 0, Math.round(b * 100) / 100)); repinta(); },
    hecha: serieHecha, ya: () => { ses.p = 'serie'; recuerda(); arriba(); }, mas15: (x) => { ses.hasta += +x * 1000; ses.dur = Math.max(15, ses.dur + +x); recuerda(); tic(); },
    rir: (x) => { const [i, j] = ses.ult; ses.ej[i].F[j].q = +x; cuenta(); recuerda(); repinta(); },
    serie: (x) => { const i = +x, e = ses.ej[ses.i], q = e.F[i]; if (q.ok) { if (ses.j === i) { q.ok = false; q.q = null; ses.j = null; cuenta(); } else ses.j = i; } else ses.j = i; recuerda(); arriba(); },
    otraserie: () => { const e = ses.ej[ses.i]; e.F.push({ ...e.F.at(-1), ok: false, q: null }); recuerda(); repinta(); }, quitaserie: () => { const e = ses.ej[ses.i]; e.F.pop(); ses.j = null; recuerda(); repinta(); },
    acabar, subir: (x) => { const s = sesiones.find((q) => q.id === vista), e = s.ej.find((q) => q.n === x), p = progresion(e); guardar({ rutinas: rut().map((r) => (r.id !== s.rutina ? r : { ...r, ej: r.ej.map((q) => (q.n !== x ? q : p.unidad === 's' ? { ...q, a: q.a + 5, b: p.b } : { ...q, kg: p.kg })) })) }, 'Peso actualizado'); },
    borrases: async () => { if (!confirm('¿Borrar esta sesión? No se puede deshacer.')) return; const s = sesiones.find((q) => q.id === vista); try { await D.borrarSesion(K.uid(), s); sesiones = sesiones.filter((q) => q !== s); G.p = null; G.sub = 'pro'; arriba(); aviso('Sesión borrada'); } catch (e) { aviso(D.textoError(e)); } },
  };
  function mueve(i, d) { const j = i + d; [bor.ej[i], bor.ej[j]] = [bor.ej[j], bor.ej[i]]; bor.ab = j; repinta(); }
  G.accion = (s) => A[s.g](s.x, s);
  return G;
}
