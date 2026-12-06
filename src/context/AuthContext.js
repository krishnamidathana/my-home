import React, { createContext, useContext, useState, useEffect } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { clearIndexedDbPersistence, terminate } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// The old password login kept its session under this key. Clear it so it can't linger.
const OLD_SESSION_KEY = "myhome_session";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    localStorage.removeItem(OLD_SESSION_KEY);
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setChecking(false);
    });
  }, []);

  // Google sign-in. Falls back to a full-page redirect when the phone blocks the pop-up.
  const login = async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      if (
        error.code === "auth/popup-blocked" ||
        error.code === "auth/operation-not-supported-in-this-environment"
      ) {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw error;
    }
  };

  // Signing out also wipes the copy of the data kept on this device, so the next
  // person to use it can't see it. Reloading starts Firestore fresh.
  const logout = async () => {
    await signOut(auth);
    try {
      await terminate(db);
      await clearIndexedDbPersistence(db);
    } catch (e) {
      console.error("Couldn't clear the offline data:", e);
    }
    window.location.reload();
  };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn: !!user, login, logout, checking }}>
      {children}
    </AuthContext.Provider>
  );
};
