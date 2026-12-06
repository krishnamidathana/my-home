import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FiPlus, FiHome, FiBarChart2, FiCreditCard } from "react-icons/fi";
import { MdAccountBalanceWallet } from "react-icons/md";

const BottomNav = ({ onAddClick }) => {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: "/dashboard",  icon: FiHome,                  label: "Home" },
    { path: "/analytics",  icon: FiBarChart2,              label: "Stats" },
    { path: "/chitfunds",  icon: FiCreditCard,             label: "Chit" },
    { path: "/wallet",     icon: MdAccountBalanceWallet,   label: "Wallet" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pb-safe"
      style={{
        background: "rgba(255,255,255,0.88)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(99,102,241,0.1)",
        boxShadow: "0 -4px 24px rgba(99,102,241,0.08)",
      }}
    >
      <div className="flex items-center justify-between px-4 py-2 max-w-lg md:max-w-7xl mx-auto">
        {/* Add button */}
        <button
          onClick={onAddClick}
          className="p-3 rounded-xl hover:scale-105 transition-transform shadow-lg"
          style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)" }}
          title="Add"
        >
          <FiPlus color="#fff" size={22} />
        </button>

        {/* Nav items */}
        <div className="flex items-center space-x-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative flex flex-col items-center px-3 py-1.5 rounded-xl transition-all"
              >
                {active && (
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-1 rounded-full"
                    style={{ background: "#6366f1" }} />
                )}
                <div className="p-1 rounded-lg" style={{ background: active ? "rgba(99,102,241,0.1)" : "transparent" }}>
                  <Icon size={20} color={active ? "#6366f1" : "#9ca3af"} />
                </div>
                <span className="text-xs mt-0.5 font-medium" style={{ color: active ? "#6366f1" : "#9ca3af" }}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BottomNav;
