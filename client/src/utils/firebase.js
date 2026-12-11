import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTHDOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECTID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGEBUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGINGSENDERID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APPID?.trim(),
};

export const isFirebaseClientConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app = null;
let auth = null;
let storage = null;
let provider = null;

if (isFirebaseClientConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  storage = getStorage(app);
  provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
} else {
  console.warn(
    "[Firebase] Missing VITE_FIREBASE_* environment variables. Google sign-in is disabled until configured."
  );
}

export { app, auth, provider, storage };
