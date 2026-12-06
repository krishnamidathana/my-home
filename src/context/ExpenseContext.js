import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { collection, doc, onSnapshot, setDoc, increment } from "firebase/firestore";
import { db } from "../firebase";

const ExpenseContext = createContext();

export const useExpense = () => {
  const context = useContext(ExpenseContext);
  if (!context) throw new Error("useExpense must be used within ExpenseProvider");
  return context;
};

export const CATEGORIES = [
  { key: "kirana",     name: "KIRANA" },
  { key: "vegetables", name: "VEGETABLES" },
  { key: "milk",       name: "MILK" },
  { key: "meat",       name: "MEAT" },
  { key: "petrol",     name: "PETROL" },
  { key: "medicine",   name: "MEDICINE" },
  { key: "others",     name: "OTHERS" },
];

// Bill dates are saved as "dd/mm/yyyy". Returns "yyyy-mm".
export const parseItemMonth = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  return `${parts[2]}-${parts[1]}`;
};

const getPrevMonth = (month) => {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};

// "yyyy-mm" in the phone's own time zone (toISOString would use UTC and be wrong
// in India between midnight and 5:30 am on the 1st).
const localMonth = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const amountOf = (item) => parseInt(item.data?.amount || 0) || 0;

// Wallet field a bill is paid from. Bills saved before payment modes existed count as digital,
// the same default the add-bill sheet uses.
const walletField = (paymentMode) => (paymentMode === "cash" ? "cashInHand" : "digitalWallet");

const WALLET_REF = doc(db, "WALLET", "main");

// Changes the wallet by an exact amount. increment() is applied by Firestore itself,
// so two people saving at once can't overwrite each other, and it works offline.
export const adjustWallet = (paymentMode, delta) => {
  if (!delta) return Promise.resolve();
  return setDoc(WALLET_REF, { [walletField(paymentMode)]: increment(delta) }, { merge: true });
};

// The wallet only tracks this month's money, so only bills from this month move it.
export const isCurrentMonthBill = (item) => parseItemMonth(item.data?.date) === localMonth();

export const ExpenseProvider = ({ children }) => {
  const currentMonth = localMonth();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const prevMonth = getPrevMonth(selectedMonth);

  const [allItems, setAllItems] = useState({});   // { kirana: [...], ... } every bill, kept live
  const [estimates, setEstimates] = useState(null);
  const [prevEstimates, setPrevEstimates] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState("");

  const onError = (err) => {
    console.error("Error loading data:", err);
    setError(
      err.code === "permission-denied"
        ? "This Google account isn't allowed to see the data."
        : "Couldn't load your data. Check your internet and reopen the app."
    );
  };

  // Live listeners. With the offline cache these answer from the phone first, then
  // Firestore sends only what changed. Saves show up straight away.
  useEffect(() => {
    const unsubs = CATEGORIES.map((cat) =>
      onSnapshot(
        collection(db, cat.name),
        (snap) => {
          setAllItems((prev) => ({
            ...prev,
            [cat.key]: snap.docs.map((d) => ({ ...d.data(), id: d.id })),
          }));
          setError("");
        },
        onError
      )
    );
    unsubs.push(onSnapshot(WALLET_REF, (snap) => setWallet(snap.exists() ? snap.data() : {}), onError));
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    setEstimates(null);
    setPrevEstimates(null);
    const unsubs = [
      onSnapshot(doc(db, "ESTIMATES", selectedMonth), (s) => setEstimates(s.exists() ? s.data() : {}), onError),
      onSnapshot(doc(db, "ESTIMATES", prevMonth), (s) => setPrevEstimates(s.exists() ? s.data() : {}), onError),
    ];
    return () => unsubs.forEach((u) => u());
  }, [selectedMonth, prevMonth]);

  // Stays true until everything has arrived. If loading fails, pages keep their placeholders
  // and show `error`, instead of showing ₹0 as if it were real.
  const loading =
    (estimates === null ||
      prevEstimates === null ||
      wallet === null ||
      CATEGORIES.some((c) => !allItems[c.key]));

  const derived = useMemo(() => {
    const categoryData = {};
    const categoryTotals = {};
    const monthlySpent = {};
    const itemNames = {};
    let prevMonthSpent = 0;

    for (const cat of CATEGORIES) {
      const items = allItems[cat.key] || [];
      const monthItems = [];
      const names = new Set();
      for (const item of items) {
        const month = parseItemMonth(item.data?.date);
        const amt = amountOf(item);
        if (month) monthlySpent[month] = (monthlySpent[month] || 0) + amt;
        if (month === selectedMonth) monthItems.push(item);
        if (month === prevMonth) prevMonthSpent += amt;
        const name = item.data?.items?.trim();
        if (name) names.add(name);
      }
      categoryData[cat.key] = monthItems;
      categoryTotals[cat.key] = monthItems.reduce((acc, item) => acc + amountOf(item), 0);
      itemNames[cat.key] = [...names].sort();
    }

    return { categoryData, categoryTotals, monthlySpent, itemNames, prevMonthSpent };
  }, [allItems, selectedMonth, prevMonth]);

  // Carry forward = previous month's (cash + digital) - previous month's total spent
  const prevBaseBudget = ((prevEstimates || {}).cash || 0) + ((prevEstimates || {}).digital || 0);
  const prevBalance = prevBaseBudget - derived.prevMonthSpent;
  const carryForward = prevBalance > 0 ? prevBalance : 0;

  const est = estimates || {};
  const spentTotal = Object.values(derived.categoryTotals).reduce((a, b) => a + b, 0);
  const baseBudget = (est.cash || 0) + (est.digital || 0);
  const totalBudget = baseBudget + carryForward;
  const balance = totalBudget - spentTotal;

  return (
    <ExpenseContext.Provider value={{
      loading,
      error,
      estimates: est,
      categoryData: derived.categoryData,
      categoryTotals: derived.categoryTotals,
      monthlySpent: derived.monthlySpent,
      itemNames: derived.itemNames,
      wallet: wallet || {},
      spentTotal,
      baseBudget,
      totalBudget,
      balance,
      carryForward,
      selectedMonth,
      setSelectedMonth,
      currentMonth,
    }}>
      {children}
    </ExpenseContext.Provider>
  );
};

export default ExpenseContext;
