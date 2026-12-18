import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocs, setDoc, deleteDoc, collection, query, orderBy, limit, arrayUnion, arrayRemove } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import { getMessaging, getToken, deleteToken, isSupported as messagingSupported } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken as getAppCheckToken } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app-check.js';
import { firebaseConfig, VAPID_KEY, AI_MODELS, APP_CHECK_SITE_KEY } from './config.js';
import { mountAnim, hasAnim, hasPhoto, PHOTO, GUIDE } from './exercises.js';

/* ---------- firebase ---------- */
const fbApp = initializeApp(firebaseConfig);
let appCheck = null;
if (APP_CHECK_SITE_KEY) {
  try { appCheck = initializeAppCheck(fbApp, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
}
const auth = getAuth(fbApp);
let fdb;
try { fdb = initializeFirestore(fbApp, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch { fdb = initializeFirestore(fbApp, {}); }

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const z2 = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = (n, d = 0) => (Math.round((+n || 0) * 10 ** d) / 10 ** d).toLocaleString('de-DE', { maximumFractionDigits: d });
const r2 = x => Math.round(x * 100) / 100;
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + z2(s % 60); };
const clone = o => JSON.parse(JSON.stringify(o));
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const DAYS_DE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const dateLabel = k => { const d = parseKey(k); const t = dkey(); const y = dkey(new Date(Date.now() - 864e5));
  const base = DAYS_DE[d.getDay()] + ', ' + d.getDate() + '. ' + d.toLocaleString('de-DE', { month: 'short' });
  return k === t ? 'Heute' : k === y ? 'Gestern' : base; };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2800); }
const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- colour themes: [name, light accent, light soft, dark accent, dark soft] ---------- */
const THEMES = {
  blau: ['Blau', '#1F4FD8', '#DCE5FB', '#5D8DFF', '#1A2747'],
  gruen: ['Grün', '#0F7B5F', '#D3EFE6', '#34C79A', '#0F2C24'],
  orange: ['Orange', '#C2410C', '#FBE3D6', '#FB8A4C', '#3A1E10'],
  violett: ['Violett', '#6D28D9', '#E9DDFB', '#A78BFA', '#251B42'],
  rot: ['Rot', '#C8102E', '#F9D9DE', '#F4606F', '#3B151A'],
  graphit: ['Graphit', '#1F2937', '#E2E6EC', '#D1D9E4', '#232B36']
};
const MODES = [['auto', 'Wie Handy'], ['light', 'Hell'], ['dark', 'Dunkel']];
const darkMq = matchMedia('(prefers-color-scheme: dark)');
function currentTheme() { return (S.settings && S.settings.theme) || LS.get('ht-theme') || { accent: 'blau', mode: 'auto' }; }
function applyTheme() {
  const t = currentTheme(), th = THEMES[t.accent] || THEMES.blau, root = document.documentElement;
  if (t.mode === 'light' || t.mode === 'dark') root.dataset.mode = t.mode; else delete root.dataset.mode;
  const dark = t.mode === 'dark' || (t.mode !== 'light' && darkMq.matches);
  root.style.setProperty('--accent', dark ? th[3] : th[1]);
  root.style.setProperty('--accent-soft', dark ? th[4] : th[2]);
  root.style.setProperty('--accent-fg', dark ? '#0B1020' : '#FFFFFF');
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = dark ? '#0D1117' : '#EEF1F5';
}
darkMq.addEventListener && darkMq.addEventListener('change', applyTheme);
function setTheme(patch) {
  const t = { ...currentTheme(), ...patch };
  LS.set('ht-theme', t);
  if (S.settings) { S.settings.theme = t; Store.saveSettings(); }
  applyTheme();
}

/* ---------- exercise library: [id, name, muscle, equipment, sets, min, max, inc, rest] ---------- */
const MUSCLES = ['Brust', 'Rücken', 'Schultern', 'Bizeps', 'Trizeps', 'Beine vorn', 'Beine hinten & Po', 'Waden', 'Bauch'];
const EQUIP = { M: 'Maschine', K: 'Kabel', KH: 'Kurzhantel', LH: 'Langhantel', KG: 'Körpergewicht' };
const LIB = [
  ['chestpress', 'Brustpresse (Maschine)', 'Brust', 'M', 3, 8, 12, 2.5, 120],
  ['inclinechestpress', 'Schräge Brustpresse (Maschine)', 'Brust', 'M', 3, 8, 12, 2.5, 120],
  ['pecdeck', 'Butterfly (Maschine)', 'Brust', 'M', 3, 10, 15, 2.5, 75],
  ['smithincline', 'Schrägbankdrücken (Multipresse)', 'Brust', 'M', 3, 8, 12, 2.5, 120],
  ['cablefly', 'Kabel-Flys (Cable Crossover)', 'Brust', 'K', 2, 12, 15, 2.5, 60],
  ['bench', 'Bankdrücken (Langhantel)', 'Brust', 'LH', 3, 6, 10, 2.5, 180],
  ['inclinedb', 'Schrägbankdrücken (Kurzhantel)', 'Brust', 'KH', 3, 8, 12, 2, 150],
  ['dips', 'Dips (kg = Zusatzgewicht)', 'Brust', 'KG', 3, 8, 12, 2.5, 120],
  ['latpd', 'Latzug (breit)', 'Rücken', 'K', 3, 8, 12, 2.5, 120],
  ['latpdclose', 'Latzug eng (neutraler Griff)', 'Rücken', 'K', 3, 8, 12, 2.5, 120],
  ['csrow', 'Brustgestütztes Rudern (Maschine)', 'Rücken', 'M', 3, 8, 12, 2.5, 120],
  ['seatedrowm', 'Rudermaschine sitzend', 'Rücken', 'M', 3, 8, 12, 2.5, 120],
  ['lowrowm', 'Low Row einarmig (Maschine)', 'Rücken', 'M', 2, 10, 12, 2.5, 90],
  ['cablerow', 'Kabelrudern eng', 'Rücken', 'K', 3, 10, 12, 2.5, 90],
  ['pullover', 'Pullover am Kabel', 'Rücken', 'K', 2, 12, 15, 2.5, 60],
  ['backext', 'Rückenstrecker (Maschine)', 'Rücken', 'M', 2, 10, 15, 2.5, 75],
  ['pullup', 'Klimmzüge (kg = Zusatzgewicht)', 'Rücken', 'KG', 3, 6, 10, 2.5, 150],
  ['tbar', 'T-Bar-Rudern', 'Rücken', 'LH', 3, 8, 12, 2.5, 120],
  ['dbrow', 'Kurzhantelrudern einarmig', 'Rücken', 'KH', 3, 8, 12, 2, 90],
  ['shoulderpress', 'Schulterpresse (Maschine)', 'Schultern', 'M', 3, 8, 12, 2.5, 120],
  ['latraisem', 'Seitheben (Maschine)', 'Schultern', 'M', 3, 12, 20, 2.5, 60],
  ['cablelatraise', 'Seitheben am Kabel', 'Schultern', 'K', 2, 12, 20, 1.25, 60],
  ['latraise', 'Seitheben (Kurzhantel)', 'Schultern', 'KH', 3, 12, 20, 1, 60],
  ['reversefly', 'Reverse Butterfly (Maschine)', 'Schultern', 'M', 2, 12, 20, 2.5, 60],
  ['facepull', 'Face Pulls', 'Schultern', 'K', 2, 12, 20, 2.5, 60],
  ['dbpress', 'Schulterdrücken (Kurzhantel)', 'Schultern', 'KH', 3, 8, 12, 2, 120],
  ['curlm', 'Bizepscurls (Maschine)', 'Bizeps', 'M', 2, 10, 15, 2.5, 75],
  ['preacher', 'Scottcurls (Maschine)', 'Bizeps', 'M', 2, 10, 15, 2.5, 75],
  ['cablecurl', 'Bizepscurls am Kabel', 'Bizeps', 'K', 2, 10, 15, 2.5, 60],
  ['ezcurl', 'SZ-Curls', 'Bizeps', 'LH', 2, 8, 12, 2.5, 75],
  ['hammer', 'Hammercurls', 'Bizeps', 'KH', 2, 10, 15, 2, 60],
  ['inclinecurl', 'Schrägbank-Curls', 'Bizeps', 'KH', 2, 10, 15, 2, 60],
  ['pushdown', 'Trizepsdrücken am Kabel', 'Trizeps', 'K', 2, 10, 15, 2.5, 75],
  ['ohtri', 'Trizeps Überkopf am Kabel', 'Trizeps', 'K', 2, 10, 15, 2.5, 60],
  ['triextm', 'Trizepsstrecker (Maschine)', 'Trizeps', 'M', 2, 10, 15, 2.5, 75],
  ['tridipm', 'Dip-Maschine', 'Trizeps', 'M', 3, 8, 12, 2.5, 90],
  ['skull', 'SZ-Stirndrücken', 'Trizeps', 'LH', 2, 8, 12, 2.5, 75],
  ['legpress', 'Beinpresse', 'Beine vorn', 'M', 3, 8, 12, 5, 150],
  ['hack', 'Hackenschmidt-Kniebeuge (Maschine)', 'Beine vorn', 'M', 3, 8, 12, 5, 150],
  ['pendulum', 'Pendel-Kniebeuge (Maschine)', 'Beine vorn', 'M', 3, 8, 12, 5, 150],
  ['smithsquat', 'Kniebeuge (Multipresse)', 'Beine vorn', 'M', 3, 8, 12, 2.5, 150],
  ['legext', 'Beinstrecker (Maschine)', 'Beine vorn', 'M', 3, 12, 15, 2.5, 75],
  ['squat', 'Kniebeuge (Langhantel)', 'Beine vorn', 'LH', 3, 6, 10, 2.5, 180],
  ['bulgarian', 'Bulgarische Split-Kniebeuge', 'Beine vorn', 'KH', 3, 8, 12, 2, 120],
  ['lycurl', 'Beinbeuger liegend (Maschine)', 'Beine hinten & Po', 'M', 3, 10, 15, 2.5, 90],
  ['securl', 'Beinbeuger sitzend (Maschine)', 'Beine hinten & Po', 'M', 3, 10, 15, 2.5, 90],
  ['hipthrust', 'Hip Thrust (Maschine)', 'Beine hinten & Po', 'M', 3, 8, 12, 5, 120],
  ['glutekick', 'Glute Kickback (Maschine)', 'Beine hinten & Po', 'M', 2, 10, 15, 2.5, 60],
  ['abductor', 'Abduktoren (Maschine)', 'Beine hinten & Po', 'M', 2, 12, 20, 2.5, 60],
  ['adductor', 'Adduktoren (Maschine)', 'Beine hinten & Po', 'M', 2, 12, 20, 2.5, 60],
  ['rdl', 'Rumänisches Kreuzheben', 'Beine hinten & Po', 'LH', 3, 6, 10, 2.5, 180],
  ['calf', 'Wadenheben stehend (Maschine)', 'Waden', 'M', 3, 10, 15, 5, 60],
  ['seatedcalf', 'Wadenheben sitzend (Maschine)', 'Waden', 'M', 3, 10, 15, 2.5, 60],
  ['legpresscalf', 'Wadenheben an der Beinpresse', 'Waden', 'M', 3, 10, 15, 5, 60],
  ['crunchm', 'Bauchmaschine (Crunch)', 'Bauch', 'M', 2, 10, 15, 2.5, 60],
  ['cablecrunch', 'Kabel-Crunch kniend', 'Bauch', 'K', 2, 10, 15, 2.5, 60],
  ['legraise', 'Beinheben hängend', 'Bauch', 'KG', 2, 10, 15, 2.5, 60],
  ['tibraise', 'Tibialis Raises (an der Wand)', 'Waden', 'KG', 2, 15, 20, 1, 45]
].map(([id, name, muscle, equip, sets, min, max, inc, rest]) => ({ id, name, muscle, equip, sets, min, max, inc, rest }));
/* rest: 3 min for compound lifts (several muscle groups), 2 min for isolation */
const COMPOUND = new Set(['chestpress', 'inclinechestpress', 'smithincline', 'bench', 'inclinedb', 'dips', 'latpd', 'latpdclose', 'csrow', 'seatedrowm', 'lowrowm', 'cablerow', 'pullup', 'tbar', 'dbrow',
  'shoulderpress', 'dbpress', 'tridipm', 'legpress', 'hack', 'pendulum', 'smithsquat', 'squat', 'bulgarian', 'hipthrust', 'rdl']);
const REST_C = 180, REST_I = 120;
LIB.forEach(l => { l.rest = COMPOUND.has(l.id) ? REST_C : REST_I; });
function migrateSettings() {
  const st = S.settings; if (!st || st.restV === 1) return false;
  (st.plan || []).forEach(d => d.exercises.forEach(x => { const l = LIB.find(y => y.id === x.id); x.rest = l ? l.rest : Math.max(REST_I, x.rest || 0); }));
  (st.customLib || []).forEach(x => { x.rest = Math.max(REST_I, x.rest || 0); });
  if (draft) { draft.exercises.forEach(e => { const l = LIB.find(y => y.id === e.exId); if (l) e.cfg.rest = l.rest; }); LS.set('ht-draft', draft); }
  st.restV = 1; return true;
}
const libAll = () => [...LIB, ...((S.settings && S.settings.customLib) || [])];
const libById = id => libAll().find(x => x.id === id);
const exMuscle = e => e.muscle || (libById(e.id) || {}).muscle || 'Sonstiges';
const exEquip = e => e.equip || (libById(e.id) || {}).equip || '';
const mk = (id, sets) => { const l = LIB.find(x => x.id === id); return { id, name: l.name, muscle: l.muscle, equip: l.equip, sets: sets || l.sets, min: l.min, max: l.max, inc: l.inc, rest: l.rest }; };
const mkr = (id, sets, min, max) => ({ ...mk(id, sets), min, max });
const day = (id, name, focus, exercises) => ({ id, name, focus, exercises });
const TEMPLATES = {
  m2: { freq: 2, name: 'Ganzkörper A/B', desc: '2 Ganzkörper-Tage im Wechsel', days: [
    day('A', 'Tag A', 'Beinpresse · Brustpresse', [mk('legpress', 3), mk('chestpress', 3), mk('csrow', 3), mk('lycurl', 3), mk('shoulderpress', 2), mk('latraisem', 2), mk('curlm', 2), mk('pushdown', 2), mk('calf', 2)]),
    day('B', 'Tag B', 'Hackenschmidt · Latzug', [mk('hack', 3), mk('inclinechestpress', 3), mk('latpd', 3), mk('hipthrust', 3), mk('securl', 2), mk('cablelatraise', 2), mk('preacher', 2), mk('triextm', 2), mk('seatedcalf', 2)])
  ]},
  maschinen: { freq: 3, name: 'Ganzkörper A/B/C', desc: '3 Ganzkörper-Tage im Wechsel', days: [
    { id: 'A', name: 'Tag A', focus: 'Beinpresse · Brustpresse', exercises: [mk('legpress', 3), mk('chestpress', 3), mk('csrow', 3), mk('lycurl', 3), mk('latraisem', 3), mk('curlm', 2), mk('pushdown', 2)] },
    { id: 'B', name: 'Tag B', focus: 'Hackenschmidt · Latzug', exercises: [mk('hack', 3), mk('inclinechestpress', 3), mk('latpd', 3), mk('securl', 3), mk('shoulderpress', 2), mk('cablelatraise', 2), mk('preacher', 2), mk('calf', 3)] },
    { id: 'C', name: 'Tag C', focus: 'Hip Thrust · Butterfly', exercises: [mk('hipthrust', 3), mk('legext', 3), mk('pecdeck', 3), mk('seatedrowm', 3), mk('latpdclose', 2), mk('reversefly', 2), mk('triextm', 2), mk('cablecurl', 2)] }
  ]},
  ppl3: { freq: 3, name: 'Push / Pull / Legs', desc: 'Drücken, Ziehen, Beine, je einmal pro Woche', days: [
    day('A', 'Push', 'Brust · Schultern · Trizeps', [mkr('chestpress', 3, 8, 12), mkr('shoulderpress', 3, 8, 12), mkr('inclinechestpress', 2, 10, 15), mkr('latraisem', 2, 12, 15), mkr('pushdown', 2, 10, 15)]),
    day('B', 'Pull', 'Rücken · Bizeps · hintere Schulter', [mkr('latpd', 3, 8, 12), mkr('seatedrowm', 3, 8, 12), mkr('reversefly', 2, 12, 15), mkr('curlm', 2, 10, 15), mkr('facepull', 2, 12, 15)]),
    day('C', 'Legs', 'Beine · Po · Waden · Bauch', [mkr('legpress', 3, 8, 12), mkr('hipthrust', 3, 8, 12), mkr('securl', 2, 10, 15), mkr('legext', 2, 10, 15), mkr('calf', 2, 12, 15), mkr('tibraise', 2, 15, 20), mkr('crunchm', 2, 10, 15)])
  ]},
  m4: { freq: 4, name: 'Ober-/Unterkörper', desc: '2× Oberkörper, 2× Unterkörper', days: [
    day('A', 'Oberkörper A', 'Brustpresse · Rudern', [mk('chestpress', 3), mk('csrow', 3), mk('shoulderpress', 3), mk('latpd', 3), mk('latraisem', 2), mk('curlm', 2), mk('pushdown', 2)]),
    day('B', 'Unterkörper A', 'Beinpresse · Beinbeuger', [mk('legpress', 3), mk('lycurl', 3), mk('legext', 3), mk('hipthrust', 2), mk('calf', 3), mk('crunchm', 2)]),
    day('C', 'Oberkörper B', 'Schräge Presse · Latzug eng', [mk('inclinechestpress', 3), mk('seatedrowm', 3), mk('latpdclose', 3), mk('pecdeck', 2), mk('cablelatraise', 3), mk('preacher', 2), mk('triextm', 2)]),
    day('D', 'Unterkörper B', 'Hackenschmidt · Hip Thrust', [mk('hack', 3), mk('securl', 3), mk('hipthrust', 3), mk('abductor', 2), mk('seatedcalf', 3), mk('cablecrunch', 2)])
  ]},
  m5: { freq: 5, name: 'Push/Pull/Beine + Ober/Unter', desc: 'Drücken, Ziehen, Beine, dann Ober- und Unterkörper', days: [
    day('A', 'Push', 'Brust · Schultern · Trizeps', [mk('chestpress', 3), mk('inclinechestpress', 3), mk('shoulderpress', 3), mk('latraisem', 3), mk('pushdown', 3), mk('ohtri', 2)]),
    day('B', 'Pull', 'Rücken · Bizeps', [mk('latpd', 3), mk('csrow', 3), mk('seatedrowm', 3), mk('reversefly', 3), mk('curlm', 3), mk('preacher', 2)]),
    day('C', 'Beine', 'Beinpresse · Beinbeuger', [mk('legpress', 3), mk('lycurl', 3), mk('legext', 3), mk('hipthrust', 3), mk('calf', 3)]),
    day('D', 'Oberkörper', 'Butterfly · Latzug eng', [mk('pecdeck', 3), mk('latpdclose', 3), mk('cablerow', 3), mk('cablelatraise', 3), mk('cablecurl', 2), mk('triextm', 2)]),
    day('E', 'Unterkörper', 'Hackenschmidt · Waden', [mk('hack', 3), mk('securl', 3), mk('abductor', 2), mk('seatedcalf', 3), mk('crunchm', 3)])
  ]},
  m6: { freq: 6, name: 'Push/Pull/Beine ×2', desc: 'Jede Muskelgruppe zweimal pro Woche', days: [
    day('A', 'Push A', 'Brustpresse · Schulterpresse', [mk('chestpress', 3), mk('shoulderpress', 3), mk('inclinechestpress', 2), mk('latraisem', 3), mk('pushdown', 3)]),
    day('B', 'Pull A', 'Latzug · Rudern', [mk('latpd', 3), mk('csrow', 3), mk('reversefly', 3), mk('curlm', 3), mk('backext', 2)]),
    day('C', 'Beine A', 'Beinpresse · Beinbeuger', [mk('legpress', 3), mk('lycurl', 3), mk('legext', 3), mk('calf', 3), mk('crunchm', 2)]),
    day('D', 'Push B', 'Schräge Presse · Butterfly', [mk('inclinechestpress', 3), mk('pecdeck', 3), mk('shoulderpress', 2), mk('cablelatraise', 3), mk('triextm', 3)]),
    day('E', 'Pull B', 'Latzug eng · Kabelrudern', [mk('latpdclose', 3), mk('lowrowm', 3), mk('cablerow', 3), mk('facepull', 3), mk('cablecurl', 3)]),
    day('F', 'Beine B', 'Hackenschmidt · Hip Thrust', [mk('hack', 3), mk('securl', 3), mk('hipthrust', 3), mk('glutekick', 2), mk('seatedcalf', 3), mk('cablecrunch', 2)])
  ]},
  freihantel: { freq: 3, name: 'Freihantel-Klassiker', desc: '3 Ganzkörper-Tage mit Lang- und Kurzhantel', days: [
    { id: 'A', name: 'Tag A', focus: 'Kniebeuge · Bankdrücken', exercises: [mk('squat', 3), mk('bench', 3), mk('csrow', 3), mk('lycurl', 3), mk('latraise', 3), mk('ezcurl', 2), mk('pushdown', 2)] },
    { id: 'B', name: 'Tag B', focus: 'Rumänisches Kreuzheben · Schrägbank', exercises: [mk('rdl', 3), mk('inclinedb', 3), mk('latpd', 3), mk('legpress', 3), mk('dbpress', 2), mk('latraise', 2), mk('hammer', 2), mk('calf', 3)] },
    { id: 'C', name: 'Tag C', focus: 'Hackenschmidt · Klimmzüge', exercises: [mk('hack', 3), mk('pullup', 3), mk('dips', 3), mk('cablerow', 3), mk('securl', 2), mk('facepull', 2), mk('ohtri', 2), mk('calf', 2)] }
  ]}
};
const perWeek = () => (S.settings && S.settings.perWeek) || (S.settings ? S.settings.plan.length : 3);
const DEFAULT_SETTINGS = () => ({ plan: clone(TEMPLATES.maschinen.days), nextDay: 'A', perWeek: 3,
  goals: { kcal: 2780, p: 160, c: 373, f: 72 }, actShare: 1, actV: 1, restV: 1,
  body: { weight: 80, height: 180, age: 25, sex: 'm', activity: 1.375, goal: 300 } });

/* Built-in foods: rough label values per 100 g / 100 ml (Richtwerte) */
const BASE_FOODS = [
  ['oats', 'Haferflocken', 'g', 372, 13.5, 58.7, 7, 0],
  ['milk15', 'Milch 1,5 %', 'ml', 47, 3.4, 4.9, 1.5, 250],
  ['chicken', 'Hähnchenbrust (roh)', 'g', 110, 23.5, 0, 1.5, 0],
  ['rice', 'Basmatireis (roh)', 'g', 350, 8, 77, 0.8, 0],
  ['egg', 'Ei (Größe M)', 'g', 137, 12.5, 0.7, 9.5, 60],
  ['banana', 'Banane', 'g', 93, 1.1, 20, 0.2, 120],
  ['quark', 'Magerquark', 'g', 67, 12, 4, 0.2, 250],
  ['whey', 'Whey-Protein (Pulver)', 'g', 380, 75, 8, 6, 30],
  ['oliveoil', 'Olivenöl', 'ml', 820, 0, 0, 91, 10],
  ['bread', 'Vollkornbrot', 'g', 220, 7.5, 38, 1.5, 50],
  ['pb', 'Erdnussbutter', 'g', 610, 25, 12, 50, 15],
  ['potato', 'Kartoffeln', 'g', 72, 2, 15, 0.1, 0],
  ['beef5', 'Rinderhack 5 % Fett', 'g', 121, 21, 0, 4, 0],
  ['pasta', 'Nudeln (roh)', 'g', 355, 12.5, 71, 1.6, 0],
  ['skyr', 'Skyr natur', 'g', 63, 11, 4, 0.2, 0],
  ['apple', 'Apfel', 'g', 54, 0.3, 12, 0.4, 150]
].reduce((m, [id, name, unit, kcal, p, c, f, serving]) => (m['base-' + id] = { id: 'base-' + id, name, unit, kcal, p, c, f, serving, base: true }, m), {});

/* ---------- state + storage ---------- */
const S = { settings: null, workouts: {}, foods: {}, meals: {}, days: {}, runs: {} };
let draft = LS.get('ht-draft');
let appMode = LS.get('ht-mode') === 'local' ? 'local' : 'cloud';
let user = null, ready = false, loadError = '';

const Store = {
  mode: 'local', uid: null,
  reset() { S.settings = null; for (const k of ['workouts', 'foods', 'meals', 'days', 'runs']) S[k] = {}; },
  async initCloud(uid) {
    this.reset(); this.mode = 'cloud'; this.uid = uid;
    const base = doc(fdb, 'users', uid);
    const [prof, w, f, m, d, rn] = await Promise.all([
      getDoc(base),
      getDocs(query(collection(base, 'workouts'), orderBy('date', 'desc'), limit(500))),
      getDocs(collection(base, 'foods')),
      getDocs(collection(base, 'meals')),
      getDocs(query(collection(base, 'days'), orderBy('date', 'desc'), limit(200))),
      getDocs(query(collection(base, 'runs'), orderBy('date', 'desc'), limit(1000)))
    ]);
    S.settings = prof.exists() && prof.data().settings ? clone(prof.data().settings) : null;
    for (const [coll, snap] of [['workouts', w], ['foods', f], ['meals', m], ['days', d], ['runs', rn]])
      snap.forEach(x => { S[coll][x.id] = x.data(); });
    if (!S.settings) { S.settings = DEFAULT_SETTINGS(); this.saveSettings(); }
    else if (migrateSettings()) this.saveSettings();
  },
  initLocal() {
    this.reset(); this.mode = 'local'; this.uid = null;
    const L = LS.get('ht-data') || {};
    S.settings = L.settings || DEFAULT_SETTINGS(); migrateSettings();
    for (const k of ['workouts', 'foods', 'meals', 'days', 'runs']) S[k] = L[k] || {};
    this.saveLocal();
  },
  saveLocal() { LS.set('ht-data', S); },
  fail(e) { console.error(e); toast(e && e.code === 'permission-denied' ? 'Kein Zugriff auf die Datenbank. Sind die Firestore-Regeln eingetragen?' : 'Speichern fehlgeschlagen. Bitte nochmal versuchen.'); },
  put(coll, id, data) {
    S[coll][id] = data;
    if (this.mode === 'cloud') setDoc(doc(fdb, 'users', this.uid, coll, id), clone(data)).catch(e => this.fail(e));
    else this.saveLocal();
  },
  del(coll, id) {
    delete S[coll][id];
    if (this.mode === 'cloud') deleteDoc(doc(fdb, 'users', this.uid, coll, id)).catch(e => this.fail(e));
    else this.saveLocal();
  },
  saveSettings() {
    if (this.mode === 'cloud') setDoc(doc(fdb, 'users', this.uid), { settings: clone(S.settings) }).catch(e => this.fail(e));
    else this.saveLocal();
  }
};
const saveDraft = () => draft ? LS.set('ht-draft', draft) : LS.del('ht-draft');

/* ---------- progression ---------- */
const workW = sets => Math.max(0, ...sets.map(s => num(s.w)));
const topSets = sets => { const w = workW(sets); return sets.filter(s => num(s.w) === w); };
const e1rm = (w, r) => w * (1 + r / 30);
const roundTo = (x, inc) => r2(Math.max(0, Math.round(x / inc) * inc));
function exHistory(exId) {
  return Object.values(S.workouts)
    .filter(w => (w.exercises || []).some(e => e.exId === exId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(w => ({ date: w.date, ...w.exercises.find(e => e.exId === exId) }))
    .filter(e => e.sets && e.sets.length);
}
function suggest(ex) {
  const h = exHistory(ex.id);
  const fill = n => Array(ex.sets).fill(n);
  if (!h.length) return { kind: 'new', w: null, targets: fill(ex.min), label: 'Neu',
    text: `Startgewicht wählen, mit dem ${ex.min}–${ex.min + 2} saubere Wiederholungen gehen und noch 1–2 im Tank sind.` };
  const last = h[0], w = workW(last.sets), reps = topSets(last.sets).map(s => num(s.r));
  const lastTxt = `${fmt(w, 2)} kg × ${reps.join(' / ')}`;
  const below = e => topSets(e.sets).some(s => num(s.r) < ex.min);
  if (reps.length >= ex.sets && reps.every(r => r >= ex.max)) {
    const jump = last.feel === 'leicht' ? ex.inc * 2 : ex.inc;
    return { kind: 'up', w: r2(w + jump), targets: fill(ex.min), label: `+${fmt(jump, 2)} kg`,
      text: `Letztes Mal ${lastTxt}: Obergrenze von ${ex.max} in allen Sätzen geschafft${last.feel === 'leicht' ? ' und es war leicht' : ''}. Gewicht rauf, wieder bei ${ex.min} Wdh. ansetzen.` };
  }
  if (reps.some(r => r < ex.min)) {
    if (h[1] && below(h[1]) && workW(h[1].sets) >= w) {
      const nw = roundTo(w * 0.9, ex.inc);
      return { kind: 'down', w: nw, targets: fill(Math.min(ex.max, ex.min + 2)), label: '−10 %',
        text: `Zweimal in Folge unter ${ex.min} Wdh. Auf ${fmt(nw, 2)} kg runter und sauber wieder hocharbeiten.` };
    }
    return { kind: 'hold', w, targets: fill(ex.min), label: 'Halten',
      text: `Letztes Mal ${lastTxt}, also unter ${ex.min}. Gewicht halten und nochmal angreifen.` };
  }
  const targets = Array.from({ length: ex.sets }, (_, i) => Math.min(ex.max, (reps[i] ?? reps[reps.length - 1] ?? ex.min) + 1));
  return { kind: 'hold', w, targets, label: '+1 Wdh.',
    text: `Letztes Mal ${lastTxt}. Gewicht halten, pro Satz eine Wiederholung mehr bis ${ex.max}.` };
}

/* ---------- routing ---------- */
const TABS = ['training', 'laufen', 'essen', 'verlauf', 'plan'];
const tab = () => { const h = location.hash.slice(1); return TABS.includes(h) ? h : 'training'; };
function render() {
  document.body.classList.toggle('noauth', !ready);
  const v = $('#view');
  if (!ready) { v.innerHTML = viewLogin(); $('#ctx').textContent = ''; return; }
  const t = tab();
  document.querySelectorAll('nav.tabs a').forEach(a => a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  v.innerHTML = t === 'training' ? viewTraining() : t === 'laufen' ? viewRuns() : t === 'essen' ? viewFood() : t === 'verlauf' ? viewHistory() : viewPlan();
  $('#ctx').textContent = Store.mode === 'cloud' ? '' : 'Nur auf diesem Gerät';
  if (t === 'verlauf') drawExChart();
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ---------- login ---------- */
let loginBusy = false;
function viewLogin() {
  return `<section class="login card">
    <div class="eyebrow">Willkommen</div>
    <h1>GymLog</h1>
    <p style="margin:0" class="muted">Melde dich an, damit Training und Ernährung auf Handy und PC gleich sind und Erinnerungen ankommen.</p>
    ${loadError ? `<div class="note err">${esc(loadError)}</div>` : ''}
    ${user ? `<p class="small" style="margin:0">Angemeldet als <b>${esc(user.email || user.displayName || '')}</b>.</p>
      <div class="row"><button class="btn primary grow" data-act="retry-load">Nochmal versuchen</button><button class="btn grow" data-act="logout">Abmelden</button></div>` : ''}
    <button class="btn block" data-act="login-google" ${loginBusy ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Mit Google anmelden</button>
    ${isIOS() && isStandalone() ? '<p class="small muted" style="margin:-4px 0 0">Auf dem iPhone klappt in der Homescreen-App die Anmeldung mit E-Mail zuverlässiger.</p>' : ''}
    <div class="divider">oder mit E-Mail</div>
    <label class="f"><span>E-Mail</span><input id="li-mail" type="email" autocomplete="email" inputmode="email"></label>
    <label class="f"><span>Passwort</span><input id="li-pass" type="password" autocomplete="current-password"></label>
    <div class="row"><button class="btn primary grow" data-act="login-mail" ${loginBusy ? 'disabled' : ''}>Anmelden</button><button class="btn grow" data-act="signup-mail" ${loginBusy ? 'disabled' : ''}>Konto erstellen</button></div>
    <button class="btn ghost" data-act="reset-pass">Passwort vergessen?</button>
    <div class="divider">ohne Konto</div>
    <button class="btn ghost" data-act="local-mode">Nur auf diesem Gerät nutzen (ohne Sync und Erinnerungen)</button>
  </section>`;
}
const AUTH_ERR = {
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.',
  'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.',
  'auth/user-not-found': 'Zu dieser E-Mail gibt es kein Konto. Tippe auf „Konto erstellen“.',
  'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto. Tippe auf „Anmelden“.',
  'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.',
  'auth/invalid-email': 'Diese E-Mail-Adresse ist ungültig.',
  'auth/operation-not-allowed': 'Diese Anmeldeart ist in Firebase noch nicht eingeschaltet (Authentication → Anmeldemethode).',
  'auth/unauthorized-domain': 'Diese Adresse ist in Firebase nicht freigegeben (Authentication → Einstellungen → Autorisierte Domains).',
  'auth/popup-blocked': 'Das Anmeldefenster wurde blockiert. Erlaube Pop-ups oder nimm die E-Mail-Anmeldung.',
  'auth/popup-closed-by-user': 'Anmeldung abgebrochen.',
  'auth/network-request-failed': 'Keine Internetverbindung.',
  'auth/too-many-requests': 'Zu viele Versuche. Warte kurz und probier es nochmal.'
};
async function doAuth(fn) {
  loadError = ''; loginBusy = true; render();
  try { await fn(); }
  catch (e) { loadError = AUTH_ERR[e && e.code] || ('Anmeldung fehlgeschlagen' + (e && e.code ? ` (${e.code})` : '') + '.'); }
  loginBusy = false; if (!ready) render();
}

/* ---------- Training view ---------- */
const planDay = id => S.settings.plan.find(d => d.id === id) || S.settings.plan[0];
function weekCount() {
  const now = new Date(); const day = (now.getDay() + 6) % 7;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  return Object.values(S.workouts).filter(w => new Date(w.date) >= mon).length;
}
let chosenDay = null;
function viewTraining() {
  if (draft) return viewWorkout();
  const day = planDay(chosenDay || S.settings.nextDay);
  const wc = weekCount();
  const target = perWeek();
  const lastW = Object.values(S.workouts).sort((a, b) => b.date.localeCompare(a.date))[0];
  return `
  <section class="card hero-next">
    <div class="eyebrow">Nächstes Training</div>
    <h2>${esc(day.name)}${day.focus ? ' · ' + esc(day.focus) : ''}</h2>
    <div class="row small"><span>${day.exercises.length} Übungen · ${day.exercises.reduce((a, e) => a + num(e.sets), 0)} Arbeitssätze · ca. 70 Min.</span></div>
    <div><div class="row between small" style="margin-bottom:6px"><span>Diese Woche</span><b class="num">${wc} / ${target}</b></div>
      <div class="week">${Array.from({ length: target }, (_, i) => `<i class="${i < wc ? 'on' : ''}"></i>`).join('')}</div></div>
    <button class="btn big block" data-act="start" ${day.exercises.length ? '' : 'disabled'}>Training starten</button>
  </section>
  <section class="card">
    <div class="row between"><h3 style="font-size:20px">Heute dran</h3>
      <div class="seg" role="group" aria-label="Trainingstag wählen">${S.settings.plan.map(d => `<button data-act="pick-day" data-id="${esc(d.id)}" aria-pressed="${d.id === day.id}">${esc(d.id)}</button>`).join('')}</div></div>
    <ul class="plist">${day.exercises.map(ex => { const s = suggest(ex); return `
      <li><div class="grow"><div class="nm">${esc(ex.name)}</div>
        <div class="small muted num">${ex.sets} × ${ex.min}–${ex.max}${s.w != null ? ` · ${fmt(s.w, 2)} kg` : ''}</div></div>
        <span class="chip ${s.kind}">${esc(s.label)}</span></li>`; }).join('')}</ul>
  </section>
  <section class="card">
    <div class="eyebrow">So entscheidet die App</div>
    <p style="margin:0" class="small">Jede Übung hat einen Wiederholungsbereich. Schaffst du in <b>allen</b> Sätzen die Obergrenze, geht das Gewicht hoch (<span class="chip up">+kg</span>). Sonst bleibt es und du jagst eine Wiederholung mehr (<span class="chip hold">+1 Wdh.</span>). Fällst du zweimal in Folge unter die Untergrenze, geht es 10 % runter (<span class="chip down">−10 %</span>). War es „leicht“, springt das Gewicht doppelt.</p>
    ${lastW ? `<p class="small muted" style="margin:0">Letztes Training: ${esc(lastW.dayName)} am ${dateLabel(lastW.date.slice(0, 10))}.</p>` : ''}
  </section>`;
}
let wakeLock = null;
async function keepAwake() { try { if (draft && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
function startWorkout() {
  const day = planDay(chosenDay || S.settings.nextDay);
  draft = { id: rid(), dayId: day.id, dayName: day.name, start: Date.now(),
    exercises: day.exercises.map(ex => { const s = suggest(ex);
      return { exId: ex.id, name: ex.name, cfg: { sets: ex.sets, min: ex.min, max: ex.max, inc: ex.inc, rest: ex.rest }, sugg: s, feel: null,
        sets: Array.from({ length: ex.sets }, (_, i) => ({ w: s.w != null ? String(s.w).replace('.', ',') : '', r: '', t: s.targets[i] ?? ex.min, done: false })) }; }) };
  saveDraft(); chosenDay = null; keepAwake(); render(); scrollTo(0, 0);
}
function lastText(exId) {
  const h = exHistory(exId)[0]; if (!h) return 'noch kein Eintrag';
  return dateLabel(h.date.slice(0, 10)) + ': ' + h.sets.map(s => `${fmt(num(s.w), 2)}×${num(s.r)}`).join(', ');
}
let confirmFinish = false, confirmDiscard = false;
function viewWorkout() {
  const doneSets = draft.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  const total = draft.exercises.reduce((a, e) => a + e.sets.length, 0);
  return `
  <section class="card">
    <div class="wo-bar"><h2>${esc(draft.dayName)}</h2><span class="muted small num">${doneSets}/${total} Sätze</span><span class="clock" id="elapsed">${mmss((Date.now() - draft.start) / 1000)}</span></div>
    <div class="bar"><i style="width:${total ? doneSets / total * 100 : 0}%"></i></div>
  </section>
  ${draft.exercises.map((e, i) => `
  <section class="card ex">
    <div class="ex-head"><h3>${esc(e.name)}</h3>${hasGuide(e.exId) ? `<button class="iconbtn sm" data-act="ex-guide" data-id="${esc(e.exId)}" aria-label="So geht's: ${esc(e.name)}" title="So geht's">?</button>` : ''}<span class="chip ${e.sugg.kind}">${esc(e.sugg.label)}</span></div>
    <p class="ex-why">${esc(e.sugg.text)}</p>
    <div class="ex-meta num">${e.cfg.sets} × ${e.cfg.min}–${e.cfg.max} · Pause ${mmss(e.cfg.rest)} · ${esc(lastText(e.exId))}</div>
    <table class="sets"><thead><tr><th>Satz</th><th>kg</th><th>Wdh.</th><th></th></tr></thead><tbody>
    ${e.sets.map((s, j) => `<tr class="${s.done ? 'done' : ''}"><td>${j + 1}</td>
      <td><input id="w-${i}-${j}" data-ex="${i}" data-set="${j}" data-f="w" inputmode="decimal" value="${esc(s.w)}" placeholder="kg" aria-label="Gewicht Satz ${j + 1}"></td>
      <td><input id="r-${i}-${j}" data-ex="${i}" data-set="${j}" data-f="r" inputmode="numeric" value="${esc(s.r)}" placeholder="${s.t}" aria-label="Wiederholungen Satz ${j + 1}"></td>
      <td><button class="check" data-act="check" data-ex="${i}" data-set="${j}" aria-label="Satz ${j + 1} erledigt">${ICON_CHECK}</button></td></tr>`).join('')}
    </tbody></table>
    <div class="row between">
      <div class="feel" role="group" aria-label="Gefühl"><span class="small muted">Gefühl:</span>
        ${['leicht', 'passt', 'hart'].map(f => `<button data-act="feel" data-ex="${i}" data-v="${f}" aria-pressed="${e.feel === f}">${f}</button>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-act="add-set" data-ex="${i}">+ Satz</button>${e.sets.length > 1 ? `<button class="btn ghost" data-act="rm-set" data-ex="${i}">− Satz</button>` : ''}</div>
    </div>
  </section>`).join('')}
  <section class="card" id="finishBox">
    ${confirmFinish ? `<p style="margin:0">${doneSets ? `Training mit ${doneSets} Sätzen speichern?` : 'Noch kein Satz abgehakt. Ohne Sätze wird nichts gespeichert.'}</p>
      <div class="row"><button class="btn primary grow" data-act="finish-yes" ${doneSets ? '' : 'disabled'}>Speichern</button><button class="btn grow" data-act="finish-no">Weiter trainieren</button></div>`
    : confirmDiscard ? `<p style="margin:0">Training verwerfen? Die Einträge von heute gehen verloren.</p>
      <div class="row"><button class="btn danger grow" data-act="discard-yes">Verwerfen</button><button class="btn grow" data-act="finish-no">Zurück</button></div>`
    : `<button class="btn primary big block" data-act="finish">Training beenden</button><button class="btn ghost" data-act="discard">Training verwerfen</button>`}
  </section>`;
}
function finishWorkout() {
  const exs = draft.exercises.map(e => ({ exId: e.exId, name: e.name, feel: e.feel,
    sets: e.sets.filter(s => s.done).map(s => ({ w: num(s.w), r: num(s.r) })) })).filter(e => e.sets.length);
  if (!exs.length) return;
  const prs = [];
  for (const e of exs) {
    const before = Math.max(0, ...exHistory(e.exId).flatMap(h => h.sets.map(s => e1rm(num(s.w), num(s.r)))));
    const now = Math.max(...e.sets.map(s => e1rm(s.w, s.r)));
    if (before > 0 && now > before + 0.01) prs.push(e.name);
  }
  const volume = exs.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
  const d = new Date(draft.start);
  const w = { id: draft.id, date: dkey(d) + 'T' + z2(d.getHours()) + ':' + z2(d.getMinutes()), dayId: draft.dayId, dayName: draft.dayName,
    durationMin: Math.round((Date.now() - draft.start) / 60000), volume: Math.round(volume), exercises: exs };
  Store.put('workouts', w.id, w);
  const plan = S.settings.plan; const idx = plan.findIndex(p => p.id === draft.dayId);
  S.settings.nextDay = plan[(idx + 1) % plan.length].id; Store.saveSettings();
  draft = null; saveDraft(); confirmFinish = false; stopRest();
  try { wakeLock && wakeLock.release(); } catch {}
  render(); scrollTo(0, 0);
  openSheet(() => `<div class="sheet-head"><h2>Stark. Gespeichert.</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    <div class="stats"><div class="stat"><b>${w.durationMin}</b><span class="small muted">Minuten</span></div>
    <div class="stat"><b>${exs.reduce((a, e) => a + e.sets.length, 0)}</b><span class="small muted">Sätze</span></div>
    <div class="stat"><b>${fmt(w.volume / 1000, 1)} t</b><span class="small muted">Volumen</span></div></div>
    ${prs.length ? `<div class="note"><b>Neue Bestleistung (geschätztes 1RM):</b> ${prs.map(esc).join(', ')}</div>` : ''}
    <p class="muted small" style="margin:0">Nächstes Mal: ${esc(planDay(S.settings.nextDay).name)}. Die Gewichte dafür sind schon berechnet.</p>
    <button class="btn primary block" data-act="sheet-close">Fertig</button>`);
}

/* ---------- rest timer ---------- */
let rest = null, actx = null;
function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach(t => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.2, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + 0.2); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.22); });
  } catch {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
}
function startRest(sec) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch {} rest = { end: Date.now() + sec * 1000, total: sec, rang: false }; tickRest(); }
function stopRest() { rest = null; $('#timerbar').hidden = true; }
function tickRest() {
  const tb = $('#timerbar'); if (!tb) return; if (!rest) { tb.hidden = true; return; }
  const left = (rest.end - Date.now()) / 1000;
  if (left <= 0 && !rest.rang) { rest.rang = true; beep(); setTimeout(() => { if (rest && rest.rang) stopRest(); }, 4000); }
  tb.hidden = false;
  if (!tb.firstChild) tb.innerHTML = `<div class="inner"><span class="t" id="restT"></span><span class="grow small" id="restL"></span><button data-act="rest-add">+15 s</button><button data-act="rest-skip">Weiter</button><i class="prog" id="restP"></i></div>`;
  $('#restT').textContent = left > 0 ? mmss(left) : '0:00';
  $('#restL').textContent = left > 0 ? 'Pause' : 'Nächster Satz!';
  $('#restP').style.width = Math.max(0, Math.min(100, (1 - left / rest.total) * 100)) + '%';
}
setInterval(() => { tickRest(); const el = $('#elapsed'); if (el && draft) el.textContent = mmss((Date.now() - draft.start) / 1000); }, 500);

/* ---------- Nutrition ---------- */
const SLOTS = [['fruehstueck', 'Frühstück'], ['mittag', 'Mittagessen'], ['abend', 'Abendessen'], ['snacks', 'Snacks']];
let foodDate = dkey();
const allFoods = () => ({ ...BASE_FOODS, ...S.foods });
const dayDoc = k => S.days[k] || { date: k, entries: [] };
const sumEntries = es => es.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), f: a.f + (e.f || 0) }), { kcal: 0, p: 0, c: 0, f: 0 });
const amtLabel = e => e.unit === 'portion' ? `${fmt(e.qty, 2)} Portion${e.qty === 1 ? '' : 'en'}` : `${fmt(e.qty, 2)} ${e.unit}`;
/* activity: calories burned by sport and steps, added on top of the base goal (which is calculated without sport) */
const ACT_SHARE = [[1, 'Voll anrechnen'], [0.5, 'Zur Hälfte anrechnen'], [0, 'Nicht anrechnen']];
const actShare = () => S.settings.actShare ?? 1;
const bodyKg = () => num(S.settings.body && S.settings.body.weight) || 75;
function activityOf(k) {
  const kg = bodyKg(), d = dayDoc(k);
  const wos = Object.values(S.workouts).filter(w => (w.date || '').slice(0, 10) === k);
  const runs = Object.values(S.runs || {}).filter(r => r.date === k);
  const woKcal = w => Math.round(3.5 * kg * Math.min(120, w.durationMin || 60) / 60);   // strength training, ~3.5 MET above resting
  const runKm = runs.reduce((a, r) => a + (r.km || 0), 0);
  const train = wos.reduce((a, w) => a + woKcal(w), 0);
  const run = Math.round(kg * runKm);                                                      // ~1 kcal per kg per km
  const steps = Math.round(Math.max(0, num(d.steps) - runKm * 1250) * kg * 0.0004);         // ~320 kcal per 10.000 steps at 80 kg, steps of the run not twice
  const extra = Math.round(num(d.extra));
  const raw = train + run + steps + extra;
  return { wos, runs, woKcal, train, run, steps, extra, raw, total: Math.round(raw * actShare()) };
}
function activityCard(A, d) {
  const share = actShare(), rows = [];
  A.wos.forEach(w => rows.push([`Training · ${esc(w.dayName || '')}`, `${w.durationMin || '?'} Min`, A.woKcal(w)]));
  A.runs.forEach(r => rows.push(['Laufen', `${fmt(r.km, 2)} km · ${durStr(r.sec)}`, Math.round(bodyKg() * r.km)]));
  if (num(d.steps)) rows.push(['Schritte', `${fmt(num(d.steps))} Schritte${A.runs.length ? ' (ohne Lauf)' : ''}`, A.steps]);
  if (A.extra) rows.push([esc(d.extraNote || 'Sonstiges'), 'eigene Angabe', A.extra]);
  return `<section class="card">
    <div class="slot-head"><h3>Bewegung</h3><span class="muted num small">${share ? `+${fmt(A.total)} kcal` : 'nicht angerechnet'}</span></div>
    ${rows.length ? `<ul class="entries">${rows.map(([n, s, k]) => `<li data-act="act-edit"><div class="grow"><div class="nm">${n}</div><div class="small muted">${s}</div></div><span class="kc">+${fmt(k)}</span></li>`).join('')}</ul>` : `<p class="small muted" style="margin:0">Training und Läufe von diesem Tag zählen automatisch. Schritte trägst du hier ein.</p>`}
    ${share === 0.5 && A.raw ? `<p class="small muted" style="margin:0">Zur Hälfte angerechnet: ${fmt(A.raw)} kcal verbrannt, ${fmt(A.total)} kcal mehr Budget.</p>` : ''}
    <div class="row"><button class="btn grow" data-act="act-edit">${num(d.steps) || A.extra ? 'Schritte & Sonstiges ändern' : '+ Schritte & Sonstiges'}</button></div>
  </section>`;
}
function sheetActivity() {
  const d = dayDoc(foodDate);
  return `<div class="sheet-head"><h2>Bewegung · ${dateLabel(foodDate)}</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    <label class="f"><span>Schritte (aus der Handy-Gesundheits-App)</span><input id="act-steps" inputmode="numeric" placeholder="z. B. 9500" value="${num(d.steps) || ''}"></label>
    <div class="grid2"><label class="f"><span>Sonstiges, z. B. Radfahren</span><input id="act-note" placeholder="Aktivität" value="${esc(d.extraNote || '')}"></label>
    <label class="f"><span>kcal verbrannt</span><input id="act-extra" inputmode="numeric" placeholder="0" value="${num(d.extra) || ''}"></label></div>
    <p class="small muted" style="margin:0">Training und Läufe zählen automatisch, die musst du hier nicht eintragen. Schritte während eines Laufs werden nicht doppelt gezählt.</p>
    <button class="btn primary big block" data-act="act-save">Speichern</button>`;
}
function viewFood() {
  const g = S.settings.goals, d = dayDoc(foodDate), t = sumEntries(d.entries);
  const A = activityOf(foodDate), budget = g.kcal + A.total;
  const left = budget - t.kcal;
  const mb = (lab, v, goal) => { const pct = goal ? v / goal * 100 : 0; return `<div class="macro"><div class="lab"><span>${lab}</span><b>${fmt(v)} / ${fmt(goal)} g</b></div><div class="bar ${pct > 110 ? 'over' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div></div>`; };
  return `
  <div class="daynav"><button class="iconbtn" data-act="day-prev" aria-label="Vorheriger Tag">‹</button><h2>${dateLabel(foodDate)}</h2><button class="iconbtn" data-act="day-next" aria-label="Nächster Tag" ${foodDate >= dkey() ? 'disabled' : ''}>›</button></div>
  <section class="card">
    <div class="row between"><div class="kcal-big"><b>${fmt(Math.abs(left))}</b><span class="muted">kcal ${left >= 0 ? 'übrig' : 'drüber'}</span></div><button class="btn ghost" data-act="goals">Ziele</button></div>
    <div><div class="row between small" style="margin-bottom:6px"><span class="num">${fmt(t.kcal)} gegessen</span><span class="muted num">Ziel ${fmt(g.kcal)}${A.total ? ` + ${fmt(A.total)} Bewegung` : ''} kcal</span></div>
    <div class="bar ${t.kcal > budget * 1.1 ? 'over' : ''}"><i style="width:${Math.min(100, budget ? t.kcal / budget * 100 : 0)}%"></i></div></div>
    <div class="macros">${mb('Eiweiß', t.p, g.p)}${mb('Kohlenh.', t.c, g.c)}${mb('Fett', t.f, g.f)}</div>
  </section>
  ${S.settings.actV ? '' : `<section class="card"><div class="eyebrow">Neu: Bewegung zählt mit</div>
    <p style="margin:0">Training, Läufe und Schritte erhöhen jetzt dein Tagesbudget. Damit nichts doppelt zählt, sollte dein Ziel <b>ohne Sport</b> berechnet sein. Rechne es einmal neu aus.</p>
    <div class="row"><button class="btn primary grow" data-act="goals">Ziel neu berechnen</button><button class="btn ghost" data-act="act-v-ok">Passt so</button></div></section>`}
  ${activityCard(A, d)}
  ${SLOTS.map(([id, name]) => { const es = d.entries.filter(e => e.slot === id); const s = sumEntries(es); return `
  <section class="card">
    <div class="slot-head"><h3>${name}</h3><span class="muted num small">${fmt(s.kcal)} kcal · ${fmt(s.p)} g P</span></div>
    ${es.length ? `<ul class="entries">${es.map(e => `<li data-act="entry" data-id="${esc(e.id)}"><div class="grow"><div class="nm">${esc(e.name)}</div><div class="small muted">${esc(amtLabel(e))} · P ${fmt(e.p)} · K ${fmt(e.c)} · F ${fmt(e.f)}</div></div><span class="kc">${fmt(e.kcal)}</span></li>`).join('')}</ul>` : ''}
    <div class="row"><button class="btn grow" data-act="add-food" data-slot="${id}">+ Hinzufügen</button><button class="btn" data-act="scan-food" data-slot="${id}" aria-label="Barcode scannen"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M16 8v8"/></svg></button>${es.length ? `<button class="btn ghost" data-act="slot-to-meal" data-slot="${id}">Als Mahlzeit</button>` : ''}</div>
  </section>`; }).join('')}
  <section class="card">
    <div class="eyebrow">Letzte 7 Tage</div>
    ${weekKcalChart()}
  </section>`;
}
function weekKcalChart() {
  const g = S.settings.goals.kcal, W = 600, H = 170, pad = 28, bw = 46;
  const days = Array.from({ length: 7 }, (_, i) => dkey(new Date(parseKey(foodDate).getTime() - (6 - i) * 864e5 + 3600e3)));
  const vals = days.map(k => sumEntries(dayDoc(k).entries).kcal), budgets = days.map(k => g + activityOf(k).total);
  const max = Math.max(g * 1.2, ...vals, ...budgets) || 1;
  const y = v => H - pad - (v / max) * (H - pad - 14);
  const step = (W - 40) / 7;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalorien der letzten 7 Tage">
    <line class="goal" x1="20" x2="${W - 10}" y1="${y(g)}" y2="${y(g)}"/><text x="${W - 10}" y="${y(g) - 5}" text-anchor="end">Ziel ${fmt(g)}</text>
    ${vals.map((v, i) => { const x = 30 + i * step + (step - bw) / 2, bg = budgets[i]; return `<rect class="b ${v > bg * 1.1 ? 'over' : ''}" x="${x}" y="${y(v)}" width="${bw}" height="${Math.max(0, H - pad - y(v))}" rx="5"/>
      ${bg > g ? `<line class="goal" x1="${x - 4}" x2="${x + bw + 4}" y1="${y(bg)}" y2="${y(bg)}" style="stroke-dasharray:none;opacity:.8"/>` : ''}
      <text x="${x + bw / 2}" y="${H - 9}" text-anchor="middle">${DAYS_DE[parseKey(days[i]).getDay()]}</text>
      ${v ? `<text x="${x + bw / 2}" y="${y(v) - 5}" text-anchor="middle">${fmt(v)}</text>` : ''}`; }).join('')}
  </svg>`;
}

/* ---------- Open Food Facts ---------- */
const OFF_FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,quantity';
function offToFood(p, code, allowPartial = false) {
  const n = p.nutriments || {};
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n['energy_100g'] != null) kcal = n['energy_100g'] / 4.184;
  const complete = kcal != null && isFinite(+kcal) && n.proteins_100g != null && n.carbohydrates_100g != null && n.fat_100g != null;
  if (!complete && !allowPartial) return null;
  code = code || p.code || '';
  const q = String(p.quantity || '').toLowerCase();
  const name = String(p.product_name_de || p.product_name || '').trim().slice(0, 80);
  const val = x => x == null || !isFinite(+x) ? (complete ? 0 : '') : r2(+x);
  return { id: 'off-' + String(code || rid()).replace(/[^0-9a-z]/gi, ''), name: name || (complete ? 'Unbekanntes Produkt' : ''),
    brand: String(p.brands || '').split(',')[0].trim().slice(0, 40), unit: /\d\s*(ml|cl|l)\b/.test(q) ? 'ml' : 'g',
    kcal: val(kcal), p: val(n.proteins_100g), c: val(n.carbohydrates_100g), f: val(n.fat_100g),
    serving: r2(+p.serving_quantity || 0), barcode: normCode(code), src: 'off', incomplete: !complete };
}
async function offLookup(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('off ' + r.status);
  const j = await r.json();
  return j.status === 1 && j.product ? offToFood(j.product, code, true) : null;
}
async function offSearch(q) {
  const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de,en&page_size=24&fields=${OFF_FIELDS}`);
  if (!r.ok) throw new Error('off ' + r.status);
  const j = await r.json();
  return (j.hits || []).map(p => offToFood(p)).filter(Boolean);
}

/* ---------- food sheet ---------- */
let pick = null;      // {target:'day'|'meal', slot, tab, q, food, qty, unit, entryId, nf, scanMsg, busy, online}
let mealDraft = null; // {id, name, items}
function openPicker(target, slot, tabName) {
  pick = { target, slot: slot || guessSlot(), tab: tabName || 'suchen', q: '', food: null, nf: null, scanMsg: '', online: null };
  openSheet(sheetPicker);
}
function guessSlot() { const h = new Date().getHours(); return h < 11 ? 'fruehstueck' : h < 15 ? 'mittag' : h < 21 ? 'abend' : 'snacks'; }
function recentFoodIds() {
  const seen = new Map();
  Object.values(S.days).sort((a, b) => b.date.localeCompare(a.date)).forEach(d => d.entries.forEach(e => { if (e.foodId && !seen.has(e.foodId)) seen.set(e.foodId, 1); }));
  return [...seen.keys()];
}
function foodList(q) {
  const all = allFoods(); q = q.trim().toLowerCase();
  let list = Object.values(all);
  if (q) list = list.filter(f => (f.name + ' ' + (f.brand || '') + ' ' + (f.barcode || '')).toLowerCase().includes(q));
  const rec = recentFoodIds(); const rank = f => { const i = rec.indexOf(f.id); return i < 0 ? 1e6 + (f.base ? 1 : 0) : i; };
  list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'de'));
  return list.slice(0, 60);
}
const per100 = f => `pro 100 ${f.unit}: ${fmt(f.kcal)} kcal · P ${fmt(f.p, 1)} · K ${fmt(f.c, 1)} · F ${fmt(f.f, 1)}`;
const foodLi = (f, act = 'pick-food') => `<li data-act="${act}" data-id="${esc(f.id)}"><div class="grow"><div class="nm">${esc(f.name)}${f.brand ? ` <span class="muted">· ${esc(f.brand)}</span>` : ''}</div><div class="meta">${esc(per100(f))}</div></div>${f.base ? '<span class="chip new">Richtwert</span>' : f.barcode ? '<span class="chip acc">Barcode</span>' : ''}</li>`;
function foodRows(q) {
  const list = foodList(q);
  let html = list.length ? `<ul class="flist">${list.map(f => foodLi(f)).join('')}</ul>` : `<p class="empty">In deinen Lebensmitteln nichts gefunden.</p>`;
  if (q.trim().length >= 2) {
    if (pick.online && pick.online.q === q) {
      html += `<div class="eyebrow" style="margin-top:6px">Online (Open Food Facts)</div>` + (pick.online.busy ? '<p class="empty">Suche läuft …</p>'
        : pick.online.err ? `<p class="empty">${esc(pick.online.err)}</p>`
        : pick.online.list.length ? `<ul class="flist">${pick.online.list.map(f => foodLi(f, 'pick-online')).join('')}</ul>` : '<p class="empty">Online nichts gefunden. Lege das Produkt unter „Neu“ an.</p>');
    } else html += `<button class="btn block" data-act="online-search">„${esc(q.trim())}“ online suchen (Open Food Facts)</button>`;
  }
  return html;
}
async function runOnlineSearch() {
  const q = pick.q.trim(); if (q.length < 2) return;
  pick.online = { q: pick.q, busy: true, list: [] }; $('#foodRes').innerHTML = foodRows(pick.q);
  try { const list = await offSearch(q); if (pick && pick.online && pick.online.q === pick.q) pick.online = { q: pick.q, list }; }
  catch { if (pick) pick.online = { q: pick.q, list: [], err: 'Online-Suche gerade nicht erreichbar. Versuch es gleich nochmal.' }; }
  if (pick && $('#foodRes')) $('#foodRes').innerHTML = foodRows(pick.q);
}
function sheetPicker() {
  if (pick.food) return sheetAmount();
  if (pick.nf) return sheetNewFood();
  const title = pick.target === 'meal' ? 'Zur Mahlzeit' : 'Hinzufügen';
  const tabs = pick.target === 'meal' ? [['suchen', 'Suchen'], ['scan', 'Scannen'], ['neu', 'Neu']] : [['suchen', 'Suchen'], ['scan', 'Scannen'], ['schaetzen', 'Schätzen'], ['mahlzeiten', 'Gerichte'], ['neu', 'Neu']];
  let body = '';
  if (pick.tab === 'schaetzen') body = estimateBody();
  if (pick.tab === 'suchen') body = `<input id="foodQ" type="text" placeholder="Lebensmittel suchen …" value="${esc(pick.q)}" autocomplete="off" enterkeyhint="search"><div id="foodRes">${foodRows(pick.q)}</div>`;
  if (pick.tab === 'scan') body = `
    ${pick.busy ? `<div class="note">Suche Produkt ${esc(pick.busy)} …</div>` : `<div class="scanview"><video id="scanVideo" playsinline muted autoplay></video><div class="frame"></div><div class="hint">Barcode quer in den Rahmen, ca. 15–20 cm Abstand</div>
      <button class="torch" id="torchBtn" data-act="torch" aria-pressed="${torchOn}" aria-label="Taschenlampe" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8l-1 6H9z"/><path d="M9 8l1 14h4l1-14"/><path d="M12 12v3"/></svg></button></div>
      <p class="small muted" id="torchHint" style="margin:-6px 0 0" hidden>Taschenlampe: Dieser Browser erlaubt kein Licht beim Scannen (z. B. Safari auf dem iPhone). Bei schlechtem Licht hilft „Foto wählen“ mit Blitz.</p>`}
    ${pick.scanMsg ? `<div class="note warn">${esc(pick.scanMsg)}</div>` : ''}
    <div class="row"><input id="codeIn" type="text" inputmode="numeric" placeholder="… oder Barcode-Nummer eintippen" style="flex:1"><button class="btn" data-act="code-go">Suchen</button></div>
    <label class="btn ghost">Stattdessen ein Foto wählen<input type="file" id="scanFile" accept="image/*"></label>`;
  if (pick.tab === 'mahlzeiten') { const ms = Object.values(S.meals).sort((a, b) => a.name.localeCompare(b.name, 'de')); body = `
    ${ms.length ? `<ul class="flist">${ms.map(m => { const s = sumEntries(m.items); return `<li data-act="add-meal" data-id="${esc(m.id)}"><div class="grow"><div class="nm">${esc(m.name)}</div><div class="meta">${m.items.length} Zutaten · ${fmt(s.kcal)} kcal · P ${fmt(s.p)} g</div></div><button class="btn ghost" data-act="edit-meal" data-id="${esc(m.id)}">Bearbeiten</button></li>`; }).join('')}</ul>` : `<p class="empty">Noch keine Mahlzeiten. Bau dir eine aus Lebensmitteln, oder speichere eine Mahlzeit vom Tag mit „Als Mahlzeit“.</p>`}
    <button class="btn block" data-act="new-meal">+ Neue Mahlzeit bauen</button>`; }
  if (pick.tab === 'neu') { pick.nf = blankFood(); return sheetNewFood(); }
  return `<div class="sheet-head"><h2>${title}</h2><button class="iconbtn" data-act="${pick.target === 'meal' ? 'back-meal' : 'sheet-close'}" aria-label="Schließen">×</button></div>
    ${pick.target === 'day' ? `<div class="seg" role="group" aria-label="Mahlzeit">${SLOTS.map(([id, n]) => `<button data-act="slot" data-v="${id}" aria-pressed="${pick.slot === id}">${n.replace('essen', '')}</button>`).join('')}</div>` : ''}
    <div class="seg" role="tablist">${tabs.map(([id, n]) => `<button data-act="ptab" data-v="${id}" aria-pressed="${pick.tab === id}">${n}</button>`).join('')}</div>
    ${body}`;
}
function unitsFor(f) { const u = [[f.unit, f.unit]]; if (f.unit === 'ml') u.push(['l', 'l']); if (f.serving) u.push(['portion', `Portion (${fmt(f.serving)} ${f.unit})`]); return u; }
const baseAmt = (f, qty, unit) => unit === 'l' ? qty * 1000 : unit === 'portion' ? qty * (f.serving || 0) : qty;
const macrosFor = (f, base) => ({ kcal: r2(f.kcal * base / 100), p: r2(f.p * base / 100), c: r2(f.c * base / 100), f: r2(f.f * base / 100) });
function sheetAmount() {
  const f = pick.food;
  const m = macrosFor(f, baseAmt(f, num(pick.qty), pick.unit));
  const quick = f.unit === 'ml' ? [100, 200, 250, 330, 500] : [30, 50, 100, 150, 200, 250];
  const btn = pick.target === 'meal' ? 'Zur Mahlzeit' : pick.entryId ? 'Speichern' : 'Hinzufügen';
  return `<div class="sheet-head"><h2>${esc(f.name)}</h2><button class="iconbtn" data-act="amt-back" aria-label="Zurück">‹</button></div>
    <p class="small muted" style="margin:0">${f.brand ? esc(f.brand) + ' · ' : ''}${esc(per100(f))}${f.base ? ' · Richtwert' : f.src === 'off' ? ' · Open Food Facts' : ''}</p>
    <div class="grid2"><label class="f"><span>Menge</span><input id="amtQty" inputmode="decimal" value="${esc(pick.qty)}"></label>
      <label class="f"><span>Einheit</span><select id="amtUnit">${unitsFor(f).map(([v, n]) => `<option value="${v}" ${pick.unit === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
    <div class="qchips">${pick.unit === 'portion' ? [0.5, 1, 2, 3].map(q => `<button data-act="qty" data-v="${q}">${fmt(q, 1)}</button>`).join('') : pick.unit === 'l' ? [0.25, 0.5, 1, 1.5].map(q => `<button data-act="qty" data-v="${q}">${fmt(q, 2)} l</button>`).join('') : quick.map(q => `<button data-act="qty" data-v="${q}">${q} ${f.unit}</button>`).join('')}</div>
    <div class="preview" id="amtPrev">${previewHTML(m)}</div>
    ${pick.target === 'day' ? `<label class="f"><span>Mahlzeit</span><select id="amtSlot">${SLOTS.map(([id, n]) => `<option value="${id}" ${pick.slot === id ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
    <button class="btn primary big block" data-act="amt-save">${btn}</button>
    <div class="row">${pick.entryId ? `<button class="btn danger grow" data-act="entry-del">Eintrag löschen</button>` : ''}${!f.base ? `<button class="btn ghost" data-act="food-edit">Produkt bearbeiten</button>` : ''}</div>`;
}
const previewHTML = m => `<div><b>${fmt(m.kcal)}</b><span>kcal</span></div><div><b>${fmt(m.p, 1)}</b><span>Eiweiß</span></div><div><b>${fmt(m.c, 1)}</b><span>Kohlenh.</span></div><div><b>${fmt(m.f, 1)}</b><span>Fett</span></div>`;
function chooseFood(f, qty, unit) {
  pick.food = f; pick.unit = unit || (f.serving && f.unit === 'g' && f.serving <= 80 ? 'portion' : f.unit);
  pick.qty = qty != null ? String(qty).replace('.', ',') : (pick.unit === 'portion' ? '1' : '100');
  renderSheet();
}
function rememberFood(f) { if (!S.foods[f.id]) Store.put('foods', f.id, clone(f)); }
function saveAmount() {
  const f = pick.food, qty = num(pick.qty); if (qty <= 0) { toast('Bitte eine Menge eingeben.'); return; }
  if (!f.base && f.src === 'off') rememberFood(f);
  const base = baseAmt(f, qty, pick.unit);
  const item = { id: pick.entryId || rid(), foodId: f.id, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), qty, unit: pick.unit, base, ...macrosFor(f, base) };
  if (pick.target === 'meal') { mealDraft.items.push(item); pick = null; openSheet(sheetMeal); return; }
  const slot = ($('#amtSlot') || {}).value || pick.slot;
  const d = clone(dayDoc(foodDate)); item.slot = slot;
  const i = d.entries.findIndex(e => e.id === item.id);
  if (i >= 0) d.entries[i] = item; else d.entries.push(item);
  Store.put('days', foodDate, d);
  closeSheet(); render(); toast(`${f.name}: ${fmt(item.kcal)} kcal eingetragen`);
}

/* new / edit food */
const blankFood = (extra = {}) => ({ id: null, name: '', brand: '', unit: 'g', kcal: '', p: '', c: '', f: '', serving: '', barcode: '', ...extra });
function sheetNewFood() {
  const n = pick.nf;
  const inp = (k, lab, mode = 'decimal') => `<label class="f"><span>${lab}</span><input id="nf-${k}" data-nf="${k}" inputmode="${mode}" value="${esc(n[k])}"></label>`;
  return `<div class="sheet-head"><h2>${n.id ? 'Produkt bearbeiten' : 'Neues Produkt'}</h2><button class="iconbtn" data-act="nf-back" aria-label="Zurück">‹</button></div>
    ${n.hint ? `<div class="note">${esc(n.hint)}</div>` : ''}
    <label class="btn ${n.id ? '' : 'primary big'} block">${pick.reading ? 'Lese Nährwerte …' : '📷 Nährwerttabelle fotografieren'}<input type="file" id="labelFile" accept="image/*" capture="environment" ${pick.reading ? 'disabled' : ''}></label>
    ${pick.readErr ? `<div class="note err">${esc(pick.readErr)}</div>` : ''}
    <label class="f"><span>Name</span><input id="nf-name" data-nf="name" type="text" value="${esc(n.name)}" placeholder="z. B. Proteinpudding Schoko"></label>
    <div class="grid2"><label class="f"><span>Marke</span><input id="nf-brand" data-nf="brand" type="text" value="${esc(n.brand)}"></label>
      <label class="f"><span>Angaben pro</span><select id="nf-unit" data-nf="unit"><option value="g" ${n.unit === 'g' ? 'selected' : ''}>100 g</option><option value="ml" ${n.unit === 'ml' ? 'selected' : ''}>100 ml</option></select></label></div>
    <div class="grid4">${inp('kcal', 'kcal')}${inp('p', 'Eiweiß g')}${inp('c', 'Kohlenh. g')}${inp('f', 'Fett g')}</div>
    <div class="grid2">${inp('serving', 'Portion (g/ml, optional)')}${inp('barcode', 'Barcode (optional)', 'numeric')}</div>
    <button class="btn primary big block" data-act="nf-save">Speichern &amp; Menge wählen</button>
    ${n.id ? `<button class="btn danger" data-act="nf-del">Produkt löschen</button>` : ''}`;
}
function saveNewFood() {
  const n = pick.nf;
  if (!n.name.trim()) { toast('Bitte einen Namen eingeben.'); return; }
  if (String(n.kcal).trim() === '') { toast('Bitte mindestens die kcal eintragen.'); return; }
  const f = { id: n.id || 'f' + rid(), name: n.name.trim(), brand: n.brand.trim(), unit: n.unit, kcal: num(n.kcal), p: num(n.p), c: num(n.c), f: num(n.f), serving: num(n.serving) || 0, barcode: normCode(n.barcode) || '' };
  Store.put('foods', f.id, f);
  pick.nf = null; pick.readErr = ''; pick.tab = 'suchen'; chooseFood(f);
}

/* nutrition label photo → Gemini (Firebase AI Logic) */
// Direct REST call to the Firebase AI Logic proxy (Gemini Developer API). Tries each model until one answers with valid JSON.
async function aiJSON(parts, valid = () => true) {
  const body = JSON.stringify({ contents: [{ role: 'user', parts: parts.map(p => typeof p === 'string' ? { text: p } : p) }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
  let lastErr = null;
  const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': firebaseConfig.apiKey };
  if (appCheck) { try { headers['X-Firebase-AppCheck'] = (await Promise.race([getAppCheckToken(appCheck, false), new Promise((_, rej) => setTimeout(() => rej(new Error('App Check timeout')), 10000))])).token; } catch (e) { console.warn('App Check token', e); } }
  for (const m of AI_MODELS) {
    let r;
    try {
      r = await fetch(`https://firebasevertexai.googleapis.com/v1beta/projects/${firebaseConfig.projectId}/models/${m}:generateContent`, {
        method: 'POST', headers, body });
    } catch (e) { throw { kind: 'network', msg: String(e) }; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const emsg = (j.error && j.error.message) || String(r.status);
      lastErr = { kind: r.status === 429 ? 'quota' : r.status === 403 ? 'disabled' : /app check/i.test(emsg) ? 'appcheck' : 'api', status: r.status, msg: emsg };
      if (lastErr.kind === 'appcheck') break;
      console.warn('Gemini', m, lastErr.status, lastErr.msg);
      if (r.status === 403 && /SERVICE_DISABLED|has not been used|USER_PROJECT_DENIED/i.test(lastErr.msg)) break;
      continue;
    }
    try {
      const txt = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || '').join('');
      const res = JSON.parse(txt.replace(/^\s*```(json)?|```\s*$/g, '').trim());
      if (valid(res)) return res;
      lastErr = { kind: 'parse', msg: 'invalid shape' };
    } catch (e) { lastErr = { kind: 'parse', msg: String(e) }; }
  }
  throw lastErr || { kind: 'api', msg: 'no model' };
}
async function imageToBase64(file) {
  const img = await createImageBitmap(file);
  const sc = Math.min(1, 1600 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.85).split(',')[1];
}
const LABEL_PROMPT = `Du liest die Nährwerttabelle einer Lebensmittelverpackung (meist deutsch). Gib NUR JSON zurück:
{"name": string|null, "brand": string|null, "unit": "g"|"ml", "kcal": number|null, "protein": number|null, "carbs": number|null, "fat": number|null, "serving": number|null}
Regeln: Werte immer pro 100 g bzw. 100 ml (nicht pro Portion). kcal = Kilokalorien; steht nur kJ da, teile durch 4,184. carbs = Kohlenhydrate gesamt (nicht "davon Zucker"). fat = Fett gesamt (nicht "davon gesättigt"). protein = Eiweiß. unit = "ml" bei Getränken, wenn die Tabelle "pro 100 ml" sagt. serving = Portionsgröße in g/ml, falls angegeben. name/brand nur, wenn sie lesbar auf dem Foto stehen. Nicht lesbare Werte = null. Dezimalkomma als Punkt.`;
/* estimate a meal from a photo and/or description */
const EST_PROMPT = `Du bist Ernährungsberater und schätzt Kalorien realistisch, wie sie in Deutschland üblich sind.
Schätze das beschriebene bzw. fotografierte Essen. Zerlege es in sinnvolle Bestandteile (höchstens 5), z. B. Crêpe-Teig, Nutella, Banane.
Gib NUR JSON zurück: {"items":[{"name": string, "grams": number, "kcal": number, "protein": number, "carbs": number, "fat": number}], "note": string}
Regeln: grams = geschätzte Menge dieser Portion in Gramm (Getränke in ml). kcal/protein/carbs/fat gelten für genau diese Menge, nicht pro 100 g. Nimm typische Portionsgrößen für den Ort (Weihnachtsmarkt, Imbiss, Restaurant), wenn nichts anderes gesagt ist. Öl, Butter, Zucker und Soßen mitrechnen. note = ein kurzer Satz auf Deutsch, worauf die Schätzung beruht.`;
function estimateBody() {
  const E = pick.est || (pick.est = { text: '', file: null, url: '', busy: false, err: '', items: null, note: '' });
  const tot = (E.items || []).reduce((a, it) => { const m = estScaled(it); return { kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
  return `<p class="small muted" style="margin:0">Für Essen ohne Packung: Foto machen und/oder kurz beschreiben. Gemini schätzt Menge und Nährwerte.</p>
    <textarea id="estText" rows="2" placeholder="z. B. Crêpe mit Nutella und Banane vom Weihnachtsmarkt">${esc(E.text)}</textarea>
    <div class="row">
      <label class="btn grow">${E.file ? '📷 Anderes Foto' : '📷 Foto vom Essen'}<input type="file" id="estFile" accept="image/*" capture="environment"></label>
      ${E.url ? `<img src="${E.url}" alt="Dein Foto" class="estthumb"><button class="btn ghost" data-act="est-clear-photo" aria-label="Foto entfernen">×</button>` : ''}
    </div>
    <button class="btn primary block" data-act="est-go" ${E.busy ? 'disabled' : ''}>${E.busy ? 'Gemini schätzt …' : 'Kalorien schätzen'}</button>
    ${E.err ? `<div class="note err">${esc(E.err)}</div>` : ''}
    ${E.items ? `${E.items.length ? `<ul class="entries" id="estList">${E.items.map((it, i) => { const m = estScaled(it); return `<li style="cursor:default"><div class="grow"><div class="nm">${esc(it.name)}</div><div class="small muted" id="est-m-${i}">${fmt(m.kcal)} kcal · P ${fmt(m.p)} · K ${fmt(m.c)} · F ${fmt(m.f)}</div></div>
        <input id="est-g-${i}" data-est="${i}" inputmode="decimal" value="${esc(String(it.g))}" style="width:74px;text-align:center" aria-label="Gramm ${esc(it.name)}"><span class="small muted">g</span>
        <button class="iconbtn sm" data-act="est-rm" data-i="${i}" aria-label="${esc(it.name)} entfernen">×</button></li>`; }).join('')}</ul>
      <div class="preview" id="estTot">${previewHTML(tot)}</div>
      ${E.note ? `<p class="small muted" style="margin:0">${esc(E.note)} Schätzungen können 20–30 % daneben liegen.</p>` : ''}
      <button class="btn primary big block" data-act="est-add">In ${esc((SLOTS.find(s => s[0] === pick.slot) || SLOTS[0])[1])} eintragen</button>` : '<p class="empty">Alles entfernt. Schätz neu oder trag es anders ein.</p>'}` : ''}`;
}
const estScaled = it => { const k = num(it.g) / (it.g0 || 1); return { kcal: r2(it.kcal * k), p: r2(it.p * k), c: r2(it.c * k), f: r2(it.f * k) }; };
async function runEstimate() {
  const E = pick.est;
  E.text = ($('#estText') || {}).value || E.text;
  if (!E.text.trim() && !E.file) { E.err = 'Beschreib das Essen oder mach ein Foto.'; renderSheet(); return; }
  E.busy = true; E.err = ''; renderSheet();
  let res = null, lastErr = null;
  try {
    const parts = [EST_PROMPT + (E.text.trim() ? `\n\nBeschreibung: ${E.text.trim()}` : '\n\nKeine Beschreibung, nur das Foto.')];
    if (E.file) parts.push({ inlineData: { data: await imageToBase64(E.file), mimeType: 'image/jpeg' } });
    res = await aiJSON(parts, x => x && Array.isArray(x.items));
  } catch (e) { lastErr = e; }
  if (!pick || pick.est !== E) return;
  E.busy = false;
  if (!res) { console.error(lastErr); E.err = aiErrorText(lastErr); renderSheet(); return; }
  E.items = res.items.filter(it => it && it.name && +it.grams > 0).slice(0, 8).map(it => ({ name: String(it.name).slice(0, 60), g0: r2(+it.grams), g: r2(+it.grams),
    kcal: Math.max(0, +it.kcal || 0), p: Math.max(0, +it.protein || 0), c: Math.max(0, +it.carbs || 0), f: Math.max(0, +it.fat || 0) }));
  E.note = String(res.note || '').slice(0, 200);
  renderSheet();
}
function addEstimate() {
  const E = pick.est, d = clone(dayDoc(foodDate)), label = E.text.trim();
  let total = 0;
  for (const it of E.items) {
    const g = num(it.g); if (g <= 0) continue;
    const m = estScaled(it); total += m.kcal;
    d.entries.push({ id: rid(), foodId: 'est-' + rid(), name: it.name + ' (geschätzt)', qty: r2(g), unit: 'g', base: r2(g), ...m, slot: pick.slot, est: label.slice(0, 80) });
  }
  Store.put('days', foodDate, d); closeSheet(); render(); toast(`Geschätzt eingetragen: ${fmt(total)} kcal`);
}
function aiErrorText(e, fallback = 'Das hat nicht geklappt. Versuch es nochmal, gern mit einer genaueren Beschreibung.') {
  const k = e && e.kind;
  return k === 'disabled' ? 'Die KI ist in Firebase noch nicht eingeschaltet: Firebase-Konsole → KI-Dienste → AI Logic → „Gemini Developer API“.'
    : k === 'appcheck' ? 'Firebase lässt die KI-Anfrage nicht durch (App Check). Die Einrichtung ist noch nicht ganz fertig.'
    : k === 'network' ? 'Keine Internetverbindung. Versuch es gleich nochmal.'
    : k === 'quota' ? 'Das kostenlose Kontingent ist gerade aufgebraucht. Versuch es später nochmal.'
    : fallback;
}
async function readLabel(file) {
  pick.reading = true; pick.readErr = ''; renderSheet();
  let res = null, lastErr = null;
  try {
    const data = await imageToBase64(file);
    res = await aiJSON([LABEL_PROMPT, { inlineData: { data, mimeType: 'image/jpeg' } }], x => x && typeof x === 'object');
  } catch (e) { lastErr = e; }
  if (!pick || !pick.nf) return;
  pick.reading = false;
  if (!res) {
    pick.readErr = aiErrorText(lastErr, 'Die Tabelle konnte nicht gelesen werden. Fotografier sie gerade, scharf und ohne Spiegelung.');
    console.error(lastErr); renderSheet(); return;
  }
  const n = pick.nf, put = (k, v) => { if (typeof v === 'number' && isFinite(v) && v >= 0) n[k] = String(r2(v)).replace('.', ','); };
  if (res.name && !n.name.trim()) n.name = String(res.name).slice(0, 80);
  if (res.brand && !n.brand.trim()) n.brand = String(res.brand).slice(0, 40);
  if (res.unit === 'ml' || res.unit === 'g') n.unit = res.unit;
  put('kcal', res.kcal); put('p', res.protein); put('c', res.carbs); put('f', res.fat); put('serving', res.serving);
  const k = num(n.kcal), calc = 4 * num(n.p) + 4 * num(n.c) + 9 * num(n.f);
  const allThere = ['kcal', 'p', 'c', 'f'].every(x => String(n[x]).trim() !== '');
  const plausible = allThere && (k < 25 ? Math.abs(k - calc) < 12 : Math.abs(k - calc) / k < 0.2);
  if (plausible && n.name.trim()) { saveNewFood(); toast('Nährwerte gelesen und gespeichert. Falls etwas nicht stimmt: „Produkt bearbeiten“.'); return; }
  n.hint = !n.name.trim() && plausible ? 'Nährwerte gelesen. Gib dem Produkt noch einen Namen, dann speichern.' : 'Bitte kurz prüfen: Die Werte passen nicht ganz zusammen oder fehlen teilweise.';
  renderSheet();
  const focus = !n.name.trim() ? $('#nf-name') : null; focus && focus.focus();
}

/* barcode */
function normCode(raw) {
  raw = String(raw || '').trim(); if (!raw) return '';
  const dl = raw.match(/\/01\/(\d{8,14})/); if (dl) raw = dl[1];
  let d = raw.replace(/\D/g, ''); if (!d) return '';
  if (d.length === 14 && d[0] === '0') d = d.slice(1);
  if (d.length === 12) d = '0' + d;
  return d;
}
const zxHints = () => { const Z = window.ZXing; const h = new Map(); h.set(Z.DecodeHintType.TRY_HARDER, true);
  h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.QR_CODE]); return h; };
function makeDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try { return new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] }); } catch { try { return new BarcodeDetector(); } catch { return null; } }
}
let scan = null, torchOn = false;
async function startLiveScan() {
  const v = $('#scanVideo'); if (!v || scan) return;
  const token = {}; scan = token;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (scan !== token) { stream.getTracks().forEach(t => t.stop()); return; }
    token.stream = stream; v.srcObject = stream; await v.play();
    const track = stream.getVideoTracks()[0]; token.track = track;
    const caps = (track.getCapabilities && track.getCapabilities()) || {};
    const adv = [];
    if ((caps.focusMode || []).includes('continuous')) adv.push({ focusMode: 'continuous' });
    // A little zoom lets you hold the phone farther away, where most phone lenses can focus.
    if (caps.zoom && caps.zoom.max >= 1.6) adv.push({ zoom: Math.min(2, caps.zoom.max) });
    if (adv.length) track.applyConstraints({ advanced: adv }).catch(() => {});
    const tb = $('#torchBtn');
    if (tb) { if (caps.torch) { tb.hidden = false; if (torchOn) setTorch(true); } else { tb.hidden = true; const th = $('#torchHint'); if (th) th.hidden = false; } }
    const det = makeDetector();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let reader = null, hints = null;
    if (!det && window.ZXing) { reader = new window.ZXing.MultiFormatReader(); hints = zxHints(); reader.setHints(hints); }
    if (!det && !reader) throw new Error('nodecoder');
    let flip = 0;
    const loop = async () => {
      if (scan !== token) return;
      const vw = v.videoWidth, vh = v.videoHeight;
      if (vw && vh) {
        // Only look at the area inside the frame: faster and fewer misreads.
        const cw = Math.round(vw * 0.8), ch = Math.round(vh * 0.45), sx = (vw - cw) / 2, sy = (vh - ch) / 2;
        const sc = Math.min(1, 1280 / cw);
        cv.width = Math.round(cw * sc); cv.height = Math.round(ch * sc);
        cx.drawImage(v, sx, sy, cw, ch, 0, 0, cv.width, cv.height);
        let code = null;
        try {
          if (det) { const r = await det.detect(flip++ % 3 === 2 ? v : cv); if (r.length) code = r[0].rawValue; }
          else { code = reader.decodeWithState(new window.ZXing.BinaryBitmap(new window.ZXing.HybridBinarizer(new window.ZXing.HTMLCanvasElementLuminanceSource(cv)))).getText(); }
        } catch {}
        if (code && scan === token) { stopLiveScan(); handleCode(code); return; }
      }
      token.timer = setTimeout(loop, det ? 90 : 60);
    };
    loop();
  } catch (e) {
    if (scan === token) { stopLiveScan(); if (pick) { pick.scanMsg = 'Kamera nicht verfügbar. Erlaube den Kamerazugriff in den Einstellungen, oder tipp die Nummer unter dem Strichcode ein.'; renderSheet(); } }
  }
}
async function setTorch(on) {
  torchOn = on;
  const t = scan && scan.track; if (!t) return;
  try { await t.applyConstraints({ advanced: [{ torch: on }] }); } catch { torchOn = false; }
  const b = $('#torchBtn'); if (b) b.setAttribute('aria-pressed', String(torchOn));
}
function stopLiveScan() {
  const s = scan; if (!s) return; scan = null;
  clearTimeout(s.timer);
  try { s.stream && s.stream.getTracks().forEach(t => t.stop()); } catch {}
}
async function decodeImage(file) {
  const img = await createImageBitmap(file);
  const det = makeDetector();
  if (det) { try { const r = await det.detect(img); if (r.length) return r[0].rawValue; } catch {} }
  const Z = window.ZXing; if (!Z) throw new Error('zxing');
  for (const max of [1600, 1100, 800]) {
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    try { const rd = new Z.MultiFormatReader(); rd.setHints(zxHints());
      return rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))).getText(); } catch {}
  }
  throw new Error('notfound');
}
async function handleCode(raw) {
  if (!pick) return;
  const code = normCode(raw);
  if (!code) { pick.scanMsg = 'Dieser QR-Code enthält keine Produktnummer. Scanne den Strichcode auf der Packung.'; renderSheet(); return; }
  try { navigator.vibrate && navigator.vibrate(60); } catch {}
  const own = Object.values(S.foods).find(x => x.barcode === code);
  if (own) { pick.scanMsg = ''; chooseFood(own); return; }
  pick.busy = code; pick.scanMsg = ''; renderSheet();
  let f = null, failed = false;
  try { f = await offLookup(code); } catch { failed = true; }
  if (!pick) return;
  pick.busy = false;
  if (f && !f.incomplete) { rememberFood(f); chooseFood(f); return; }
  const str = x => x === '' || x == null ? '' : String(x).replace('.', ',');
  pick.nf = f
    ? blankFood({ name: f.name, brand: f.brand, unit: f.unit, kcal: str(f.kcal), p: str(f.p), c: str(f.c), f: str(f.f), serving: f.serving ? String(f.serving) : '', barcode: code,
        hint: `${f.name || 'Produkt'} gefunden, aber ohne vollständige Nährwerte. Fotografier die Nährwerttabelle, dann wird der Rest ausgefüllt.` })
    : blankFood({ barcode: code, hint: failed
      ? `Open Food Facts ist gerade nicht erreichbar. Fotografier die Nährwerttabelle, dann trage ich alles ein.`
      : `Barcode ${code} ist noch unbekannt. Fotografier die Nährwerttabelle, dann trage ich alles ein und speichere das Produkt.` });
  renderSheet();
}

/* meals */
function sheetMeal() {
  const m = mealDraft, s = sumEntries(m.items);
  return `<div class="sheet-head"><h2>${S.meals[m.id] ? 'Mahlzeit bearbeiten' : 'Neue Mahlzeit'}</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    <label class="f"><span>Name</span><input id="mealName" type="text" value="${esc(m.name)}" placeholder="z. B. Overnight Oats"></label>
    ${m.items.length ? `<ul class="entries">${m.items.map((e, i) => `<li><div class="grow"><div class="nm">${esc(e.name)}</div><div class="small muted">${esc(amtLabel(e))} · ${fmt(e.kcal)} kcal · P ${fmt(e.p)}</div></div><button class="btn ghost" data-act="meal-rm" data-i="${i}">Entfernen</button></li>`).join('')}</ul>` : '<p class="empty">Noch keine Zutaten.</p>'}
    <div class="preview">${previewHTML(s)}</div>
    <button class="btn block" data-act="meal-add-item">+ Zutat hinzufügen</button>
    <button class="btn primary big block" data-act="meal-save">Mahlzeit speichern</button>
    ${S.meals[m.id] ? `<button class="btn danger" data-act="meal-del">Mahlzeit löschen</button>` : ''}`;
}
function addMealToDay(meal) {
  const d = clone(dayDoc(foodDate));
  meal.items.forEach(it => d.entries.push({ ...clone(it), id: rid(), slot: pick.slot }));
  Store.put('days', foodDate, d); closeSheet(); render(); toast(`${meal.name} eingetragen`);
}

/* goals */
function sheetGoals() {
  const g = S.settings.goals, b = S.settings.body;
  return `<div class="sheet-head"><h2>Deine Ziele</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    <div class="grid4"><label class="f"><span>kcal</span><input id="g-kcal" inputmode="numeric" value="${g.kcal}"></label><label class="f"><span>Eiweiß g</span><input id="g-p" inputmode="numeric" value="${g.p}"></label><label class="f"><span>Kohlenh. g</span><input id="g-c" inputmode="numeric" value="${g.c}"></label><label class="f"><span>Fett g</span><input id="g-f" inputmode="numeric" value="${g.f}"></label></div>
    <div class="card"><div class="eyebrow">Rechner für Muskelaufbau</div>
      <div class="grid2"><label class="f"><span>Gewicht kg</span><input id="b-weight" inputmode="decimal" value="${b.weight}"></label><label class="f"><span>Größe cm</span><input id="b-height" inputmode="numeric" value="${b.height}"></label>
      <label class="f"><span>Alter</span><input id="b-age" inputmode="numeric" value="${b.age}"></label><label class="f"><span>Geschlecht</span><select id="b-sex"><option value="m" ${b.sex === 'm' ? 'selected' : ''}>männlich</option><option value="w" ${b.sex === 'w' ? 'selected' : ''}>weiblich</option></select></label>
      <label class="f"><span>Alltag ohne Sport</span><select id="b-activity">${[[1.2, 'Sitzend (Büro, Uni)'], [1.375, 'Viel auf den Beinen'], [1.55, 'Körperlicher Job']].map(([v, n]) => `<option value="${v}" ${b.activity == v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="f"><span>Ziel</span><select id="b-goal">${[[300, 'Muskelaufbau (+300 kcal)'], [0, 'Halten'], [-400, 'Fett verlieren (−400 kcal)']].map(([v, n]) => `<option value="${v}" ${b.goal == v ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <button class="btn" data-act="calc">Ziele berechnen</button>
      <p class="small muted" style="margin:0">Mifflin-St-Jeor-Grundumsatz × Alltag, plus Ziel-Aufschlag. Sport ist bewusst nicht drin: Training, Läufe und Schritte kommen jeden Tag einzeln oben drauf. Eiweiß 2 g pro kg, Fett 0,9 g pro kg, der Rest Kohlenhydrate. Passe nach 2–3 Wochen an: Ziel beim Aufbau sind etwa 0,25–0,5 % Körpergewicht Zunahme pro Woche.</p></div>
    <label class="f"><span>Verbrannte kcal durch Bewegung</span><select id="g-act">${ACT_SHARE.map(([v, n]) => `<option value="${v}" ${actShare() == v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <button class="btn primary big block" data-act="goals-save">Speichern</button>`;
}
function calcGoals() {
  const w = num($('#b-weight').value), h = num($('#b-height').value), a = num($('#b-age').value), sex = $('#b-sex').value, act = num($('#b-activity').value), goal = num($('#b-goal').value);
  const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'm' ? 5 : -161);
  const kcal = Math.round((bmr * act + goal) / 10) * 10, p = Math.round(w * 2), f = Math.round(w * 0.9), c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  $('#g-kcal').value = kcal; $('#g-p').value = p; $('#g-c').value = c; $('#g-f').value = f;
  S.settings.body = { weight: w, height: h, age: a, sex, activity: act, goal };
}

/* ---------- History ---------- */
let chartEx = null, delConfirm = null;
function viewHistory() {
  const ws = Object.values(S.workouts).sort((a, b) => b.date.localeCompare(a.date));
  const exNames = {}; S.settings.plan.forEach(d => d.exercises.forEach(e => exNames[e.id] = e.name));
  ws.forEach(w => w.exercises.forEach(e => exNames[e.exId] = exNames[e.exId] || e.name));
  const withData = Object.keys(exNames).filter(id => exHistory(id).length);
  if (!chartEx || !withData.includes(chartEx)) chartEx = withData[0] || null;
  const target = perWeek();
  const now = new Date(); const mon0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
  const weeks = Array.from({ length: 8 }, (_, i) => { const s = new Date(mon0.getTime() - (7 - i) * 7 * 864e5), e = new Date(s.getTime() + 7 * 864e5); return ws.filter(w => { const d = new Date(w.date); return d >= s && d < e; }).length; });
  const month = ws.filter(w => new Date(w.date) > new Date(Date.now() - 30 * 864e5));
  return `
  <section class="card">
    <div class="stats"><div class="stat"><b>${ws.length}</b><span class="small muted">Trainings gesamt</span></div>
      <div class="stat"><b>${month.length}</b><span class="small muted">letzte 30 Tage</span></div>
      <div class="stat"><b>${fmt(month.reduce((a, w) => a + (w.volume || 0), 0) / 1000, 1)} t</b><span class="small muted">Volumen 30 Tage</span></div></div>
    <div><div class="small muted" style="margin-bottom:6px">Trainings pro Woche (letzte 8, Ziel ${target})</div>
    <svg class="chart" viewBox="0 0 600 90" role="img" aria-label="Trainings pro Woche">${weeks.map((n, i) => { const h = Math.min(target, n) / target * 60; return `<rect class="b" x="${i * 75 + 10}" y="${70 - h}" width="55" height="${h}" rx="5" style="opacity:${n >= target ? 1 : .55}"/><text x="${i * 75 + 37.5}" y="86" text-anchor="middle">${i === 7 ? 'jetzt' : n}</text>`; }).join('')}<line class="goal" x1="0" x2="600" y1="10" y2="10"/></svg></div>
  </section>
  <section class="card">
    <h3 style="font-size:20px">Kraftverlauf</h3>
    ${chartEx ? `<select id="chartEx" aria-label="Übung">${withData.map(id => `<option value="${esc(id)}" ${id === chartEx ? 'selected' : ''}>${esc(exNames[id])}</option>`).join('')}</select><div id="exChart"></div>` : `<p class="empty">Nach deinem ersten Training siehst du hier pro Übung, wie dein geschätztes Maximalgewicht (1RM) steigt.</p>`}
  </section>
  <section class="card">
    <h3 style="font-size:20px">Trainings</h3>
    ${ws.length ? ws.slice(0, 60).map(w => `<details class="wo"><summary><div class="grow"><b>${esc(w.dayName)}</b> <span class="muted small">· ${w.date.slice(0, 10).split('-').reverse().join('.')}</span></div><span class="small muted num">${w.durationMin} Min · ${fmt((w.volume || 0) / 1000, 1)} t</span></summary>
      <ul class="sets-txt">${w.exercises.map(e => `<li><b>${esc(e.name)}</b> ${e.sets.map(s => `${fmt(s.w, 2)}×${s.r}`).join(', ')}${e.feel ? ` · ${esc(e.feel)}` : ''}</li>`).join('')}</ul>
      <div class="row" style="margin-top:8px">${delConfirm === w.id ? `<span class="small">Wirklich löschen?</span><button class="btn danger" data-act="wo-del-yes" data-id="${esc(w.id)}">Löschen</button><button class="btn" data-act="wo-del-no">Nein</button>` : `<button class="btn ghost" data-act="wo-del" data-id="${esc(w.id)}">Training löschen</button>`}</div></details>`).join('') : `<p class="empty">Noch keine Trainings. Starte im Tab „Training“ mit ${esc(planDay(S.settings.nextDay).name)}.</p>`}
  </section>`;
}
function drawExChart() {
  const box = $('#exChart'); if (!box || !chartEx) return;
  const h = exHistory(chartEx).slice().reverse();
  const pts = h.map(e => ({ d: e.date.slice(0, 10), v: Math.max(...e.sets.map(s => e1rm(num(s.w), num(s.r)))), best: e.sets.reduce((b, s) => e1rm(num(s.w), num(s.r)) > e1rm(num(b.w), num(b.r)) ? s : b, e.sets[0]) }));
  const W = 600, H = 220, L = 44, R = 14, T = 16, B = 30;
  const vs = pts.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 5) { lo -= 3; hi += 3; }
  const padv = (hi - lo) * 0.12; lo = Math.max(0, lo - padv); hi += padv;
  const x = i => pts.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (pts.length - 1);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [lo, (lo + hi) / 2, hi];
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const area = pts.length > 1 ? `${line}L${x(pts.length - 1)},${H - B}L${x(0)},${H - B}Z` : '';
  const last = pts[pts.length - 1], first = pts[0];
  box.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Geschätztes 1RM über die Zeit">
    ${ticks.map(t => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
    ${area ? `<path class="ar" d="${area}"/>` : ''}<path class="ln" d="${line}"/>
    ${pts.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="${i === pts.length - 1 ? 5 : 3}"/>`).join('')}
    <text x="${x(0)}" y="${H - 8}" text-anchor="${pts.length === 1 ? 'middle' : 'start'}">${first.d.split('-').reverse().slice(0, 2).join('.')}</text>
    ${pts.length > 1 ? `<text x="${x(pts.length - 1)}" y="${H - 8}" text-anchor="end">${last.d.split('-').reverse().slice(0, 2).join('.')}</text>` : ''}
  </svg>
  <p class="small muted" style="margin:0">Geschätztes 1RM jetzt <b style="color:var(--fg)">${fmt(last.v, 1)} kg</b> (bester Satz ${fmt(num(last.best.w), 2)} kg × ${num(last.best.r)})${pts.length > 1 ? `, ${last.v >= first.v ? '+' : ''}${fmt(last.v - first.v, 1)} kg seit ${first.d.split('-').reverse().join('.')}` : ''}.</p>`;
}

/* ---------- Running ---------- */
const durStr = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${z2(m)}:${z2(x)}` : `${m}:${z2(x)}`; };
const paceOf = r => r.sec / r.km;
const runsSorted = () => Object.values(S.runs).sort((a, b) => b.date.localeCompare(a.date) || (b.t || 0) - (a.t || 0));
const weekStartOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
let runDel = null, runDraft = null;
function viewRuns() {
  const rs = runsSorted(), now = new Date(), ws = weekStartOf(now), ms = new Date(now.getFullYear(), now.getMonth(), 1);
  const sumKm = a => a.reduce((s, r) => s + r.km, 0);
  const wk = rs.filter(r => parseKey(r.date) >= ws), mo = rs.filter(r => parseKey(r.date) >= ms);
  const best = (list, better) => list.reduce((b, r) => !b || better(r, b) ? r : b, null);
  const longest = best(rs, (a, b) => a.km > b.km);
  const fastest = best(rs.filter(r => r.km >= 3), (a, b) => paceOf(a) < paceOf(b));
  const best5 = best(rs.filter(r => r.km >= 5), (a, b) => paceOf(a) < paceOf(b));
  const best10 = best(rs.filter(r => r.km >= 10), (a, b) => paceOf(a) < paceOf(b));
  const kg = num(S.settings.body && S.settings.body.weight) || 75;
  return `
  <section class="card hero-next">
    <div class="eyebrow">Laufen</div>
    <div class="stats"><div class="stat"><b>${fmt(sumKm(wk), 1)}</b><span class="small">km diese Woche</span></div>
      <div class="stat"><b>${fmt(sumKm(mo), 1)}</b><span class="small">km im ${now.toLocaleString('de-DE', { month: 'long' })}</span></div>
      <div class="stat"><b>${rs.length}</b><span class="small">Läufe gesamt</span></div></div>
    <button class="btn big block" data-act="run-add">+ Lauf eintragen</button>
  </section>
  ${rs.length ? `
  <section class="card"><div class="eyebrow">Kilometer pro Woche</div>${runWeekChart(rs)}</section>
  <section class="card"><div class="eyebrow">Tempo-Entwicklung</div>${runPaceChart(rs)}
    <p class="small muted" style="margin:0">Minuten pro Kilometer, oben = schneller. Die Linie zeigt den Schnitt der letzten 5 Läufe.</p></section>
  <section class="card"><div class="eyebrow">Bestleistungen</div>
    <div class="stats"><div class="stat"><b>${fmt(longest.km, 1)} km</b><span class="small muted">längster Lauf</span></div>
      <div class="stat"><b>${fastest ? durStr(paceOf(fastest)) : '–'}</b><span class="small muted">beste Pace /km (ab 3 km)</span></div>
      <div class="stat"><b>${best5 ? durStr(paceOf(best5) * 5) : '–'}</b><span class="small muted">5 km (hochgerechnet)</span></div></div>
    ${best10 ? `<p class="small muted" style="margin:0">10 km hochgerechnet: <b style="color:var(--fg)">${durStr(paceOf(best10) * 10)}</b></p>` : ''}
  </section>
  <section class="card"><h3 style="font-size:20px">Läufe</h3>
    <ul class="entries">${rs.slice(0, 80).map(r => `<li data-act="run-edit" data-id="${esc(r.id)}"><div class="grow"><div class="nm">${fmt(r.km, 2)} km · ${durStr(r.sec)}</div>
      <div class="small muted">${dateLabel(r.date)}, ${r.date.split('-').reverse().join('.')} · ${durStr(paceOf(r))} /km · ≈ ${fmt(kg * r.km)} kcal${r.note ? ' · ' + esc(r.note) : ''}</div></div>
      ${runDel === r.id ? `<button class="btn danger" data-act="run-del-yes" data-id="${esc(r.id)}">Löschen</button><button class="btn" data-act="run-del-no">Nein</button>` : `<button class="iconbtn sm" data-act="run-del" data-id="${esc(r.id)}" aria-label="Lauf löschen">×</button>`}</li>`).join('')}</ul>
  </section>` : `<section class="card"><p style="margin:0">Trag deinen ersten Lauf ein: von Hand, per <b>Screenshot</b> aus deiner Lauf-App (z. B. adidas Running) oder als <b>GPX-Datei</b>. Danach siehst du hier deine Kilometer pro Woche, deine Tempo-Kurve und deine Bestzeiten.</p></section>`}`;
}
function runWeekChart(rs) {
  const W = 600, H = 170, pad = 26, n = 12, ws0 = weekStartOf(new Date());
  const weeks = Array.from({ length: n }, (_, i) => { const s = new Date(ws0); s.setDate(s.getDate() - (n - 1 - i) * 7); const e = new Date(s); e.setDate(e.getDate() + 7);
    return { s, km: rs.filter(r => { const d = parseKey(r.date); return d >= s && d < e; }).reduce((a, r) => a + r.km, 0) }; });
  const max = Math.max(5, ...weeks.map(w => w.km)) * 1.15, step = (W - 20) / n, bw = step * 0.62;
  const y = v => H - pad - v / max * (H - pad - 14);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kilometer pro Woche, letzte 12 Wochen">
    ${weeks.map((w, i) => { const x = 10 + i * step + (step - bw) / 2; return `<rect class="b" x="${x}" y="${y(w.km)}" width="${bw}" height="${Math.max(0, H - pad - y(w.km))}" rx="5" style="opacity:${i === n - 1 ? 1 : .7}"/>
      ${w.km ? `<text x="${x + bw / 2}" y="${y(w.km) - 5}" text-anchor="middle">${fmt(w.km, 1)}</text>` : ''}
      ${i % 3 === 0 || i === n - 1 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${i === n - 1 ? 'jetzt' : z2(w.s.getDate()) + '.' + z2(w.s.getMonth() + 1)}</text>` : ''}`; }).join('')}
  </svg>`;
}
function runPaceChart(rs) {
  const pts = rs.slice(0, 24).reverse().map(r => ({ d: r.date, v: paceOf(r) }));
  if (pts.length < 2) return '<p class="empty">Ab zwei Läufen siehst du hier, wie sich dein Tempo entwickelt.</p>';
  const W = 600, H = 200, L = 46, R = 14, T = 14, B = 28;
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); if (hi - lo < 30) { lo -= 15; hi += 15; }
  const pv = (hi - lo) * 0.1; lo -= pv; hi += pv;
  const x = i => L + i * (W - L - R) / (pts.length - 1), y = v => T + (v - lo) / (hi - lo) * (H - T - B);
  const avg = pts.map((p, i) => { const s = pts.slice(Math.max(0, i - 4), i + 1); return s.reduce((a, q) => a + q.v, 0) / s.length; });
  const line = avg.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [lo + pv, (lo + hi) / 2, hi - pv];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tempo pro Lauf">
    ${ticks.map(t => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${durStr(t)}</text>`).join('')}
    <path class="ln" d="${line}"/>
    ${pts.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="${i === pts.length - 1 ? 5 : 3}" style="opacity:${i === pts.length - 1 ? 1 : .55}"/>`).join('')}
    <text x="${x(0)}" y="${H - 8}" text-anchor="start">${pts[0].d.split('-').reverse().slice(0, 2).join('.')}</text>
    <text x="${x(pts.length - 1)}" y="${H - 8}" text-anchor="end">${pts[pts.length - 1].d.split('-').reverse().slice(0, 2).join('.')}</text>
  </svg>`;
}
function openRun(r) {
  runDraft = r ? { id: r.id, date: r.date, km: String(r.km).replace('.', ','), h: String(Math.floor(r.sec / 3600) || ''), m: String(Math.floor(r.sec % 3600 / 60)), s: String(Math.round(r.sec % 60)), note: r.note || '', src: r.src || 'hand' }
    : { id: null, date: dkey(), km: '', h: '', m: '', s: '', note: '', src: 'hand' };
  openSheet(sheetRun);
}
const runSecs = d => num(d.h) * 3600 + num(d.m) * 60 + num(d.s);
function runPreview() { const d = runDraft, km = num(d.km), sec = runSecs(d); return km > 0 && sec > 0 ? `Pace ${durStr(sec / km)} /km · ${fmt(km / (sec / 3600), 1)} km/h` : 'Pace erscheint, sobald Strecke und Zeit da sind.'; }
function sheetRun() {
  const d = runDraft;
  return `<div class="sheet-head"><h2>${d.id ? 'Lauf bearbeiten' : 'Lauf eintragen'}</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    ${d.id ? '' : `<div class="row">
      <label class="btn grow">${d.busy === 'shot' ? 'Lese Screenshot …' : '📷 Screenshot aus Lauf-App'}<input type="file" id="runShot" accept="image/*" ${d.busy ? 'disabled' : ''}></label>
      <label class="btn grow">${d.busy === 'gpx' ? 'Lese Datei …' : '📍 GPX-/TCX-Datei'}<input type="file" id="runGpx" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" ${d.busy ? 'disabled' : ''}></label></div>
      <p class="small muted" style="margin:-6px 0 0">Screenshot der Zusammenfassung nach dem Lauf, z. B. aus adidas Running, Strava oder Garmin. Die Werte werden ausgelesen, du prüfst und speicherst.</p>`}
    ${d.hint ? `<div class="note">${esc(d.hint)}</div>` : ''}${d.err ? `<div class="note err">${esc(d.err)}</div>` : ''}
    <div class="grid2"><label class="f"><span>Datum</span><input type="date" id="rf-date" data-rf="date" value="${esc(d.date)}" max="${dkey()}"></label>
      <label class="f"><span>Strecke (km)</span><input id="rf-km" data-rf="km" inputmode="decimal" value="${esc(d.km)}" placeholder="z. B. 5,2"></label></div>
    <div><div class="small muted" style="font-weight:600;margin-bottom:4px">Zeit</div>
      <div class="grid4" style="grid-template-columns:repeat(3,1fr)"><label class="f"><span>Std.</span><input id="rf-h" data-rf="h" inputmode="numeric" value="${esc(d.h)}" placeholder="0"></label>
      <label class="f"><span>Min.</span><input id="rf-m" data-rf="m" inputmode="numeric" value="${esc(d.m)}" placeholder="28"></label>
      <label class="f"><span>Sek.</span><input id="rf-s" data-rf="s" inputmode="numeric" value="${esc(d.s)}" placeholder="45"></label></div></div>
    <p class="small" id="rf-prev" style="margin:0">${runPreview()}</p>
    <label class="f"><span>Notiz (optional)</span><input type="text" id="rf-note" data-rf="note" value="${esc(d.note)}" placeholder="z. B. Lauf mit Freundin, Intervalle"></label>
    <button class="btn primary big block" data-act="run-save">Speichern</button>`;
}
function saveRun() {
  const d = runDraft, km = num(d.km), sec = runSecs(d);
  if (!(km > 0)) { toast('Bitte die Strecke eintragen.'); return; }
  if (!(sec > 0)) { toast('Bitte die Zeit eintragen.'); return; }
  if (sec / km < 120 || sec / km > 1800) { toast('Strecke und Zeit passen nicht zusammen. Bitte prüfen.'); return; }
  const id = d.id || 'r' + rid();
  Store.put('runs', id, { id, date: d.date || dkey(), km: r2(km), sec: Math.round(sec), note: d.note.trim().slice(0, 80), src: d.src, t: (S.runs[id] && S.runs[id].t) || Date.now() });
  closeSheet(); render(); toast(`${fmt(km, 2)} km gespeichert`);
}
function fillRun(km, sec, date, note, src, hint) {
  const d = runDraft;
  if (km > 0) d.km = String(r2(km)).replace('.', ',');
  if (sec > 0) { d.h = String(Math.floor(sec / 3600) || ''); d.m = String(Math.floor(sec % 3600 / 60)); d.s = String(Math.round(sec % 60)); }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= dkey()) d.date = date;
  if (note && !d.note) d.note = String(note).slice(0, 80);
  d.src = src; d.hint = hint; d.err = '';
}
async function readRunShot(file) {
  const d = runDraft; d.busy = 'shot'; d.err = ''; d.hint = ''; renderSheet();
  const prompt = `Das Bild ist ein Screenshot einer Lauf- oder Fitness-App (z. B. adidas Running, Strava, Garmin, Apple Fitness, Nike Run Club) mit der Zusammenfassung eines Laufs.
Gib NUR JSON zurück: {"date": "YYYY-MM-DD"|null, "distance_km": number|null, "duration_sec": number|null, "title": string|null}
Regeln: distance_km = Strecke in Kilometern (Meilen × 1,609). duration_sec = Gesamtdauer des Laufs in Sekunden, NICHT die Pace (z. B. "5:30 /km" ist eine Pace). Fehlt beim Datum das Jahr, nimm ${new Date().getFullYear()}. "Heute" = ${dkey()}. title = Name des Laufs, falls angezeigt. Nicht erkennbar = null.`;
  try {
    const res = await aiJSON([prompt, { inlineData: { data: await imageToBase64(file), mimeType: 'image/jpeg' } }], x => x && typeof x === 'object');
    if (runDraft !== d) return;
    d.busy = false;
    if (!(+res.distance_km > 0) && !(+res.duration_sec > 0)) { d.err = 'Auf dem Screenshot wurden keine Laufdaten erkannt. Nimm die Zusammenfassung mit Strecke und Zeit.'; renderSheet(); return; }
    fillRun(+res.distance_km, +res.duration_sec, res.date, res.title, 'screenshot', 'Aus dem Screenshot gelesen. Kurz prüfen, dann speichern.');
  } catch (e) { if (runDraft !== d) return; d.busy = false; d.err = aiErrorText(e, 'Der Screenshot konnte nicht gelesen werden. Versuch es nochmal oder trag die Werte von Hand ein.'); console.error(e); }
  renderSheet();
}
const hav = (a, b) => { const R = 6371, dLat = rad2(b[0] - a[0]), dLon = rad2(b[1] - a[1]); const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad2(a[0])) * Math.cos(rad2(b[0])) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const rad2 = d => d * Math.PI / 180;
function parseTrack(text) {
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('xml');
  const child = (el, name) => [...el.children].find(c => c.localName === name);
  const laps = [...xml.getElementsByTagName('*')].filter(e => e.localName === 'Lap');
  if (laps.length) { // TCX
    let km = 0, sec = 0; for (const l of laps) { km += num((child(l, 'DistanceMeters') || {}).textContent) / 1000; sec += num((child(l, 'TotalTimeSeconds') || {}).textContent); }
    const start = laps[0].getAttribute('StartTime');
    return { km, sec, date: start ? dkey(new Date(start)) : null };
  }
  const pts = [...xml.getElementsByTagName('*')].filter(e => e.localName === 'trkpt' || e.localName === 'rtept');
  if (pts.length < 2) throw new Error('nopoints');
  let km = 0, prev = null; const times = [];
  for (const p of pts) {
    const c = [+p.getAttribute('lat'), +p.getAttribute('lon')];
    if (prev && isFinite(c[0]) && isFinite(c[1])) km += hav(prev, c);
    prev = c;
    const t = child(p, 'time'); if (t) times.push(Date.parse(t.textContent));
  }
  const ok = times.filter(isFinite);
  return { km, sec: ok.length > 1 ? (ok[ok.length - 1] - ok[0]) / 1000 : 0, date: ok.length ? dkey(new Date(ok[0])) : null };
}
async function readRunFile(file) {
  const d = runDraft; d.busy = 'gpx'; d.err = ''; d.hint = ''; renderSheet();
  try {
    const t = parseTrack(await file.text());
    d.busy = false;
    fillRun(t.km, t.sec, t.date, '', 'gpx', t.sec ? 'Aus der Datei gelesen. Die Zeit ist die Gesamtzeit inklusive Pausen, bitte prüfen.' : 'Strecke gelesen, aber die Datei enthält keine Zeiten. Trag die Zeit bitte ein.');
  } catch (e) { d.busy = false; d.err = 'Die Datei konnte nicht gelesen werden. Unterstützt werden GPX- und TCX-Dateien.'; }
  renderSheet();
}

/* ---------- Plan view ---------- */
let planEdit = null, planEditFreq = null;
function viewPlan() {
  const P = planEdit || S.settings.plan;
  return `
  ${planEdit ? `<section class="card">
    <div class="eyebrow">Plan zusammenstellen</div>
    <p style="margin:0" class="small">Tippe auf eine Übung, um sie zu tauschen, oder füge neue aus der Bibliothek hinzu. Dort filterst du nach Muskelgruppe und Gerät. Unten siehst du live, wie viele Sätze jeder Muskel pro Woche bekommt. „+kg“ ist der Gewichtssprung, wenn du die Obergrenze schaffst. Der Verlauf einer Übung bleibt beim Umstellen erhalten.</p>
    <div class="eyebrow">Vorlage laden</div>
    <ul class="flist">${Object.entries(TEMPLATES).sort((a, b) => (a[1].freq !== perWeek()) - (b[1].freq !== perWeek()) || a[1].freq - b[1].freq).map(([k, t]) => `<li data-act="pe-tpl" data-v="${k}"><div class="grow"><div class="nm">${esc(t.name)}</div><div class="meta">${esc(t.desc)}</div></div><span class="chip ${t.freq === perWeek() ? 'acc' : 'new'}">${t.freq}× / Woche</span></li>`).join('')}</ul>
  </section>` : `<section class="card">
    <div class="eyebrow">Wie oft trainierst du pro Woche?</div>
    <div class="seg" role="group" aria-label="Trainings pro Woche">${[2, 3, 4, 5, 6].map(n => `<button data-act="freq" data-v="${n}" aria-pressed="${perWeek() === n}">${n}×</button>`).join('')}</div>
    ${freqHint()}
    <button class="btn primary big block" data-act="pe-start" ${draft ? 'disabled' : ''}>Plan zusammenstellen</button>${draft ? '<p class="small muted" style="margin:0">Während eines laufenden Trainings ist der Plan gesperrt.</p>' : ''}</section>`}
  ${P.map((d, di) => `
  <section class="card">
    ${planEdit ? `<div class="grid2"><label class="f"><span>Name</span><input id="pd-${di}-name" data-dd="${di}" data-dk="name" type="text" value="${esc(d.name)}"></label><label class="f"><span>Schwerpunkt</span><input id="pd-${di}-focus" data-dd="${di}" data-dk="focus" type="text" value="${esc(d.focus || '')}"></label></div>`
      : `<div class="row between"><h3 style="font-size:22px">${esc(d.name)} <span class="muted" style="font-size:16px">· ${esc(d.focus || '')}</span></h3>${S.settings.nextDay === d.id ? '<span class="chip acc">als Nächstes</span>' : ''}</div>`}
    ${planEdit ? (d.exercises.length ? d.exercises.map((e, i) => `<div class="edit-ex">
      <div class="row" style="flex-wrap:nowrap"><button class="exname" data-act="pe-swap" data-pd="${di}" data-pi="${i}"><span class="nm">${esc(e.name)}</span><span class="small muted">${esc(exMuscle(e))} · ${esc(EQUIP[exEquip(e)] || 'Eigene')} · tauschen</span></button>
        <button class="iconbtn sm" data-act="pe-up" data-pd="${di}" data-pi="${i}" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}>↑</button><button class="iconbtn sm" data-act="pe-down" data-pd="${di}" data-pi="${i}" aria-label="Nach unten" ${i === d.exercises.length - 1 ? 'disabled' : ''}>↓</button><button class="iconbtn sm" data-act="pe-rm" data-pd="${di}" data-pi="${i}" aria-label="Übung entfernen">×</button></div>
      <div class="nums">${[['sets', 'Sätze'], ['min', 'Wdh. min'], ['max', 'Wdh. max'], ['inc', '+kg'], ['rest', 'Pause s']].map(([k, l]) => `<label class="f"><span>${l}</span><input id="pe-${di}-${i}-${k}" data-pd="${di}" data-pi="${i}" data-pk="${k}" inputmode="decimal" value="${String(e[k]).replace('.', ',')}"></label>`).join('')}</div></div>`).join('') : '<p class="empty">Noch keine Übungen an diesem Tag.</p>')
      + `<div class="row"><button class="btn grow" data-act="pe-add" data-pd="${di}">+ Übung aus Bibliothek</button>${P.length > 1 ? `<button class="btn ghost" data-act="pe-rmday" data-pd="${di}">Tag entfernen</button>` : ''}</div>`
    : `<div class="scrollx"><table class="ptable"><thead><tr><th>Übung</th><th>Sätze × Wdh.</th><th>Pause</th></tr></thead><tbody>
      ${d.exercises.map(e => `<tr><td>${esc(e.name)}<div class="small muted">${esc(exMuscle(e))}</div></td><td class="n">${e.sets} × ${e.min}–${e.max}</td><td class="n">${mmss(e.rest)}</td></tr>`).join('')}</tbody></table></div>`}
  </section>`).join('')}
  ${planEdit ? `<button class="btn" data-act="pe-addday">+ Trainingstag</button>` : ''}
  ${volumeCard(P)}
  ${planEdit ? `<section class="card" style="position:sticky;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:5;box-shadow:var(--shadow)">
      <div class="row"><button class="btn primary grow" data-act="pe-save">Plan speichern</button><button class="btn grow" data-act="pe-cancel">Abbrechen</button></div></section>` : ''}`;
}
function freqHint() {
  const n = perWeek(), days = S.settings.plan.length;
  if (n === days) return '';
  const fit = Object.entries(TEMPLATES).find(([, t]) => t.freq === n);
  return `<div class="note small">Dein Plan hat ${days} Trainingstage, du gehst ${n}× pro Woche. Das funktioniert, die Tage laufen einfach reihum weiter.${fit ? ` Besser passt aber „${esc(fit[1].name)}“ (${esc(fit[1].desc)}).` : ''}</div>
    ${fit ? `<button class="btn" data-act="pe-tpl-view" data-v="${fit[0]}">„${esc(fit[1].name)}“ ansehen</button>` : ''}`;
}
const SMALL_MUSCLES = ['Bizeps', 'Trizeps', 'Waden', 'Bauch'];
function volumeCard(P) {
  const m = {}; MUSCLES.forEach(x => m[x] = 0);
  const factor = P.length ? perWeek() / P.length : 1;
  P.forEach(d => d.exercises.forEach(e => { const k = exMuscle(e); m[k] = (m[k] || 0) + num(e.sets) * factor; }));
  const max = Math.max(22, ...Object.values(m));
  const status = (k, v) => { const small = SMALL_MUSCLES.includes(k), lo = small ? 4 : 8, hi = small ? 16 : 22;
    if (!v) return k === 'Bauch' ? ['new', 'optional'] : ['down', 'fehlt'];
    return v < lo ? ['hold', 'wenig'] : v > hi ? ['down', 'viel'] : ['up', 'gut']; };
  return `<section class="card">
    <div class="eyebrow">Sätze pro Muskel und Woche</div>
    <div class="vol">${Object.entries(m).map(([k, v]) => { const [c, l] = status(k, v); return `<span class="small">${esc(k)}</span><div class="bar"><i style="width:${v / max * 100}%"></i></div><b class="num small">${fmt(v)}</b><span class="chip ${c}">${l}</span>`; }).join('')}</div>
    <p class="small muted" style="margin:0">Gerechnet mit ${perWeek()} Trainings pro Woche. Für Muskelaufbau sind etwa 10–20 harte Sätze pro Muskel und Woche ein guter Bereich. Bizeps, Trizeps und hintere Schulter arbeiten bei Zug- und Druckübungen mit, da reichen weniger direkte Sätze. Gezählt wird nur der Hauptmuskel jeder Übung.</p>
  </section>`;
}

/* exercise library sheet */
let lib = null;
function openLib(mode, d, i) {
  lib = { mode, d, i, muscle: mode === 'swap' ? exMuscle(planEdit[d].exercises[i]) : 'all', equip: 'all', q: '', custom: null };
  openSheet(sheetLib);
}
function libRows() {
  const q = lib.q.trim().toLowerCase();
  const list = libAll().filter(l => (lib.muscle === 'all' || l.muscle === lib.muscle) && (lib.equip === 'all' || l.equip === lib.equip) && (!q || l.name.toLowerCase().includes(q)));
  if (!list.length) return `<p class="empty">Keine Übung passt zu diesem Filter. Leg sie unten als eigene Übung an.</p>`;
  const where = id => planEdit.filter(d => d.exercises.some(x => x.id === id)).map(d => d.id);
  return `<ul class="flist">${list.map(l => { const w = where(l.id); return `<li data-act="lib-info" data-id="${esc(l.id)}"><div class="grow"><div class="nm">${esc(l.name)}</div><div class="meta">${esc(l.muscle)} · ${esc(EQUIP[l.equip] || 'Eigene')} · ${l.sets} × ${l.min}–${l.max}</div></div>${w.length ? `<span class="chip acc">Tag ${w.map(esc).join(', ')}</span>` : ''}<button class="iconbtn sm" data-act="lib-pick" data-id="${esc(l.id)}" aria-label="${esc(l.name)} direkt übernehmen">${lib.mode === 'swap' ? '⇄' : '+'}</button></li>`; }).join('')}</ul>`;
}
/* exercise visual + how-to, used in the library and during a workout */
const hasGuide = id => !!(GUIDE[id] || hasPhoto(id) || hasAnim(id));
function exVisual(id, name) {
  if (hasPhoto(id)) { const n = PHOTO[id];
    return `<figure class="exphoto"><div class="pics" role="img" aria-label="Start- und Endposition: ${esc(name)}"><img src="img/ex/${n}-relaxation.svg" alt=""><img class="end" src="img/ex/${n}-tension.svg" alt=""></div>
      <figcaption>Zeichnung: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-SA 4.0</a></figcaption></figure>`; }
  return hasAnim(id) ? `<div class="exanim"><svg id="exAnim" data-id="${esc(id)}" role="img" aria-label="Animation: ${esc(name)}"></svg></div>` : '';
}
function exGuideHTML(l) {
  const g = GUIDE[l.id];
  return `${exVisual(l.id, l.name)}
    ${g ? `<p class="small muted" style="margin:0"><b>Trainiert:</b> ${esc(g.target)}</p>
      <div><div class="eyebrow" style="margin-bottom:6px">So geht's</div><ol class="principles">${g.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div class="note small"><b>Achte darauf:</b> ${esc(g.tip)}</div>` : '<p class="empty">Für eigene Übungen gibt es keine Anleitung.</p>'}`;
}
let guideId = null;
function sheetGuide() {
  const l = libById(guideId) || { id: guideId, name: 'Übung' };
  return `<div class="sheet-head"><h2>${esc(l.name)}</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>${exGuideHTML(l)}`;
}
function sheetExInfo() {
  const l = libById(lib.info);
  return `<div class="sheet-head"><h2>${esc(l.name)}</h2><button class="iconbtn" data-act="lib-info-back" aria-label="Zurück">‹</button></div>
    <div class="row"><span class="chip acc">${esc(l.muscle)}</span><span class="chip new">${esc(EQUIP[l.equip] || 'Eigene')}</span><span class="chip new">${l.sets} × ${l.min}–${l.max}</span></div>
    ${exGuideHTML(l)}
    <button class="btn primary big block" data-act="lib-pick" data-id="${esc(l.id)}">${lib.mode === 'swap' ? 'Übung tauschen' : 'Zu ' + esc(planEdit[lib.d].name) + ' hinzufügen'}</button>`;
}
function sheetLib() {
  if (lib.custom) return sheetCustomEx();
  if (lib.info) return sheetExInfo();
  const day = planEdit[lib.d];
  return `<div class="sheet-head"><h2>${lib.mode === 'swap' ? 'Übung tauschen' : 'Übung für ' + esc(day.name)}</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    ${lib.mode === 'swap' ? `<p class="small muted" style="margin:0">Ersetzt „${esc(day.exercises[lib.i].name)}“. Die Satzzahl bleibt.</p>` : ''}
    <input id="libQ" type="text" placeholder="Übung suchen …" value="${esc(lib.q)}" autocomplete="off">
    <div class="fchips" role="group" aria-label="Muskelgruppe">${['all', ...MUSCLES].map(x => `<button data-act="lib-muscle" data-v="${esc(x)}" aria-pressed="${lib.muscle === x}">${x === 'all' ? 'Alle Muskeln' : esc(x)}</button>`).join('')}</div>
    <div class="fchips" role="group" aria-label="Gerät">${['all', ...Object.keys(EQUIP)].map(x => `<button data-act="lib-equip" data-v="${x}" aria-pressed="${lib.equip === x}">${x === 'all' ? 'Alle Geräte' : EQUIP[x]}</button>`).join('')}</div>
    <div id="libRes">${libRows()}</div>
    <button class="btn" data-act="lib-custom">+ Eigene Übung anlegen</button>`;
}
function sheetCustomEx() {
  const c = lib.custom;
  return `<div class="sheet-head"><h2>Eigene Übung</h2><button class="iconbtn" data-act="lib-custom-back" aria-label="Zurück">‹</button></div>
    <label class="f"><span>Name</span><input id="cx-name" data-cx="name" type="text" value="${esc(c.name)}" placeholder="z. B. Rudern an der Hammer-Strength"></label>
    <div class="grid2"><label class="f"><span>Muskelgruppe</span><select id="cx-muscle" data-cx="muscle">${MUSCLES.map(x => `<option ${c.muscle === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="f"><span>Gerät</span><select id="cx-equip" data-cx="equip">${Object.entries(EQUIP).map(([k, v]) => `<option value="${k}" ${c.equip === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="grid4"><label class="f"><span>Sätze</span><input id="cx-sets" data-cx="sets" inputmode="numeric" value="${esc(c.sets)}"></label><label class="f"><span>Wdh. min</span><input id="cx-min" data-cx="min" inputmode="numeric" value="${esc(c.min)}"></label>
      <label class="f"><span>Wdh. max</span><input id="cx-max" data-cx="max" inputmode="numeric" value="${esc(c.max)}"></label><label class="f"><span>+kg</span><input id="cx-inc" data-cx="inc" inputmode="decimal" value="${esc(c.inc)}"></label></div>
    <button class="btn primary big block" data-act="lib-custom-save">Übung anlegen</button>`;
}
function libPick(id) {
  const l = libById(id); if (!l) return;
  const day = planEdit[lib.d];
  const ex = { id: l.id, name: l.name, muscle: l.muscle, equip: l.equip, sets: l.sets, min: l.min, max: l.max, inc: l.inc, rest: l.rest };
  if (lib.mode === 'swap') { ex.sets = day.exercises[lib.i].sets; day.exercises[lib.i] = ex; toast(`Getauscht: ${l.name}`); }
  else { day.exercises.push(ex); toast(`${l.name} zu ${day.name} hinzugefügt`); }
  closeSheet(); render();
}

/* ---------- account + reminders ---------- */
const PUSH_DEFAULT = { train: { on: true, days: [1, 3, 5], time: '17:00' }, track: { on: true, time: '20:30' } };
let pushCfg = null, pushBusy = false, pushInfo = '';
async function openSettings() {
  pushInfo = '';
  if (Store.mode === 'cloud' && !pushCfg) {
    try { const s = await getDoc(doc(fdb, 'push', Store.uid)); pushCfg = s.exists() ? s.data() : null; } catch { pushCfg = null; }
  }
  pushCfg = { ...clone(PUSH_DEFAULT), ...(pushCfg || {}) };
  pushCfg.train = { ...PUSH_DEFAULT.train, ...(pushCfg.train || {}) };
  pushCfg.track = { ...PUSH_DEFAULT.track, ...(pushCfg.track || {}) };
  openSheet(sheetSettings);
}
function pushState() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIOS() && !isStandalone() ? 'ios-install' : 'unsupported';
  return Notification.permission === 'granted' && (pushCfg.tokens || []).includes(LS.get('ht-push-token')) ? 'on' : Notification.permission === 'denied' ? 'denied' : 'off';
}
function sheetSettings() {
  const st = Store.mode === 'cloud' ? pushState() : 'local';
  const c = pushCfg, t = currentTheme();
  return `<div class="sheet-head"><h2>Einstellungen</h2><button class="iconbtn" data-act="sheet-close" aria-label="Schließen">×</button></div>
    <div class="card">
      <div class="eyebrow">Design</div>
      <div class="swatches" role="group" aria-label="Farbe">${Object.entries(THEMES).map(([k, v]) => `<button class="swatch" data-act="theme-accent" data-v="${k}" aria-pressed="${t.accent === k}"><i style="background:${v[1]}"></i>${v[0]}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="Helligkeit">${MODES.map(([k, n]) => `<button data-act="theme-mode" data-v="${k}" aria-pressed="${t.mode === k}">${n}</button>`).join('')}</div>
    </div>
    <div class="card">
      <div class="eyebrow">Konto</div>
      ${Store.mode === 'cloud' ? `<p style="margin:0">Angemeldet als <b>${esc(user && (user.email || user.displayName) || '')}</b>. Deine Daten sind auf allen Geräten gleich, auf denen du dich so anmeldest.</p>
        <button class="btn" data-act="logout">Abmelden</button>`
      : `<p style="margin:0">Du nutzt die App gerade ohne Konto. Die Daten liegen nur auf diesem Gerät, Erinnerungen gehen nicht.</p><button class="btn primary" data-act="to-login">Anmelden oder Konto erstellen</button>`}
    </div>
    ${Store.mode === 'cloud' ? `<div class="card">
      <div class="eyebrow">Erinnerungen</div>
      ${st === 'ios-install' ? `<div class="note warn">Auf dem iPhone kommen Benachrichtigungen nur, wenn die App auf dem Home-Bildschirm liegt: unten in Safari auf <b>Teilen</b> tippen, dann <b>Zum Home-Bildschirm</b>. Öffne die App danach von dort und schalte die Erinnerungen hier ein.</div>`
        : st === 'unsupported' ? `<div class="note warn">Dieser Browser kann keine Benachrichtigungen empfangen. Nimm Chrome auf Android, Safari auf dem iPhone (als Homescreen-App) oder Chrome/Edge am PC.</div>`
        : st === 'denied' ? `<div class="note warn">Benachrichtigungen sind für diese Seite blockiert. Erlaube sie in den Browser- bzw. Handy-Einstellungen und lade die App neu.</div>`
        : st === 'on' ? `<div class="note">Benachrichtigungen sind auf diesem Gerät aktiv.</div>` : ''}
      ${st === 'off' ? `<button class="btn primary big block" data-act="push-on" ${pushBusy ? 'disabled' : ''}>${pushBusy ? 'Wird eingerichtet …' : 'Benachrichtigungen erlauben'}</button>` : ''}
      ${pushInfo ? `<div class="note err">${esc(pushInfo)}</div>` : ''}
      <label class="sw"><input type="checkbox" id="pc-train-on" ${c.train.on ? 'checked' : ''}> Erinnerung an Trainingstagen</label>
      <div class="daypick" role="group" aria-label="Trainingstage">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button data-act="pc-day" data-v="${d}" aria-pressed="${c.train.days.includes(d)}">${DAYS_DE[d]}</button>`).join('')}</div>
      <label class="f"><span>Uhrzeit</span><input type="time" id="pc-train-time" value="${esc(c.train.time)}"></label>
      <label class="sw"><input type="checkbox" id="pc-track-on" ${c.track.on ? 'checked' : ''}> Abends ans Tracken erinnern</label>
      <label class="f"><span>Uhrzeit</span><input type="time" id="pc-track-time" value="${esc(c.track.time)}"></label>
      <p class="small muted" style="margin:0">Die Trainings-Erinnerung sagt dir, welcher Tag dran ist, und kommt nicht, wenn du an dem Tag schon trainiert hast. Die Tracking-Erinnerung kommt nur, wenn du weniger als 80 % deiner Kalorien eingetragen hast. Sie kann ein paar Minuten später ankommen.</p>
      <div class="row"><button class="btn primary grow" data-act="pc-save">Speichern</button>${st === 'on' ? `<button class="btn grow" data-act="push-test">Test senden</button>` : ''}</div>
      ${st === 'on' ? `<button class="btn ghost" data-act="push-off">Benachrichtigungen auf diesem Gerät ausschalten</button>` : ''}
    </div>` : ''}
    <p class="small muted" style="margin:0">Produktdaten: Open Food Facts (openfoodfacts.org), freie Datenbank unter ODbL.</p>`;
}
function readPushForm() {
  pushCfg.train.on = $('#pc-train-on').checked; pushCfg.train.time = $('#pc-train-time').value || '17:00';
  pushCfg.track.on = $('#pc-track-on').checked; pushCfg.track.time = $('#pc-track-time').value || '20:30';
}
async function savePushCfg(extra = {}) {
  const data = { tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin',
    train: { on: pushCfg.train.on, days: pushCfg.train.days, time: pushCfg.train.time },
    track: { on: pushCfg.track.on, time: pushCfg.track.time }, ...extra };
  await setDoc(doc(fdb, 'push', Store.uid), data, { merge: true });
}
async function enablePush() {
  pushBusy = true; pushInfo = ''; renderSheet();
  try {
    if (!(await messagingSupported())) throw { msg: isIOS() ? 'Auf dem iPhone geht das nur in der Homescreen-App (iOS 16.4 oder neuer).' : 'Dieser Browser unterstützt keine Push-Nachrichten.' };
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw { msg: 'Ohne deine Erlaubnis kann die App keine Benachrichtigungen schicken.' };
    const reg = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(fbApp), { serviceWorkerRegistration: reg, ...(VAPID_KEY ? { vapidKey: VAPID_KEY } : {}) });
    if (!token) throw { msg: 'Kein Push-Schlüssel erhalten. Lade die App neu und versuch es nochmal.' };
    readPushForm();
    await savePushCfg({ tokens: arrayUnion(token) });
    LS.set('ht-push-token', token);
    pushCfg.tokens = [...new Set([...(pushCfg.tokens || []), token])];
    toast('Benachrichtigungen sind an');
  } catch (e) { console.error(e); pushInfo = e && e.msg ? e.msg : 'Einrichten fehlgeschlagen' + (e && e.code ? ` (${e.code})` : '') + '.'; }
  pushBusy = false; renderSheet();
}
async function disablePush() {
  const token = LS.get('ht-push-token');
  try { if (token) await setDoc(doc(fdb, 'push', Store.uid), { tokens: arrayRemove(token) }, { merge: true }); await deleteToken(getMessaging(fbApp)); } catch (e) { console.error(e); }
  LS.del('ht-push-token'); pushCfg.tokens = (pushCfg.tokens || []).filter(t => t !== token);
  renderSheet(); toast('Benachrichtigungen auf diesem Gerät aus');
}
async function testPush() {
  try { const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('GymLog', { body: 'So sehen deine Erinnerungen aus. 💪', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'test' });
  } catch { toast('Test fehlgeschlagen. Sind Benachrichtigungen erlaubt?'); }
}

/* ---------- sheet plumbing ---------- */
let sheetFn = null;
function openSheet(fn) { sheetFn = fn; $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; renderSheet(); }
let stopAnim = () => {};
function renderSheet() {
  if (!sheetFn) return;
  stopLiveScan(); stopAnim();
  $('#sheetBody').innerHTML = sheetFn();
  if ($('#scanVideo')) startLiveScan();
  if ($('#exAnim')) stopAnim = mountAnim($('#exAnim'), $('#exAnim').dataset.id);
}
function closeSheet() { stopLiveScan(); stopAnim(); sheetFn = null; pick = null; mealDraft = null; lib = null; runDraft = null; guideId = null; $('#sheet').hidden = true; document.body.style.overflow = ''; }
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetFn) closeSheet(); });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, ds = el.dataset;
  switch (a) {
    /* auth */
    case 'login-google': doAuth(() => signInWithPopup(auth, new GoogleAuthProvider())); break;
    case 'login-mail': case 'signup-mail': {
      const m = $('#li-mail').value.trim(), p = $('#li-pass').value;
      if (!m || !p) { loadError = 'Bitte E-Mail und Passwort eingeben.'; render(); break; }
      doAuth(() => a === 'login-mail' ? signInWithEmailAndPassword(auth, m, p) : createUserWithEmailAndPassword(auth, m, p)); break;
    }
    case 'reset-pass': { const m = $('#li-mail').value.trim(); if (!m) { loadError = 'Trag oben deine E-Mail ein, dann schicke ich dir einen Link.'; render(); break; }
      sendPasswordResetEmail(auth, m).then(() => toast('Link zum Zurücksetzen ist unterwegs')).catch(err => { loadError = AUTH_ERR[err.code] || 'Das hat nicht geklappt.'; render(); }); break; }
    case 'local-mode': appMode = 'local'; LS.set('ht-mode', 'local'); Store.initLocal(); ready = true; render(); break;
    case 'to-login': appMode = 'cloud'; LS.del('ht-mode'); ready = !!user; closeSheet(); if (user) bootCloud(user); else render(); break;
    case 'settings': openSettings(); break;
    case 'theme-accent': setTheme({ accent: ds.v }); renderSheet(); break;
    case 'theme-mode': setTheme({ mode: ds.v }); renderSheet(); break;
    case 'logout': closeSheet(); pushCfg = null; loadError = ''; signOut(auth); break;
    case 'retry-load': if (user) { loadError = ''; render(); bootCloud(user); } break;
    case 'push-on': enablePush(); break;
    case 'push-off': disablePush(); break;
    case 'push-test': testPush(); break;
    case 'pc-day': { readPushForm(); const d = +ds.v, xs = pushCfg.train.days; pushCfg.train.days = xs.includes(d) ? xs.filter(x => x !== d) : [...xs, d].sort(); renderSheet(); break; }
    case 'pc-save': readPushForm(); savePushCfg().then(() => toast('Erinnerungen gespeichert')).catch(err => Store.fail(err)); break;
    /* training */
    case 'pick-day': chosenDay = ds.id; render(); break;
    case 'start': startWorkout(); break;
    case 'check': {
      const ex = draft.exercises[+ds.ex], s = ex.sets[+ds.set];
      if (!s.done) {
        if (!String(s.r).trim()) s.r = String(s.t);
        if (!String(s.w).trim()) { toast('Trag erst das Gewicht ein (0 bei Körpergewicht).'); const inp = $('#w-' + ds.ex + '-' + ds.set); inp && inp.focus(); return; }
        s.done = true;
        const nxt = ex.sets[+ds.set + 1]; if (nxt && !String(nxt.w).trim()) nxt.w = s.w;
        startRest(ex.cfg.rest);
      } else s.done = false;
      saveDraft(); render(); break;
    }
    case 'feel': { const ex = draft.exercises[+ds.ex]; ex.feel = ex.feel === ds.v ? null : ds.v; saveDraft(); render(); break; }
    case 'add-set': { const ex = draft.exercises[+ds.ex]; const l = ex.sets[ex.sets.length - 1]; ex.sets.push({ w: l ? l.w : '', r: '', t: l ? l.t : ex.cfg.min, done: false }); saveDraft(); render(); break; }
    case 'rm-set': { const ex = draft.exercises[+ds.ex]; ex.sets.pop(); saveDraft(); render(); break; }
    case 'finish': confirmFinish = true; confirmDiscard = false; render(); $('#finishBox') && $('#finishBox').scrollIntoView({ block: 'center' }); break;
    case 'discard': confirmDiscard = true; confirmFinish = false; render(); $('#finishBox') && $('#finishBox').scrollIntoView({ block: 'center' }); break;
    case 'finish-no': confirmFinish = confirmDiscard = false; render(); break;
    case 'finish-yes': finishWorkout(); break;
    case 'discard-yes': draft = null; saveDraft(); confirmDiscard = false; stopRest(); render(); scrollTo(0, 0); break;
    case 'rest-add': if (rest) { rest.end += 15000; rest.total += 15; rest.rang = false; tickRest(); } break;
    case 'rest-skip': stopRest(); break;
    /* history */
    case 'wo-del': delConfirm = ds.id; render(); break;
    case 'wo-del-no': delConfirm = null; render(); break;
    case 'wo-del-yes': Store.del('workouts', ds.id); delConfirm = null; render(); toast('Training gelöscht'); break;
    /* running */
    case 'run-add': openRun(null); break;
    case 'run-edit': if (S.runs[ds.id]) openRun(S.runs[ds.id]); break;
    case 'run-save': saveRun(); break;
    case 'run-del': runDel = ds.id; render(); break;
    case 'run-del-no': runDel = null; render(); break;
    case 'run-del-yes': Store.del('runs', ds.id); runDel = null; render(); toast('Lauf gelöscht'); break;
    /* plan */
    case 'pe-start': planEdit = clone(S.settings.plan); render(); break;
    case 'pe-cancel': planEdit = null; planEditFreq = null; render(); break;
    case 'pe-tpl': planEdit = clone(TEMPLATES[ds.v].days); planEditFreq = TEMPLATES[ds.v].freq; render(); toast(`Vorlage „${TEMPLATES[ds.v].name}“ geladen. Speichern nicht vergessen.`); break;
    case 'pe-tpl-view': planEdit = clone(TEMPLATES[ds.v].days); planEditFreq = TEMPLATES[ds.v].freq; render(); scrollTo(0, 0); toast(`Vorschau „${TEMPLATES[ds.v].name}“. Mit „Plan speichern“ übernehmen.`); break;
    case 'freq': S.settings.perWeek = +ds.v; Store.saveSettings(); render(); break;
    case 'pe-rm': planEdit[+ds.pd].exercises.splice(+ds.pi, 1); render(); break;
    case 'pe-up': case 'pe-down': { const xs = planEdit[+ds.pd].exercises, i = +ds.pi, j = a === 'pe-up' ? i - 1 : i + 1; if (j < 0 || j >= xs.length) break; [xs[i], xs[j]] = [xs[j], xs[i]]; render(); break; }
    case 'pe-add': openLib('add', +ds.pd); break;
    case 'pe-swap': openLib('swap', +ds.pd, +ds.pi); break;
    case 'pe-addday': { const id = 'ABCDEFG'.split('').find(c => !planEdit.some(d => d.id === c)); if (!id) { toast('Mehr als 7 Tage gehen nicht.'); break; } planEdit.push({ id, name: 'Tag ' + id, focus: '', exercises: [] }); render(); break; }
    case 'pe-rmday': planEdit.splice(+ds.pd, 1); render(); break;
    case 'pe-save': {
      for (const d of planEdit) { d.name = String(d.name).trim() || 'Tag ' + d.id; for (const x of d.exercises) {
        x.name = String(x.name).trim() || 'Übung'; x.sets = Math.max(1, Math.min(8, Math.round(num(x.sets)))); x.min = Math.max(1, Math.round(num(x.min)));
        x.max = Math.max(x.min, Math.round(num(x.max))); x.inc = num(x.inc) > 0 ? r2(num(x.inc)) : 2.5; x.rest = Math.max(15, Math.round(num(x.rest)));
      } }
      S.settings.plan = planEdit; if (!planEdit.some(d => d.id === S.settings.nextDay)) S.settings.nextDay = planEdit[0].id;
      if (planEditFreq) S.settings.perWeek = planEditFreq;
      planEdit = null; planEditFreq = null; Store.saveSettings(); render(); toast('Plan gespeichert'); break;
    }
    case 'lib-muscle': lib.muscle = ds.v; renderSheet(); break;
    case 'lib-equip': lib.equip = ds.v; renderSheet(); break;
    case 'lib-pick': libPick(ds.id); break;
    case 'lib-info': lib.info = ds.id; renderSheet(); $('#sheetBody').scrollTop = 0; break;
    case 'lib-info-back': stopAnim(); lib.info = null; renderSheet(); break;
    case 'ex-guide': guideId = ds.id; openSheet(sheetGuide); break;
    case 'lib-custom': lib.custom = { name: lib.q, muscle: lib.muscle === 'all' ? MUSCLES[0] : lib.muscle, equip: lib.equip === 'all' ? 'M' : lib.equip, sets: '3', min: '8', max: '12', inc: '2,5' }; renderSheet(); break;
    case 'lib-custom-back': lib.custom = null; renderSheet(); break;
    case 'lib-custom-save': {
      const c = lib.custom; if (!c.name.trim()) { toast('Bitte einen Namen eingeben.'); break; }
      const min = Math.max(1, Math.round(num(c.min))) || 8;
      const l = { id: 'x' + rid(), name: c.name.trim(), muscle: c.muscle, equip: c.equip, sets: Math.max(1, Math.round(num(c.sets))) || 3, min, max: Math.max(min, Math.round(num(c.max))), inc: num(c.inc) > 0 ? r2(num(c.inc)) : 2.5, rest: REST_I };
      S.settings.customLib = [...(S.settings.customLib || []), l]; Store.saveSettings(); libPick(l.id); break;
    }
    /* food */
    case 'day-prev': foodDate = dkey(new Date(parseKey(foodDate).getTime() - 864e5 + 3600e3)); render(); break;
    case 'day-next': if (foodDate < dkey()) { foodDate = dkey(new Date(parseKey(foodDate).getTime() + 864e5 + 3600e3)); render(); } break;
    case 'add-food': openPicker('day', ds.slot); break;
    case 'scan-food': openPicker('day', ds.slot, 'scan'); break;
    case 'goals': openSheet(sheetGoals); break;
    case 'calc': calcGoals(); break;
    case 'act-edit': openSheet(sheetActivity); break;
    case 'act-v-ok': S.settings.actV = 1; Store.saveSettings(); render(); break;
    case 'act-save': { const d = clone(dayDoc(foodDate));
      d.steps = Math.max(0, Math.round(num($('#act-steps').value))); d.extra = Math.max(0, Math.round(num($('#act-extra').value))); d.extraNote = $('#act-note').value.trim().slice(0, 40);
      Store.put('days', foodDate, d); closeSheet(); render(); toast('Bewegung gespeichert'); break; }
    case 'goals-save': S.settings.goals = { kcal: Math.round(num($('#g-kcal').value)), p: Math.round(num($('#g-p').value)), c: Math.round(num($('#g-c').value)), f: Math.round(num($('#g-f').value)) };
      S.settings.actShare = num($('#g-act').value); S.settings.actV = 1;
      Store.saveSettings(); closeSheet(); render(); toast('Ziele gespeichert'); break;
    case 'entry': {
      const en = dayDoc(foodDate).entries.find(x => x.id === ds.id); if (!en) break;
      const f = allFoods()[en.foodId] || { id: en.foodId || 'gone', name: en.name, unit: en.unit === 'portion' || en.unit === 'l' ? 'g' : en.unit, kcal: en.base ? en.kcal / en.base * 100 : 0, p: en.base ? en.p / en.base * 100 : 0, c: en.base ? en.c / en.base * 100 : 0, f: en.base ? en.f / en.base * 100 : 0, serving: 0, base: true };
      pick = { target: 'day', slot: en.slot, tab: 'suchen', q: '', entryId: en.id, nf: null };
      openSheet(sheetPicker); chooseFood(f, en.unit === 'portion' && !f.serving ? en.base : en.qty, en.unit === 'portion' && !f.serving ? f.unit : en.unit); break;
    }
    case 'entry-del': { const d = clone(dayDoc(foodDate)); d.entries = d.entries.filter(x => x.id !== pick.entryId); Store.put('days', foodDate, d); closeSheet(); render(); toast('Eintrag gelöscht'); break; }
    case 'slot-to-meal': {
      const es = dayDoc(foodDate).entries.filter(x => x.slot === ds.slot);
      mealDraft = { id: 'm' + rid(), name: SLOTS.find(s => s[0] === ds.slot)[1] + ' ' + dateLabel(foodDate), items: es.map(x => { const c = clone(x); delete c.slot; return c; }) };
      openSheet(sheetMeal); break;
    }
    case 'sheet-close': closeSheet(); break;
    case 'slot': pick.slot = ds.v; renderSheet(); break;
    case 'ptab': pick.tab = ds.v; pick.scanMsg = ''; renderSheet(); if (ds.v === 'suchen') { const q = $('#foodQ'); q && q.focus(); } break;
    case 'pick-food': chooseFood(allFoods()[ds.id]); break;
    case 'pick-online': { const f = pick.online && pick.online.list.find(x => x.id === ds.id); if (f) chooseFood(f); break; }
    case 'online-search': runOnlineSearch(); break;
    case 'qty': pick.qty = String(ds.v).replace('.', ','); renderSheet(); break;
    case 'amt-back': if (pick.entryId) { closeSheet(); break; } pick.food = null; renderSheet(); break;
    case 'amt-save': saveAmount(); break;
    case 'food-edit': { const f = pick.food; pick.nf = blankFood({ ...f, kcal: String(f.kcal).replace('.', ','), p: String(f.p).replace('.', ','), c: String(f.c).replace('.', ','), f: String(f.f).replace('.', ','), serving: f.serving ? String(f.serving) : '', brand: f.brand || '', barcode: f.barcode || '' }); pick.food = null; renderSheet(); break; }
    case 'nf-back': pick.nf = null; if (pick.tab === 'neu') pick.tab = 'suchen'; renderSheet(); break;
    case 'nf-save': saveNewFood(); break;
    case 'nf-del': Store.del('foods', pick.nf.id); pick.nf = null; pick.tab = 'suchen'; renderSheet(); toast('Produkt gelöscht'); break;
    case 'code-go': handleCode($('#codeIn').value); break;
    case 'torch': setTorch(!torchOn); break;
    case 'est-go': runEstimate(); break;
    case 'est-add': addEstimate(); break;
    case 'est-rm': pick.est.items.splice(+ds.i, 1); renderSheet(); break;
    case 'est-clear-photo': if (pick.est.url) URL.revokeObjectURL(pick.est.url); pick.est.file = null; pick.est.url = ''; renderSheet(); break;
    case 'add-meal': addMealToDay(S.meals[ds.id]); break;
    case 'edit-meal': mealDraft = clone(S.meals[ds.id]); pick = null; openSheet(sheetMeal); break;
    case 'new-meal': mealDraft = { id: 'm' + rid(), name: '', items: [] }; pick = null; openSheet(sheetMeal); break;
    case 'meal-rm': mealDraft.items.splice(+ds.i, 1); renderSheet(); break;
    case 'meal-add-item': mealDraft.name = $('#mealName').value; pick = { target: 'meal', tab: 'suchen', q: '', food: null, nf: null, online: null }; openSheet(sheetPicker); break;
    case 'back-meal': pick = null; openSheet(sheetMeal); break;
    case 'meal-save': {
      mealDraft.name = $('#mealName').value.trim();
      if (!mealDraft.name) { toast('Gib der Mahlzeit einen Namen.'); break; }
      if (!mealDraft.items.length) { toast('Füge mindestens eine Zutat hinzu.'); break; }
      Store.put('meals', mealDraft.id, clone(mealDraft)); toast(`Mahlzeit „${mealDraft.name}“ gespeichert`); closeSheet(); render(); break;
    }
    case 'meal-del': Store.del('meals', mealDraft.id); closeSheet(); toast('Mahlzeit gelöscht'); break;
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f && draft) { const s = draft.exercises[+t.dataset.ex].sets[+t.dataset.set]; s[t.dataset.f] = t.value; saveDraft(); return; }
  if (t.id === 'foodQ' && pick) { pick.q = t.value; $('#foodRes').innerHTML = foodRows(t.value); return; }
  if (t.id === 'amtQty' && pick) { pick.qty = t.value; $('#amtPrev').innerHTML = previewHTML(macrosFor(pick.food, baseAmt(pick.food, num(t.value), pick.unit))); return; }
  if (t.dataset.nf && pick && pick.nf) { pick.nf[t.dataset.nf] = t.value; return; }
  if (t.dataset.pk && planEdit) { planEdit[+t.dataset.pd].exercises[+t.dataset.pi][t.dataset.pk] = t.value; return; }
  if (t.dataset.dk && planEdit) { planEdit[+t.dataset.dd][t.dataset.dk] = t.value; return; }
  if (t.id === 'libQ' && lib) { lib.q = t.value; $('#libRes').innerHTML = libRows(); return; }
  if (t.dataset.cx && lib && lib.custom) { lib.custom[t.dataset.cx] = t.value; return; }
  if (t.id === 'mealName' && mealDraft) mealDraft.name = t.value;
  if (t.dataset.rf && runDraft) { runDraft[t.dataset.rf] = t.value; const p = $('#rf-prev'); if (p) p.textContent = runPreview(); return; }
  if (t.id === 'estText' && pick && pick.est) pick.est.text = t.value;
  if (t.dataset.est != null && pick && pick.est && pick.est.items) {
    const i = +t.dataset.est, it = pick.est.items[i]; it.g = num(t.value);
    const m = estScaled(it), el = $('#est-m-' + i); if (el) el.textContent = `${fmt(m.kcal)} kcal · P ${fmt(m.p)} · K ${fmt(m.c)} · F ${fmt(m.f)}`;
    const tot = pick.est.items.reduce((a, x) => { const s = estScaled(x); return { kcal: a.kcal + s.kcal, p: a.p + s.p, c: a.c + s.c, f: a.f + s.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
    const te = $('#estTot'); if (te) te.innerHTML = previewHTML(tot);
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'amtUnit') { const f = pick.food, old = baseAmt(f, num(pick.qty), pick.unit); pick.unit = t.value;
    const q = t.value === 'l' ? old / 1000 : t.value === 'portion' ? (f.serving ? old / f.serving : 1) : old; pick.qty = String(r2(q) || (t.value === 'portion' ? 1 : 100)).replace('.', ','); renderSheet(); }
  if (t.id === 'amtSlot') pick.slot = t.value;
  if (t.id === 'chartEx') { chartEx = t.value; drawExChart(); }
  if (t.id === 'labelFile' && t.files[0] && pick && pick.nf) { readLabel(t.files[0]); return; }
  if (t.id === 'runShot' && t.files[0] && runDraft) { readRunShot(t.files[0]); return; }
  if (t.id === 'runGpx' && t.files[0] && runDraft) { readRunFile(t.files[0]); return; }
  if (t.id === 'estFile' && t.files[0] && pick && pick.est) { const E = pick.est; if (E.url) URL.revokeObjectURL(E.url); E.file = t.files[0]; E.url = URL.createObjectURL(E.file); E.text = ($('#estText') || {}).value || E.text; renderSheet(); return; }
  if (t.id === 'scanFile' && t.files[0]) {
    stopLiveScan(); const file = t.files[0];
    try { const raw = await decodeImage(file); handleCode(raw); }
    catch { if (pick) { pick.scanMsg = 'Auf dem Foto wurde kein Code erkannt. Näher ran, gutes Licht, Code gerade halten. Oder tipp die Nummer ein.'; renderSheet(); } }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'codeIn') handleCode(e.target.value);
  if (e.key === 'Enter' && e.target.id === 'foodQ') { const first = $('#foodRes [data-act="pick-food"]'); if (first) first.click(); else runOnlineSearch(); }
  if (e.key === 'Enter' && (e.target.id === 'li-pass' || e.target.id === 'li-mail')) { const b = $('[data-act="login-mail"]'); b && b.click(); }
});

/* ---------- boot ---------- */
const hideBoot = () => { $('#boot').hidden = true; };
async function bootCloud(u) {
  try { await Store.initCloud(u.uid); ready = true; loadError = ''; if (S.settings.theme) LS.set('ht-theme', S.settings.theme); applyTheme(); }
  catch (e) {
    console.error(e); ready = false;
    loadError = e && e.code === 'permission-denied' ? 'Die Datenbank verweigert den Zugriff. Sind die Firestore-Regeln eingetragen? (siehe Anleitung)' : 'Deine Daten konnten nicht geladen werden. Prüf die Internetverbindung und lade neu.';
  }
  if (draft && !draft.exercises) draft = null;
  if (draft) keepAwake();
  render(); hideBoot();
}
applyTheme();
if (appMode === 'local') { Store.initLocal(); ready = true; applyTheme(); render(); hideBoot(); }
onAuthStateChanged(auth, u => {
  user = u;
  if (appMode === 'local') return;
  if (u) bootCloud(u);
  else { ready = false; Store.reset(); render(); hideBoot(); }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW', err));
