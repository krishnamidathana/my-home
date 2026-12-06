import React, { useState, useEffect, useRef } from "react";
import { FiX, FiShoppingBag, FiDroplet, FiMeh, FiCheck, FiHeart, FiZap, FiCalendar, FiChevronDown } from "react-icons/fi";
import { BsCashStack, BsPhone } from "react-icons/bs";
import { GiFruitBowl, GiMeat } from "react-icons/gi";
import { addDoc, collection } from "firebase/firestore";
import { db } from "../firebase";
import { useExpense, adjustWallet } from "../context/ExpenseContext";

const categoryConfig = {
  kirana:     { name: "Kirana",     icon: <FiShoppingBag size={24} />, collection: "KIRANA",    color: "from-amber-500 to-amber-600" },
  vegetables: { name: "Vegetables", icon: <GiFruitBowl size={24} />,   collection: "VEGETABLES", color: "from-emerald-500 to-emerald-600" },
  milk:       { name: "Milk",       icon: <FiDroplet size={24} />,     collection: "MILK",       color: "from-sky-500 to-sky-600" },
  meat:       { name: "Meat",       icon: <GiMeat size={24} />,        collection: "MEAT",       color: "from-rose-500 to-rose-600" },
  petrol:     { name: "Petrol",     icon: <FiZap size={24} />,         collection: "PETROL",     color: "from-yellow-500 to-yellow-600" },
  medicine:   { name: "Medicine",   icon: <FiHeart size={24} />,       collection: "MEDICINE",   color: "from-pink-500 to-pink-600" },
  others:     { name: "Others",     icon: <FiMeh size={24} />,         collection: "OTHERS",     color: "from-purple-500 to-purple-600" },
};

const UNITS = ["kg", "g", "ltr", "ml", "pcs", "dozen", "pack"];

// Default unit per category
const DEFAULT_UNIT = {
  kirana: "kg",
  vegetables: "kg",
  milk: "ltr",
  meat: "kg",
  petrol: "ltr",
  medicine: "pcs",
  others: "pcs",
};

// Today as "yyyy-mm-dd" in the phone's own time zone (the format a date input uses).
const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "yyyy-mm-dd" -> "dd/mm/yyyy", the format bills are saved in.
const toBillDate = (value) => {
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
};

// What the date button shows: "Today", "Yesterday" or e.g. "Fri, 4 Dec 2026".
const dateLabel = (value) => {
  const today = todayInput();
  if (value === today) return "Today";
  const [y, m, d] = value.split("-").map(Number);
  const picked = new Date(y, m - 1, d);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (picked.toDateString() === yesterday.toDateString()) return "Yesterday";
  return picked.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};

// How long the sheet waits for Firebase to confirm a save. The bill is stored on the phone
// straight away, so if there's no internet we stop waiting and it uploads by itself later.
const SAVE_WAIT_MS = 5000;
const OFFLINE_WAIT_MS = 800;

const ItemBottomSheet = ({ isOpen, category, onClose, onSuccess }) => {
  const { itemNames } = useExpense();
  const [itemName, setItemName] = useState("");
  const [amount, setAmount] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg");
  const [paymentMode, setPaymentMode] = useState("digital");
  const [date, setDate] = useState(todayInput);
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(null);
  const [error, setError] = useState("");

  // Suggestions
  const [suggestions, setSuggestions] = useState([]);   // all past item names
  const [filtered, setFiltered] = useState([]);         // filtered by current input
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggRef = useRef(null);

  // Fetch past items for this category when sheet opens
  useEffect(() => {
    if (!isOpen || !category) return;

    // Reset form
    setItemName("");
    setAmount("");
    setQty("");
    setUnit(DEFAULT_UNIT[category.id] || "pcs");
    setPaymentMode("digital");
    setDate(todayInput());
    setError("");
    setFiltered([]);

    // Past item names come from the data already loaded, so nothing is downloaded here.
    setSuggestions(itemNames[category.id] || []);
  }, [isOpen, category]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNameChange = (val) => {
    setItemName(val);
    if (val.trim().length > 0) {
      const q = val.toLowerCase();
      setFiltered(suggestions.filter(s => s.toLowerCase().includes(q)));
      setShowSuggestions(true);
    } else {
      setFiltered(suggestions);
      setShowSuggestions(true);
    }
  };

  const pickSuggestion = (name) => {
    setItemName(name);
    setShowSuggestions(false);
  };

  if (!isOpen || !category) return null;
  const config = categoryConfig[category.id];
  if (!config) return null;

  const today = todayInput();

  const handleSubmit = async () => {
    if (!itemName.trim() || !amount.trim() || loading) return;

    setLoading(true);
    setError("");
    try {
      const amt = parseInt(amount.trim());
      // The wallet only tracks this month's money, so a bill dated in an earlier month
      // counts towards that month's spending but doesn't change the wallet.
      const thisMonth = date.slice(0, 7) === today.slice(0, 7);

      // Save the bill and take its amount off the wallet together: one round trip, not several.
      const save = Promise.all([
        addDoc(collection(db, config.collection), {
          data: {
            date: toBillDate(date),
            items: itemName.trim(),
            amount: String(amt),
            paymentMode,
            ...(qty.trim() ? { qty: parseFloat(qty), unit } : {}),
          },
        }),
        thisMonth ? adjustWallet(paymentMode, -amt) : Promise.resolve(),
      ]);

      // The save only finishes once Firebase confirms it, which never happens without
      // internet. Wait a few seconds at most (less if the phone already knows it's offline).
      let timer;
      const waited = new Promise((resolve) => {
        timer = setTimeout(() => resolve("waited"), navigator.onLine ? SAVE_WAIT_MS : OFFLINE_WAIT_MS);
      });
      const result = await Promise.race([save.then(() => "saved"), waited]);
      clearTimeout(timer);
      if (result === "waited") {
        save.catch((err) => console.error("Bill didn't upload:", err));
      }

      setItemName("");
      setAmount("");
      setQty("");
      setPaymentMode("digital");
      setDate(todayInput());
      onSuccess({ offline: result === "waited" });
    } catch (err) {
      setError(err.message || "Failed to add item. Check Firestore rules.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (field) =>
    `w-full px-4 py-4 rounded-2xl bg-dark-tertiary border-2 transition-all duration-200 text-white placeholder-gray-500 focus:outline-none ${
      isFocused === field
        ? "border-accent-primary shadow-lg shadow-accent-primary/20"
        : "border-dark-tertiary"
    }`;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end"
      onClick={() => !loading && onClose()}
    >
      <div
        className="relative w-full max-w-lg mx-auto bg-dark-secondary rounded-t-3xl p-5 pb-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* While saving, cover the sheet so nothing can be changed or closed until it's done. */}
        {loading && (
          <div
            className="absolute inset-0 z-20 rounded-t-3xl flex flex-col items-center justify-center"
            style={{ background: "rgba(255,255,255,0.88)", backdropFilter: "blur(2px)" }}
            role="status"
            aria-live="polite"
          >
            <div className="w-12 h-12 rounded-full border-4 border-accent-primary border-t-transparent animate-spin mb-4" />
            <p className="text-lg font-semibold text-white">Saving, please wait...</p>
          </div>
        )}

        {/* Drag Handle */}
        <div className="flex justify-center mb-4">
          <div className="w-12 h-1.5 bg-gray-600 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-2xl bg-gradient-to-r ${config.color}`}>
              {config.icon}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Add {config.name}</h2>
              {/* Tap to pick another date. The real date input sits invisibly on top of the
                  button, so the phone's own date picker opens. Future dates can't be picked. */}
              <label className="relative inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-lg bg-dark-tertiary text-sm font-medium text-accent-primary cursor-pointer">
                <FiCalendar size={14} />
                <span>{dateLabel(date)}</span>
                <FiChevronDown size={14} />
                <input
                  type="date"
                  aria-label="Bill date"
                  value={date}
                  max={today}
                  onChange={(e) => e.target.value && setDate(e.target.value > today ? today : e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
          <button onClick={onClose} disabled={loading} className="p-2 rounded-full bg-dark-tertiary hover:bg-gray-600 transition-colors">
            <FiX className="text-white" size={22} />
          </button>
        </div>

        <div className="space-y-4">

          {/* Item Name + suggestions */}
          <div className="relative" ref={suggRef}>
            <label className="block text-sm font-medium text-gray-400 mb-2">Item Name</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => handleNameChange(e.target.value)}
              onFocus={() => {
                setIsFocused("item");
                setFiltered(itemName.trim() ? filtered : suggestions);
                setShowSuggestions(true);
              }}
              onBlur={() => {
                setIsFocused(null);
                setTimeout(() => setShowSuggestions(false), 150);
              }}
              placeholder="e.g., Rice, Salt, Oil..."
              className={inputStyle("item")}
              autoFocus
              autoComplete="off"
            />
            {showSuggestions && filtered.length > 0 && (
              <div className="absolute z-10 left-0 right-0 mt-1 bg-dark-tertiary rounded-2xl overflow-hidden shadow-xl max-h-40 overflow-y-auto">
                {filtered.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onMouseDown={() => pickSuggestion(name)}
                    className="w-full text-left px-4 py-2.5 text-white text-sm hover:bg-dark-secondary transition-colors border-b border-dark-secondary/50 last:border-0"
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quantity + Unit */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Quantity <span className="text-gray-600 font-normal">(optional)</span>
            </label>
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              onFocus={() => setIsFocused("qty")}
              onBlur={() => setIsFocused(null)}
              placeholder={`e.g., 1, 500, 2.5`}
              min="0"
              step="any"
              className={inputStyle("qty")}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {UNITS.map((u) => (
                <button
                  key={u}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                    unit === u
                      ? "bg-accent-primary text-white"
                      : "bg-dark-tertiary text-gray-400"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Amount (₹)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-success font-bold text-lg">₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onFocus={() => setIsFocused("amount")}
                onBlur={() => setIsFocused(null)}
                placeholder="0"
                className={`${inputStyle("amount")} pl-12`}
              />
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Paid from</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMode("cash")}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border-2 transition-all ${
                  paymentMode === "cash"
                    ? "border-green-500 bg-green-500/10 text-green-400"
                    : "border-dark-tertiary bg-dark-tertiary text-gray-400"
                }`}
              >
                <BsCashStack size={20} />
                <span className="font-medium">Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode("digital")}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border-2 transition-all ${
                  paymentMode === "digital"
                    ? "border-blue-500 bg-blue-500/10 text-blue-400"
                    : "border-dark-tertiary bg-dark-tertiary text-gray-400"
                }`}
              >
                <BsPhone size={20} />
                <span className="font-medium">Digital</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!itemName.trim() || !amount.trim() || loading}
            className={`w-full py-4 rounded-2xl font-semibold text-lg transition-all flex items-center justify-center space-x-2 ${
              loading
                ? "bg-gradient-to-r from-accent-primary to-blue-600 text-white opacity-70 cursor-wait"
                : itemName.trim() && amount.trim()
                ? "bg-gradient-to-r from-accent-primary to-blue-600 text-white hover:scale-[1.02] shadow-lg shadow-blue-500/25"
                : "bg-dark-tertiary text-gray-500 cursor-not-allowed"
            }`}
          >
            {loading ? (
              <>
                <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                <span>Please wait...</span>
              </>
            ) : (
              <>
                <FiCheck size={20} />
                <span>Add Item</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ItemBottomSheet;
