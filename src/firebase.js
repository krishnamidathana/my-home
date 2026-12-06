import { initializeApp } from "firebase/app";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
} from "firebase/firestore";
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithCredential } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDzo-eivbEOnnqNPl5faKx1GVrYT-oaCEQ",
  authDomain: "expense-tracker-5f901.firebaseapp.com",
  projectId: "expense-tracker-5f901",
  storageBucket: "expense-tracker-5f901.appspot.com",
  messagingSenderId: "449401365304",
  appId: "1:449401365304:web:9f474c6ebccf7c5e4617cd",
};

const app = initializeApp(firebaseConfig);
// Keep a copy of the data on the phone: the app opens from it instantly and syncs in the background.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export const auth = getAuth(app);

// For local testing only: `REACT_APP_EMULATOR=1 npm start` uses the Firebase emulators, not real data.
if (process.env.REACT_APP_EMULATOR === "1") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  // Lets a test sign in a fake Google account on the emulator. Never present in real builds.
  window.__emulatorSignIn = (email) =>
    signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
}
