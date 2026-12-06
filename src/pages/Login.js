import React, { useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { FiLock, FiEye, FiEyeOff } from "react-icons/fi";
import { FcHome } from "react-icons/fc";

const Login = () => {
  const { login } = useAuth();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError("");
    try {
      const snap = await getDoc(doc(db, "SETTINGS", "auth"));
      const stored = snap.exists() ? snap.data().passwordHash : null;
      if (stored && password === stored) {
        login();
      } else {
        setError("Incorrect password. Try again.");
      }
    } catch {
      setError("Connection error. Check your internet.");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ background: "linear-gradient(135deg, #f5f7ff 0%, #eef1fb 100%)" }}
    >
      <div className="flex flex-col items-center mb-10">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg"
          style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)" }}
        >
          <FcHome size={32} />
        </div>
        <h1 className="text-2xl font-bold" style={{ color: "#1a1840" }}>My Home</h1>
        <p style={{ color: "#9ca3af" }} className="text-sm mt-1">Family expense tracker</p>
      </div>

      <div className="w-full max-w-sm rounded-3xl p-7"
        style={{ background: "#fff", boxShadow: "0 8px 32px rgba(99,102,241,0.13)" }}
      >
        <h2 className="text-lg font-bold mb-1" style={{ color: "#1a1840" }}>Welcome back</h2>
        <p className="text-sm mb-6" style={{ color: "#9ca3af" }}>Enter your password to continue</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <FiLock size={18} style={{ color: "#6366f1" }} />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={e => { setPassword(e.target.value); setError(""); }}
              placeholder="Enter password"
              className="w-full pl-11 pr-12 py-3.5 rounded-2xl text-sm font-medium"
              style={{ background: "#eef1fb", border: "1.5px solid #dde2f4", color: "#1a1840" }}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword(p => !p)}
              className="absolute right-4 top-1/2 -translate-y-1/2"
              style={{ color: "#9ca3af" }}
            >
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>

          {error && (
            <div className="rounded-xl px-4 py-3 text-sm" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!password || loading}
            className="w-full py-3.5 rounded-2xl font-semibold text-sm"
            style={{
              background: password ? "linear-gradient(135deg, #6366f1, #4f46e5)" : "#e0e7ff",
              color: password ? "#fff" : "#a5b4fc",
            }}
          >
            {loading ? "Checking..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
