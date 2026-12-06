import React, { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useExpense } from "../context/ExpenseContext";
import { BsCashStack, BsPhone } from "react-icons/bs";
import { MdAccountBalanceWallet } from "react-icons/md";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

const Wallet = () => {
  const { carryForward, balance, estimates, spentTotal, loading } = useExpense();
  const [wallet, setWallet] = useState({ cashInHand: 0, digitalWallet: 0 });
  const [walletLoading, setWalletLoading] = useState(true);

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const snap = await getDoc(doc(db, "WALLET", "main"));
        if (snap.exists()) setWallet(snap.data());
      } catch (e) {
        console.error(e);
      } finally {
        setWalletLoading(false);
      }
    };
    fetchWallet();
  }, []);

  const startingCash    = estimates.cash || 0;
  const startingDigital = estimates.digital || 0;
  const currentCash     = wallet.cashInHand || 0;
  const currentDigital  = wallet.digitalWallet || 0;
  const totalRemaining  = currentCash + currentDigital;

  const spentCash    = Math.max(0, startingCash - currentCash);
  const spentDigital = Math.max(0, startingDigital - currentDigital);

  if (loading || walletLoading) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-accent-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-4 pb-28 max-w-lg mx-auto">
      <h1 className="text-xl font-bold text-white mb-5">Wallet</h1>

      {/* Total remaining hero */}
      <div className="rounded-2xl p-6 mb-4 text-center" style={{ background: "linear-gradient(135deg, #6366f1 0%, #4338ca 100%)" }}>
        <MdAccountBalanceWallet style={{ color: "rgba(199,210,254,0.9)" }} className="mx-auto mb-2" size={32} />
        <p style={{ color: "rgba(199,210,254,0.85)" }} className="text-sm mb-1">Total Remaining</p>
        <p style={{ color: "#ffffff" }} className="text-4xl font-bold">₹{totalRemaining.toLocaleString()}</p>
        <p style={{ color: "rgba(199,210,254,0.75)" }} className="text-xs mt-2">Cash + Digital</p>
      </div>

      {/* Carry forward */}
      {carryForward > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-4 mb-4 flex justify-between items-center">
          <div>
            <p className="text-green-400 text-sm font-medium">Carry Forward</p>
            <p className="text-green-500/70 text-xs">Included in this month's budget</p>
          </div>
          <span className="text-green-300 font-bold text-lg">+₹{carryForward.toLocaleString()}</span>
        </div>
      )}

      {/* Cash card */}
      <div className="bg-dark-secondary rounded-2xl p-4 mb-3">
        <div className="flex items-center space-x-2 mb-3">
          <div className="p-2 bg-green-500/10 rounded-lg">
            <BsCashStack className="text-green-400" size={16} />
          </div>
          <span className="text-white font-medium">Cash in Hand</span>
        </div>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-gray-400 text-xs mb-0.5">Remaining</p>
            <p className="text-white text-2xl font-bold">₹{currentCash.toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-gray-400 text-xs mb-0.5">Started with</p>
            <p className="text-gray-300 text-sm">₹{startingCash.toLocaleString()}</p>
            <p className="text-red-400 text-xs">-₹{spentCash.toLocaleString()} spent</p>
          </div>
        </div>
        {startingCash > 0 && (
          <div className="mt-3 h-1.5 bg-dark-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, (currentCash / startingCash) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Digital card */}
      <div className="bg-dark-secondary rounded-2xl p-4 mb-3">
        <div className="flex items-center space-x-2 mb-3">
          <div className="p-2 bg-blue-500/10 rounded-lg">
            <BsPhone className="text-blue-400" size={16} />
          </div>
          <span className="text-white font-medium">Digital Wallet</span>
        </div>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-gray-400 text-xs mb-0.5">Remaining</p>
            <p className="text-white text-2xl font-bold">₹{currentDigital.toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-gray-400 text-xs mb-0.5">Started with</p>
            <p className="text-gray-300 text-sm">₹{startingDigital.toLocaleString()}</p>
            <p className="text-red-400 text-xs">-₹{spentDigital.toLocaleString()} spent</p>
          </div>
        </div>
        {startingDigital > 0 && (
          <div className="mt-3 h-1.5 bg-dark-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, (currentDigital / startingDigital) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Budget balance */}
      <div className="bg-dark-secondary rounded-2xl p-4 flex justify-between items-center">
        <div>
          <p className="text-gray-400 text-sm">Budget Balance</p>
          <p className="text-gray-500 text-xs">Total budget - total spent</p>
        </div>
        <span className={`font-bold text-lg ${balance < 0 ? "text-red-400" : "text-cyan-400"}`}>
          {balance < 0 ? `-₹${Math.abs(balance).toLocaleString()}` : `₹${balance.toLocaleString()}`}
        </span>
      </div>

      <Link
        to="/addestimate"
        className="mt-4 w-full flex items-center justify-between bg-dark-secondary rounded-2xl px-5 py-4 border border-dark-tertiary"
      >
        <div>
          <p className="text-white font-medium text-sm">Set this month's budget</p>
          <p className="text-gray-400 text-xs mt-0.5">Enter cash, digital & category amounts</p>
        </div>
        <FiArrowRight className="text-gray-400" size={20} />
      </Link>
    </div>
  );
};

export default Wallet;
