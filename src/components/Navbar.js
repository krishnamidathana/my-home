import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FcHome } from "react-icons/fc";
import { FiLogOut } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { logout } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  return (
    <>
      <div className="w-full px-4 md:px-10 h-14 md:h-16 fixed top-0 left-0 z-50 flex items-center"
        style={{
          background: "rgba(255,255,255,0.88)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(99,102,241,0.1)",
          boxShadow: "0 2px 16px rgba(99,102,241,0.07)",
        }}
      >
        <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
          <Link to="/dashboard">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg,#6366f1,#4f46e5)" }}>
                <FcHome className="text-lg" />
              </div>
              <h1 className="text-lg md:text-xl font-bold" style={{ color: "#1a1840", letterSpacing: "-0.3px" }}>My Home</h1>
            </div>
          </Link>

          <button
            onClick={() => setShowMenu(p => !p)}
            className="p-2 rounded-xl transition-all"
            style={{ background: showMenu ? "#eef1fb" : "transparent" }}
          >
            <FiLogOut size={18} style={{ color: "#6366f1" }} />
          </button>
        </div>
      </div>

      {/* Logout confirmation */}
      {showMenu && (
        <div className="fixed top-14 right-4 z-50 rounded-2xl overflow-hidden"
          style={{ background: "#fff", boxShadow: "0 8px 24px rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.1)", minWidth: 160 }}
        >
          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-3.5 text-sm hover:bg-red-50 transition-colors"
            style={{ color: "#dc2626" }}
          >
            <FiLogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      )}

      {showMenu && <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />}
    </>
  );
};

export default Navbar;
