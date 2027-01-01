// Sesión y datos de Health Pro, en Firebase.
//   healthpro/{uid}                   perfil, conexión con Garmin, analíticas y rutinas
//   healthpro/{uid}/meses/{AAAA-MM}   días, actividades y notas de cada mes
//   healthpro/{uid}/detalles/{id}     curva de pulso, vueltas y ruta de una actividad
import { initializeApp } from 'firebase/app';
import * as A from 'firebase/auth';
import * as F from 'firebase/firestore';

const fb = initializeApp(window.FIREBASE_CONFIG);
export const auth = A.initializeAuth(fb, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
const db = F.initializeFirestore(fb, { localCache: F.persistentLocalCache() }); // se puede consultar sin conexión
if (window.HP_EMULADOR) { // solo lo ponen las pruebas
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
auth.languageCode = 'es';

const NO = 'El correo o la contraseña no coinciden.';
const TXT = {
  'auth/invalid-credential': NO, 'auth/wrong-password': NO, 'auth/user-not-found': NO,
  'auth/invalid-email': 'Escribe un correo válido.', 'auth/user-disabled': 'Esta cuenta está desactivada.', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'Sin conexión. Inténtalo otra vez.', unavailable: 'Sin conexión con la base de datos.',
  'permission-denied': 'Firebase no permite guardar aquí: revisa la regla de healthpro.',
};
export const textoError = (e) => TXT[e?.code] || e?.message || 'Algo ha fallado. Inténtalo otra vez.';

export const alCambiar = (f) => A.onAuthStateChanged(auth, f);
export const entrar = (mail, clave) => A.signInWithEmailAndPassword(auth, mail, clave);
export const recuperarClave = (mail) => A.sendPasswordResetEmail(auth, mail);
export const salir = () => A.signOut(auth);

// Sin conexión, Firestore guarda en el móvil y envía después: no hace falta esperar la respuesta.
const sinEsperar = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
const limpio = (o) => JSON.parse(JSON.stringify(o)); // Firestore no admite undefined
const raiz = (uid) => F.doc(db, 'healthpro', uid);
export async function leerCuenta(uid) {
  const s = await F.getDoc(raiz(uid));
  return s.exists() ? s.data() : null;
}
export function guardarCuenta(uid, d) {
  const x = { ...limpio(d), v: 1, actualizado: Date.now() };
  return sinEsperar(F.setDoc(raiz(uid), x, { mergeFields: Object.keys(x) })); // solo cambia los campos enviados
}
/** Solo cuando el usuario lo pide en Configuración: copia su clave de Garmin de Life pro. No escribe allí. */
export async function claveDeLifePro(uid) {
  const s = await F.getDoc(F.doc(db, 'lifepro2', uid));
  return (s.exists() && s.data().garmin?.key) || '';
}
export async function leerMeses(uid, meses) {
  const out = { dias: {}, actividades: {} };
  for (const s of await Promise.all(meses.map((m) => F.getDoc(F.doc(db, 'healthpro', uid, 'meses', m))))) {
    if (s.exists()) { Object.assign(out.dias, s.data().dias); Object.assign(out.actividades, s.data().actividades); }
  }
  return out;
}
export async function guardarMeses(uid, porMes) {
  const b = F.writeBatch(db);
  for (const [m, d] of Object.entries(porMes)) b.set(F.doc(db, 'healthpro', uid, 'meses', m), limpio(d), { merge: true });
  await sinEsperar(b.commit());
}
export async function leerDetalle(uid, id) {
  const s = await F.getDoc(F.doc(db, 'healthpro', uid, 'detalles', id));
  return s.exists() ? s.data() : null;
}
// healthpro/{uid}/gym/{AAAA-MM}: sesiones de gym. Cada una va como texto para no crear índices por serie.
export async function leerGym(uid) {
  const L = []; (await F.getDocs(F.collection(db, 'healthpro', uid, 'gym'))).forEach((d) => { for (const t of Object.values(d.data().sesiones || {})) try { L.push(JSON.parse(t)); } catch { /* dañada */ } });
  return L;
}
const mesGym = (uid, s) => F.doc(db, 'healthpro', uid, 'gym', s.f.slice(0, 7));
export const guardarSesion = (uid, s) => sinEsperar(F.setDoc(mesGym(uid, s), { sesiones: { [s.id]: JSON.stringify(s) } }, { merge: true }));
export const borrarSesion = (uid, s) => sinEsperar(F.setDoc(mesGym(uid, s), { sesiones: { [s.id]: F.deleteField() } }, { merge: true }));
export const guardarDetalle = (uid, id, d) => F.setDoc(F.doc(db, 'healthpro', uid, 'detalles', id), limpio(d));
