// Öffentliche Firebase-Konfiguration (darf im Code stehen; geschützt wird über die Firestore-Regeln).
export const firebaseConfig = {
  apiKey: 'AIzaSyDu_YLiY5gh9xb_-AQBDwrAP0EX0Sw0Dsc',
  authDomain: 'gym-tracking-b10e7.firebaseapp.com',
  projectId: 'gym-tracking-b10e7',
  storageBucket: 'gym-tracking-b10e7.firebasestorage.app',
  messagingSenderId: '670422744138',
  appId: '1:670422744138:web:7729e0227a6ac0feeafab3'
};

// Optional: öffentlicher Web-Push-Schlüssel aus Firebase → Projekteinstellungen → Cloud Messaging → Web-Push-Zertifikate.
// Leer lassen = Firebase nimmt seinen Standardschlüssel.
export const VAPID_KEY = '';

// Gemini-Modelle für das Auslesen von Nährwerttabellen (Firebase AI Logic, kostenloser Gemini-Developer-Tarif).
// Das erste, das antwortet, wird genommen.
// App Check (Google Cloud Fraud Defense / reCAPTCHA Enterprise, öffentlicher Websiteschlüssel): beweist Firebase, dass Anfragen von dieser App kommen.
export const APP_CHECK_SITE_KEY = '6LdzpT0uAAAAANOoTpSovQA_sQvXScKv8hhuwmTx';

export const AI_MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
