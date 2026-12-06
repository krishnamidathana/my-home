import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const SESSION_KEY = "myhome_session";

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const session = localStorage.getItem(SESSION_KEY);
    setIsLoggedIn(session === "authenticated");
    setChecking(false);
  }, []);

  const login = () => {
    localStorage.setItem(SESSION_KEY, "authenticated");
    setIsLoggedIn(true);
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setIsLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, login, logout, checking }}>
      {children}
    </AuthContext.Provider>
  );
};
