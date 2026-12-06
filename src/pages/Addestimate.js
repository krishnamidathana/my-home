import React, { useEffect, useState } from "react";
import { doc, getDoc, runTransaction, increment } from "firebase/firestore";
import { db } from "../firebase";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.min.css";
import { FiShoppingBag, FiDroplet, FiMeh, FiPlus, FiHeart, FiZap } from "react-icons/fi";
import { BsCashStack, BsPhone } from "react-icons/bs";
import { GiFruitBowl, GiMeat } from "react-icons/gi";
import { useExpense } from "../context/ExpenseContext";

const CATEGORY_FIELDS = [
  { id: "kirana",     label: "Kirana",     icon: <FiShoppingBag className="text-amber-400" />,  color: "border-amber-500",   bgColor: "bg-amber-500/10" },
  { id: "vegetables", label: "Vegetables", icon: <GiFruitBowl className="text-emerald-400" />,  color: "border-emerald-500", bgColor: "bg-emerald-500/10" },
  { id: "milk",       label: "Milk",       icon: <FiDroplet className="text-sky-400" />,         color: "border-sky-500",     bgColor: "bg-sky-500/10" },
  { id: "meat",       label: "Meat",       icon: <GiMeat className="text-rose-400" />,           color: "border-rose-500",    bgColor: "bg-rose-500/10" },
  { id: "petrol",     label: "Petrol",     icon: <FiZap className="text-yellow-400" />,          color: "border-yellow-500",  bgColor: "bg-yellow-500/10" },
  { id: "medicine",   label: "Medicine",   icon: <FiHeart className="text-pink-400" />,          color: "border-pink-500",    bgColor: "bg-pink-500/10" },
  { id: "others",     label: "Others",     icon: <FiMeh className="text-purple-400" />,          color: "border-purple-500",  bgColor: "bg-purple-500/10" },
];

const formatMonth = (m) => {
  const [year, month] = m.split("-");
  return new Date(year, month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
};

const EMPTY_CATS = Object.fromEntries(CATEGORY_FIELDS.map(f => [f.id, ""]));

const Addestimate = () => {
  const { selectedMonth, currentMonth, carryForward } = useExpense();

  const [cash, setCash] = useState("");
  const [digital, setDigital] = useState("");
  const [categories, setCategories] = useState(EMPTY_CATS);

  // Load existing estimates for selected month
  useEffect(() => {
    const load = async () => {
      const snap = await getDoc(doc(db, "ESTIMATES", selectedMonth));
      if (snap.exists()) {
        const d = snap.data();
        setCash(d.cash || "");
        setDigital(d.digital || "");
        setCategories(Object.fromEntries(CATEGORY_FIELDS.map(f => [f.id, d[f.id] || ""])));
      } else {
        setCash("");
        setDigital("");
        setCategories(EMPTY_CATS);
      }
    };
    load();
  }, [selectedMonth]);

  const cashAmt     = parseInt(cash) || 0;
  const digitalAmt  = parseInt(digital) || 0;
  const totalBudget = cashAmt + digitalAmt + carryForward;
  const allocated   = CATEGORY_FIELDS.reduce((acc, f) => acc + (parseInt(categories[f.id]) || 0), 0);
  const remaining   = totalBudget - allocated;

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const saveData = {
        cash: cashAmt,
        digital: digitalAmt,
        totalBudget,
        ...Object.fromEntries(CATEGORY_FIELDS.map(f => [f.id, parseInt(categories[f.id]) || 0])),
      };

      const estimateRef = doc(db, "ESTIMATES", selectedMonth);
      const walletRef = doc(db, "WALLET", "main");

      // Saved as one transaction, so the budget and the wallet can't get out of step.
      await runTransaction(db, async (tx) => {
        const previous = await tx.get(estimateRef);
        tx.set(estimateRef, saveData);

        // The wallet holds this month's money, so only this month's budget moves it.
        if (selectedMonth !== currentMonth) return;

        const old = previous.exists() ? previous.data() : {};
        const firstBudgetOfMonth = !(old.cash || 0) && !(old.digital || 0);
        if (firstBudgetOfMonth) {
          // Start the month's wallet with the money entered.
          tx.set(walletRef, { cashInHand: cashAmt, digitalWallet: digitalAmt }, { merge: true });
        } else {
          // Budget changed mid-month: move the wallet by the difference only,
          // so money already spent this month stays deducted.
          tx.set(walletRef, {
            cashInHand: increment(cashAmt - (old.cash || 0)),
            digitalWallet: increment(digitalAmt - (old.digital || 0)),
          }, { merge: true });
        }
      });
      toast.success("Budget saved!", { position: "top-center", theme: "dark", autoClose: 3000 });
    } catch (err) {
      toast.error(err.message || "Failed to save", { position: "top-center", theme: "dark" });
    }
  };

  const remainingColor =
    remaining === 0 ? "text-green-400" :
    remaining < 0  ? "text-red-400"   : "text-yellow-400";

  return (
    <div className="min-h-screen bg-dark-primary p-3 md:p-6 pb-28 max-w-lg mx-auto">
      <ToastContainer />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-white">Set Budget</h1>
        <span className="text-gray-400 text-sm bg-dark-secondary px-3 py-1.5 rounded-lg">
          {formatMonth(selectedMonth)}
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4">

        {/* Cash + Digital inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-dark-secondary rounded-2xl p-4">
            <div className="flex items-center space-x-2 mb-2">
              <BsCashStack className="text-green-400" size={16} />
              <span className="text-gray-400 text-sm">Cash</span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
              <input
                type="number"
                value={cash}
                onChange={e => setCash(e.target.value)}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2.5 bg-dark-tertiary rounded-xl text-white text-lg font-bold"
              />
            </div>
          </div>
          <div className="bg-dark-secondary rounded-2xl p-4">
            <div className="flex items-center space-x-2 mb-2">
              <BsPhone className="text-blue-400" size={16} />
              <span className="text-gray-400 text-sm">Digital</span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
              <input
                type="number"
                value={digital}
                onChange={e => setDigital(e.target.value)}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2.5 bg-dark-tertiary rounded-xl text-white text-lg font-bold"
              />
            </div>
          </div>
        </div>

        {/* Total Budget summary */}
        <div className="bg-dark-secondary rounded-2xl p-4 space-y-2">
          {carryForward > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Carry Forward</span>
              <span className="text-green-400 font-medium">+₹{carryForward.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-white font-semibold">Total Budget</span>
            <span className="text-white font-bold text-xl">₹{totalBudget.toLocaleString()}</span>
          </div>
        </div>

        {/* Category inputs */}
        <div>
          <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-3">
            Distribute across categories
          </p>
          <div className="space-y-2">
            {CATEGORY_FIELDS.map(field => (
              <div
                key={field.id}
                className={`flex items-center bg-dark-secondary rounded-xl px-4 py-3 border-l-4 ${field.color}`}
              >
                <div className={`p-1.5 rounded-lg ${field.bgColor} mr-3`}>
                  {field.icon}
                </div>
                <span className="text-white text-sm flex-1">{field.label}</span>
                <div className="relative w-28">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₹</span>
                  <input
                    type="number"
                    value={categories[field.id]}
                    onChange={e => setCategories(p => ({ ...p, [field.id]: e.target.value }))}
                    placeholder="0"
                    className="w-full pl-7 pr-2 py-2 bg-dark-tertiary rounded-lg text-white text-sm text-right"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Allocated / Remaining */}
        <div className="bg-dark-secondary rounded-2xl p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Allocated</span>
            <span className="text-white font-medium">₹{allocated.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center border-t border-dark-tertiary pt-2">
            <span className="text-white font-semibold">Remaining</span>
            <span className={`font-bold text-lg ${remainingColor}`}>
              {remaining === 0 ? "₹0 ✓" : `₹${Math.abs(remaining).toLocaleString()} ${remaining < 0 ? "over" : "left"}`}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={remaining !== 0}
          className={`w-full py-4 rounded-2xl font-semibold flex items-center justify-center space-x-2 transition-all ${
            remaining === 0
              ? "bg-gradient-to-r from-accent-primary to-blue-600 text-white"
              : "bg-dark-tertiary text-gray-500 cursor-not-allowed"
          }`}
        >
          <FiPlus size={20} />
          <span>{remaining === 0 ? "Save Budget" : `Allocate ₹${Math.abs(remaining).toLocaleString()} ${remaining > 0 ? "more" : "less"}`}</span>
        </button>
      </form>
    </div>
  );
};

export default Addestimate;
