/**
 * Konfigurasi Firebase Web App untuk SIKD Mobile.
 *
 * Anda dapat mengisi nilai di bawah ini langsung dari Firebase Console
 * (Project Settings -> Your apps -> Web app -> firebaseConfig),
 * ATAU mengaturnya melalui environment variable `EXPO_PUBLIC_FIREBASE_*`.
 */
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};
