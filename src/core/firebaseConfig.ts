/**
 * Konfigurasi Firebase Web App untuk SIKD Mobile (project: sikd-mobile-c699c).
 * Nilai env var EXPO_PUBLIC_FIREBASE_* akan diutamakan jika tersedia.
 */
export const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyD6VQ3g4gRnGjbarRx5RhiglbuxTfIxhi8',
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'sikd-mobile-c699c.firebaseapp.com',
  projectId:
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'sikd-mobile-c699c',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'sikd-mobile-c699c.firebasestorage.app',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '435502674810',
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    '1:435502674810:web:6e9c068b39789284d51cc3',
  measurementId: 'G-5W79FZQRFX',
};
