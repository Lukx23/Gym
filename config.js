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
