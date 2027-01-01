// Listado precargado. Formato: nombre | músculo principal | secundarios | tipo | descanso (s)
// Tipo: k = con peso, c = con el propio peso (admite lastre), t = por tiempo.
export const MUSC = { pecho: 'Pecho', dorsal: 'Espalda', trapecio: 'Trapecio', hombro: 'Hombro', biceps: 'Bíceps', triceps: 'Tríceps', abdomen: 'Abdomen', lumbar: 'Lumbar', cuadriceps: 'Cuádriceps', isquios: 'Isquios', aductor: 'Aductores', gluteo: 'Glúteo', gemelo: 'Gemelo' };
export const LISTA = `Press de pecho en máquina|pecho|triceps,hombro|k|150
Press inclinado en máquina|pecho|hombro,triceps|k|150
Press de banca con barra|pecho|triceps,hombro|k|180
Press inclinado con barra|pecho|hombro,triceps|k|180
Press de banca en multipower|pecho|triceps,hombro|k|150
Press con mancuernas|pecho|triceps,hombro|k|150
Press inclinado con mancuernas|pecho|hombro,triceps|k|150
Aperturas en máquina|pecho|hombro|k|90
Cruce de poleas|pecho|hombro|k|90
Fondos en paralelas|pecho|triceps,hombro|c|150
Flexiones|pecho|triceps,hombro|c|90
Dominadas|dorsal|biceps,trapecio|c|150
Dominadas supinas|dorsal|biceps|c|150
Jalón al pecho|dorsal|biceps|k|120
Jalón con agarre neutro|dorsal|biceps|k|120
Remo en polea sentado|dorsal|trapecio,biceps|k|150
Remo con apoyo en pecho|dorsal|trapecio,biceps|k|150
Remo con barra|dorsal|trapecio,biceps,lumbar|k|150
Remo con barra T|dorsal|trapecio,biceps|k|150
Remo con mancuerna|dorsal|trapecio,biceps|k|120
Remo en máquina|dorsal|trapecio,biceps|k|120
Remo invertido|dorsal|trapecio,biceps|c|120
Pullover en polea|dorsal||k|90
Encogimientos con mancuernas|trapecio||k|90
Face pull|trapecio|hombro|k|90
Remo al mentón|trapecio|hombro|k|90
Press de hombro en máquina|hombro|triceps|k|150
Press militar con barra|hombro|triceps|k|180
Press de hombro con mancuernas|hombro|triceps|k|150
Press Arnold|hombro|triceps|k|120
Elevaciones laterales|hombro||k|90
Elevaciones laterales en polea|hombro||k|90
Elevaciones frontales|hombro||k|90
Pájaros con mancuernas|hombro|trapecio|k|90
Aperturas inversas en máquina|hombro|trapecio|k|90
Curl de bíceps|biceps||k|90
Curl con barra|biceps||k|90
Curl con mancuernas|biceps||k|90
Curl inclinado|biceps||k|90
Curl martillo|biceps||k|90
Curl en banco Scott|biceps||k|90
Curl en polea baja|biceps||k|90
Extensión de tríceps en polea|triceps||k|90
Extensión de tríceps en polea sobre la cabeza|triceps||k|90
Extensión de tríceps sobre la cabeza|triceps||k|90
Press francés|triceps||k|90
Patada de tríceps|triceps||k|90
Press cerrado|triceps|pecho|k|150
Fondos entre bancos|triceps|pecho|c|90
Sentadilla|cuadriceps|gluteo,lumbar|k|180
Sentadilla frontal|cuadriceps|gluteo,abdomen|k|180
Sentadilla en multipower|cuadriceps|gluteo|k|150
Sentadilla hack|cuadriceps|gluteo|k|150
Sentadilla péndulo|cuadriceps|gluteo|k|150
Sentadilla goblet|cuadriceps|gluteo|k|120
Sentadilla búlgara|cuadriceps|gluteo,isquios|k|120
Prensa de piernas|cuadriceps|gluteo|k|150
Extensión de cuádriceps|cuadriceps||k|90
Zancada alternada con mancuernas|cuadriceps|gluteo,isquios|k|120
Zancadas|cuadriceps|gluteo,isquios|k|120
Subida al cajón|cuadriceps|gluteo|k|120
Sentadilla isométrica en pared|cuadriceps||t|90
Peso muerto|isquios|gluteo,lumbar,trapecio|k|180
Peso muerto rumano|isquios|gluteo,lumbar|k|150
Peso muerto sumo|gluteo|isquios,cuadriceps,lumbar|k|180
Peso muerto a una pierna|isquios|gluteo|k|120
Curl femoral en máquina|isquios||k|90
Curl femoral tumbado|isquios||k|90
Curl femoral sentado|isquios||k|90
Curl nórdico|isquios||c|120
Buenos días|isquios|lumbar,gluteo|k|120
Hip thrust|gluteo|isquios|k|150
Puente de glúteo|gluteo|isquios|c|90
Patada de glúteo en polea|gluteo||k|90
Aducción de cadera en máquina|aductor||k|90
Abducción de cadera en máquina|gluteo||k|90
Balanceo con pesa rusa|gluteo|isquios,lumbar|k|90
Gemelo de pie|gemelo||k|90
Gemelo sentado|gemelo||k|90
Gemelo en prensa|gemelo||k|90
Extensión lumbar|lumbar|gluteo,isquios|c|90
Superman|lumbar|gluteo|t|60
Rueda abdominal|abdomen|lumbar|c|90
Plancha|abdomen|lumbar|t|60
Plancha lateral|abdomen||t|60
Elevación de piernas|abdomen||c|90
Elevación de piernas colgado|abdomen||c|90
Crunch en polea|abdomen||k|90
Crunch|abdomen||c|60
Giro ruso|abdomen||k|60
Press Pallof|abdomen||k|60
Dead bug|abdomen||c|60
Paseo del granjero|trapecio|abdomen|t|90`.split('\n').map((l) => { const [n, m, x, t, d] = l.split('|'); return { n, m, x: x ? x.split(',') : [], t, d: +d }; });

const e = (n, s = 3, a = 8, b = 12) => ({ n, s, a, b, kg: null });
// Rutina propuesta, en orden. Sin día fijo: la app va indicando la siguiente. Los pesos se aprenden en la primera sesión.
export const PROPUESTA = [
  { nombre: 'Push', ej: [e('Press inclinado con mancuernas'), e('Press de pecho en máquina'), e('Aperturas en máquina'), e('Elevaciones laterales'), e('Press de hombro en máquina', 2), e('Extensión de tríceps en polea sobre la cabeza'), e('Extensión de tríceps en polea', 2), e('Press Pallof')] },
  { nombre: 'Pull', ej: [e('Dominadas'), e('Remo con barra T'), e('Jalón al pecho', 2), e('Aperturas inversas en máquina'), e('Curl con mancuernas'), e('Curl en polea baja'), e('Elevación de piernas')] },
  { nombre: 'Legs 1', ej: [e('Sentadilla péndulo'), e('Zancada alternada con mancuernas'), e('Extensión de cuádriceps'), e('Aducción de cadera en máquina'), e('Gemelo de pie'), e('Crunch')] },
  { nombre: 'Torso', ej: [e('Fondos en paralelas'), e('Remo con barra T'), e('Elevaciones laterales'), e('Curl en banco Scott'), e('Curl martillo'), e('Press francés'), e('Press Pallof')] },
  { nombre: 'Legs 2', ej: [e('Peso muerto rumano'), e('Sentadilla búlgara'), e('Curl femoral en máquina'), e('Abducción de cadera en máquina'), e('Gemelo de pie'), e('Crunch')] },
];
