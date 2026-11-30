// Runs every 15 minutes on GitHub Actions. Sends training and tracking reminders via Firebase Cloud Messaging.
import admin from 'firebase-admin';

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
if (!sa.project_id) { console.log('FIREBASE_SERVICE_ACCOUNT fehlt – nichts zu tun.'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const fcm = admin.messaging();
const APP_URL = process.env.APP_URL || '';
const WINDOW_MIN = 180; // still send if the run is up to 3 h late

const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function localNow(tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(new Date()).map(p => [p.type, p.value]));
  return { today: `${parts.year}-${parts.month}-${parts.day}`, mins: (+parts.hour % 24) * 60 + +parts.minute, wd: WD[parts.weekday] };
}
const due = (now, hhmm) => { const [h, m] = String(hhmm || '').split(':').map(Number); if (isNaN(h)) return false; const t = h * 60 + (m || 0); return now.mins >= t && now.mins - t < WINDOW_MIN; };

const pushSnap = await db.collection('push').get();
let sent = 0;
for (const pdoc of pushSnap.docs) {
  const c = pdoc.data(); const uid = pdoc.id;
  const tokens = c.tokens || [];
  if (!tokens.length) continue;
  const now = localNow(c.tz || 'Europe/Berlin');
  const updates = {}; const msgs = [];

  if (c.train?.on && (c.train.days || []).includes(now.wd) && due(now, c.train.time) && c.train.last !== now.today) {
    updates['train.last'] = now.today;
    const last = await db.collection(`users/${uid}/workouts`).orderBy('date', 'desc').limit(1).get();
    const trainedToday = !last.empty && String(last.docs[0].data().date || '').startsWith(now.today);
    if (!trainedToday) {
      const s = (await db.doc(`users/${uid}`).get()).data()?.settings;
      const day = s?.plan?.find(p => p.id === s.nextDay) || s?.plan?.[0];
      msgs.push({ tag: 'train', title: day ? `Heute Training: ${day.name}` : 'Heute ist Trainingstag',
        body: day ? `${day.focus ? day.focus + ' · ' : ''}${day.exercises.length} Übungen. Deine Gewichte sind schon berechnet.` : 'Ab ins Gym!' });
    }
  }

  if (c.track?.on && due(now, c.track.time) && c.track.last !== now.today) {
    updates['track.last'] = now.today;
    const s = (await db.doc(`users/${uid}`).get()).data()?.settings;
    const goal = s?.goals?.kcal || 0;
    const entries = (await db.doc(`users/${uid}/days/${now.today}`).get()).data()?.entries || [];
    const kcal = entries.reduce((a, e) => a + (e.kcal || 0), 0);
    if (!entries.length) msgs.push({ tag: 'track', title: 'Essen eintragen?', body: 'Du hast heute noch nichts eingetragen. Dauert eine Minute.' });
    else if (goal && kcal < goal * 0.8) msgs.push({ tag: 'track', title: 'Fehlt noch was?', body: `Erst ${Math.round(kcal)} von ${goal} kcal eingetragen.` });
  }

  const bad = new Set();
  for (const m of msgs) {
    const res = await fcm.sendEachForMulticast({
      tokens,
      webpush: {
        notification: { title: m.title, body: m.body, icon: APP_URL + 'icons/icon-192.png', badge: APP_URL + 'icons/icon-192.png', tag: m.tag },
        ...(APP_URL ? { fcmOptions: { link: APP_URL } } : {})
      }
    });
    res.responses.forEach((r, i) => {
      if (r.success) sent++;
      else if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'].includes(r.error?.code)) bad.add(tokens[i]);
      else console.warn('Senden fehlgeschlagen:', r.error?.code);
    });
  }
  if (bad.size) updates.tokens = admin.firestore.FieldValue.arrayRemove(...bad);
  if (Object.keys(updates).length) await pdoc.ref.update(updates);
}
console.log(`Fertig. ${sent} Nachricht(en) verschickt.`);
