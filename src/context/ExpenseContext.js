import React, { createContext, useContext, useState, useEffect } from "react";
import { collection, getDocs, getDoc, doc } from "firebase/firestore";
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

const parseItemMonth = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  return `${parts[2]}-${parts[1]}`;
};

const getPrevMonth = (month) => {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};

export const ExpenseProvider = ({ children }) => {
  const currentMonth = new Date().toISOString().substring(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [loading, setLoading] = useState(true);
  const [estimates, setEstimates] = useState({});
  const [categoryData, setCategoryData] = useState(
    Object.fromEntries(CATEGORIES.map(c => [c.key, []]))
  );
  const [categoryTotals, setCategoryTotals] = useState(
    Object.fromEntries(CATEGORIES.map(c => [c.key, 0]))
  );
  const [carryForward, setCarryForward] = useState(0);
  const [wallet, setWallet] = useState({ cashInHand: 0, digitalWallet: 0 });

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const prevMonth = getPrevMonth(selectedMonth);

      const [estimatesDoc, prevEstDoc, walletDoc] = await Promise.all([
        getDoc(doc(db, "ESTIMATES", selectedMonth)),
        getDoc(doc(db, "ESTIMATES", prevMonth)),
        getDoc(doc(db, "WALLET", "main")),
      ]);

      const estimatesData = estimatesDoc.exists() ? estimatesDoc.data() : {};
      setEstimates(estimatesData);

      if (walletDoc.exists()) setWallet(walletDoc.data());

      // Carry forward = previous month's (cash + digital) - previous month's total spent
      const prevEst = prevEstDoc.exists() ? prevEstDoc.data() : {};
      const prevBaseBudget = (prevEst.cash || 0) + (prevEst.digital || 0);

      const newCategoryData = {};
      const newCategoryTotals = {};
      let prevMonthSpent = 0;

      for (const cat of CATEGORIES) {
        const snapshot = await getDocs(collection(db, cat.name));
        const allItems = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));

        const items = allItems.filter(
          item => parseItemMonth(item.data?.date) === selectedMonth
        );
        const total = items.reduce(
          (acc, item) => acc + parseInt(item.data?.amount || 0), 0
        );
        newCategoryData[cat.key] = items;
        newCategoryTotals[cat.key] = total;

        allItems
          .filter(item => parseItemMonth(item.data?.date) === prevMonth)
          .forEach(item => {
            prevMonthSpent += parseInt(item.data?.amount || 0);
          });
      }

      const prevBalance = prevBaseBudget - prevMonthSpent;
      setCarryForward(prevBalance > 0 ? prevBalance : 0);
      setCategoryData(newCategoryData);
      setCategoryTotals(newCategoryTotals);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [selectedMonth]);

  const spentTotal = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
  const baseBudget = (estimates.cash || 0) + (estimates.digital || 0);
  const totalBudget = baseBudget + carryForward;
  const balance = totalBudget - spentTotal;

  return (
    <ExpenseContext.Provider value={{
      loading,
      estimates,
      categoryData,
      categoryTotals,
      wallet,
      refresh: fetchAllData,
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
