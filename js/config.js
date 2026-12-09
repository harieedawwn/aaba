// BACKEND: 'local' (memory + localStorage, demo data) | 'firebase'
// `?demo` in the URL (before #) = safe test mode: local fake data, never touches Firestore; add `&role=admin|teacher|recorder|student|guest`.
export const DEMO = (() => { try { return new URLSearchParams(location.search).has('demo'); } catch { return false; } })();
export const BACKEND = DEMO ? 'local' : 'firebase';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCFuaMJBbWhV_amoWzevqQE2XpOwKyOrKQ',
  authDomain: 'aaba-11a3.firebaseapp.com',
  projectId: 'aaba-11a3',
  storageBucket: 'aaba-11a3.firebasestorage.app',
  messagingSenderId: '395232527734',
  appId: '1:395232527734:web:5395fa58f86504131b2657',
};

export const APP_VERSION = '0.8.1';
