import React, { useMemo, useEffect, useState } from "react";
import {
  PieChart, Pie, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer,
} from "recharts";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useExpense } from "../context/ExpenseContext";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";

const CATEGORIES = [
  { key: "kirana",     name: "Kirana",     color: "#F59E0B" },
  { key: "vegetables", name: "Vegetables", color: "#10B981" },
  { key: "milk",       name: "Milk",       color: "#3B82F6" },
  { key: "meat",       name: "Meat",       color: "#EF4444" },
  { key: "petrol",     name: "Petrol",     color: "#EAB308" },
  { key: "medicine",   name: "Medicine",   color: "#EC4899" },
  { key: "others",     name: "Others",     color: "#8B5CF6" },
];

const formatMonth = (m) => {
  const [year, month] = m.split("-");
  return new Date(year, month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
};

// parse DD/MM/YYYY → YYYY-MM
const parseItemMonth = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  return `${parts[2]}-${parts[1]}`;
};

const SkeletonBlock = ({ h = "h-36" }) => (
  <div className={`bg-dark-secondary rounded-xl p-4 animate-pulse ${h}`} />
);

const CategoryDetailSheet = ({ cat, items, onClose }) => {
  if (!cat) return null;

  const sortedItems = [...items].sort((a, b) => {
    const parse = (d) => {
      if (!d) return 0;
      const [day, month, year] = d.split("/");
      return new Date(`${year}-${month}-${day}`).getTime();
    };
    return parse(b.data?.date) - parse(a.data?.date);
  });

  const breakdown = {};
  sortedItems.forEach(item => {
    const name = item.data?.items?.trim();
    if (!name) return;
    if (!breakdown[name]) breakdown[name] = { amount: 0, qty: 0, unit: item.data?.unit || "" };
    breakdown[name].amount += parseInt(item.data?.amount || 0);
    if (item.data?.qty) {
      breakdown[name].qty += parseFloat(item.data.qty);
      if (!breakdown[name].unit) breakdown[name].unit = item.data.unit || "";
    }
  });
  const breakdownEntries = Object.entries(breakdown).sort((a, b) => b[1].amount - a[1].amount);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end" onClick={onClose}>
      <div
        className="w-full max-w-lg mx-auto bg-dark-secondary rounded-t-3xl animate-slide-up flex flex-col"
        style={{ height: "90vh" }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 bg-gray-600 rounded-full" />
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-dark-tertiary flex-shrink-0">
          <div>
            <h2 className="text-white font-bold text-lg">{cat.name}</h2>
            <p className="text-gray-400 text-xs">{sortedItems.length} transaction{sortedItems.length !== 1 ? "s" : ""}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-dark-tertiary text-gray-400">
            <FiX size={20} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 pb-10 space-y-5">
          {sortedItems.length === 0 ? (
            <p className="text-gray-400 text-center pt-10 text-sm">No items this month</p>
          ) : (
            <>
              {/* Item-wise breakdown */}
              <div>
                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">Item Breakdown</p>
                <div className="space-y-1.5">
                  {breakdownEntries.map(([name, data]) => (
                    <div key={name} className="flex items-center justify-between bg-dark-tertiary rounded-xl px-3 py-2.5">
                      <div className="flex items-center min-w-0">
                        <div className="w-1.5 h-1.5 rounded-full mr-2 flex-shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-white text-sm font-medium truncate">{name}</span>
                      </div>
                      <div className="flex items-center space-x-3 flex-shrink-0 ml-2">
                        {data.qty > 0 && (
                          <span className="text-gray-400 text-xs">
                            {data.qty % 1 === 0 ? data.qty : data.qty.toFixed(2)} {data.unit}
                          </span>
                        )}
                        <span className="font-semibold text-sm" style={{ color: cat.color }}>
                          ₹{data.amount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transactions */}
              <div>
                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">Transactions</p>
                <div className="space-y-2">
                  {sortedItems.map((item, i) => (
                    <div key={item.id || i} className="flex items-center bg-dark-tertiary rounded-xl px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{item.data?.items}</p>
                        <p className="text-gray-400 text-xs mt-0.5">
                          {item.data?.date}
                          {item.data?.qty ? ` · ${item.data.qty} ${item.data.unit || ""}` : ""}
                          {item.data?.paymentMode ? ` · ${item.data.paymentMode}` : ""}
                        </p>
                      </div>
                      <span className="text-green-400 font-semibold text-sm ml-3">
                        ₹{parseInt(item.data?.amount || 0).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const Analytics = () => {
  const {
    loading, categoryData, categoryTotals, estimates,
    spentTotal, totalBudget, balance,
    selectedMonth, setSelectedMonth, currentMonth,
  } = useExpense();

  const [allMonthlyData, setAllMonthlyData] = useState([]);
  const [trendRange, setTrendRange] = useState(6);
  const [activeCat, setActiveCat] = useState(null);
  const [itemsExpanded, setItemsExpanded] = useState(null);

  // Fetch all items across all months for the trend chart
  useEffect(() => {
    const fetchAllMonths = async () => {
      const allCollections = ["KIRANA","VEGETABLES","MILK","MEAT","PETROL","MEDICINE","OTHERS"];
      const monthlySpent = {};
      for (const col of allCollections) {
        const snap = await getDocs(collection(db, col));
        snap.docs.forEach(d => {
          const month = parseItemMonth(d.data().data?.date);
          if (month) {
            monthlySpent[month] = (monthlySpent[month] || 0) + (parseInt(d.data().data?.amount) || 0);
          }
        });
      }
      const sorted = Object.entries(monthlySpent)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, spent]) => ({
          month,
          label: new Date(month + "-01").toLocaleString("en-IN", { month: "short", year: "2-digit" }),
          spent,
        }));
      setAllMonthlyData(sorted);
    };
    fetchAllMonths();
  }, []);

  const goPrev = () => {
    const [y, m] = selectedMonth.split("-").map(Number);
    setSelectedMonth(m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`);
  };
  const goNext = () => {
    if (selectedMonth === currentMonth) return;
    const [y, m] = selectedMonth.split("-").map(Number);
    setSelectedMonth(m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`);
  };

  // Donut chart — current month category spending
  const categoryChartData = useMemo(() =>
    CATEGORIES
      .map(cat => ({ ...cat, value: categoryTotals[cat.key] || 0 }))
      .filter(c => c.value > 0),
  [categoryTotals]);

  // Biggest spender
  const biggestCat = useMemo(() =>
    [...CATEGORIES].sort((a, b) =>
      (categoryTotals[b.key] || 0) - (categoryTotals[a.key] || 0)
    )[0],
  [categoryTotals]);


  return (
    <div className="min-h-screen bg-dark-primary p-3 md:p-6 pb-24 max-w-4xl md:mx-auto">

      {/* Header with month selector */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-white">Analytics</h1>
        <div className="flex items-center space-x-1 bg-dark-secondary rounded-xl px-2 py-1">
          <button onClick={goPrev} className="p-1 text-gray-400 hover:text-white">
            <FiChevronLeft size={16} />
          </button>
          <span className="text-white text-xs font-medium px-1 min-w-[90px] text-center">
            {formatMonth(selectedMonth)}
          </span>
          <button
            onClick={goNext}
            disabled={selectedMonth === currentMonth}
            className={`p-1 ${selectedMonth === currentMonth ? "text-gray-600" : "text-gray-400 hover:text-white"}`}
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonBlock h="h-20" />
          <SkeletonBlock h="h-12" />
          <SkeletonBlock h="h-48" />
          <SkeletonBlock h="h-48" />
          <SkeletonBlock h="h-48" />
        </div>
      ) : (
        <div className="space-y-4">

          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-dark-secondary rounded-xl p-3">
              <p className="text-gray-400 text-xs mb-1">Budget</p>
              <p className="text-white font-bold">₹{totalBudget.toLocaleString()}</p>
            </div>
            <div className="bg-dark-secondary rounded-xl p-3">
              <p className="text-gray-400 text-xs mb-1">Spent</p>
              <p className="text-blue-400 font-bold">₹{spentTotal.toLocaleString()}</p>
            </div>
            <div className="bg-dark-secondary rounded-xl p-3">
              <p className="text-gray-400 text-xs mb-1">Balance</p>
              <p className={`font-bold ${balance < 0 ? "text-red-400" : "text-cyan-400"}`}>
                {balance < 0 ? `-₹${Math.abs(balance).toLocaleString()}` : `₹${balance.toLocaleString()}`}
              </p>
            </div>
          </div>

          {/* Biggest spender */}
          {spentTotal > 0 && (
            <div className="bg-dark-secondary rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-xs">Biggest spend</p>
                <p className="text-white font-semibold">{biggestCat.name}</p>
              </div>
              <div className="text-right">
                <p className="font-bold" style={{ color: biggestCat.color }}>
                  ₹{(categoryTotals[biggestCat.key] || 0).toLocaleString()}
                </p>
                <p className="text-gray-400 text-xs">
                  {totalBudget > 0
                    ? Math.round(((categoryTotals[biggestCat.key] || 0) / spentTotal) * 100)
                    : 0}% of spent
                </p>
              </div>
            </div>
          )}

          {/* Category budget vs spent progress bars */}
          <div className="bg-dark-secondary rounded-xl p-4">
            <h2 className="text-white font-medium text-sm mb-4">Budget vs Spent</h2>
            <div className="space-y-3">
              {CATEGORIES.map(cat => {
                const budget = estimates[cat.key] || 0;
                const spent = categoryTotals[cat.key] || 0;
                if (budget === 0 && spent === 0) return null;
                const pct = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 100) : 100;
                const over = spent > budget && budget > 0;
                const items = categoryData[cat.key] || [];
                return (
                  <button
                    key={cat.key}
                    className="w-full text-left active:opacity-70"
                    onClick={() => setActiveCat({ ...cat, items })}
                  >
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-300">{cat.name}</span>
                      <span className={over ? "text-red-400" : "text-gray-400"}>
                        ₹{spent.toLocaleString()} / ₹{budget.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 bg-dark-tertiary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${budget > 0 ? pct : 100}%`,
                          backgroundColor: over ? "#EF4444" : cat.color,
                        }}
                      />
                    </div>
                    {over && (
                      <p className="text-red-400 text-xs mt-0.5">
                        Over by ₹{(spent - budget).toLocaleString()}
                      </p>
                    )}
                  </button>
                );
              })}
              {CATEGORIES.every(c => (estimates[c.key] || 0) === 0 && (categoryTotals[c.key] || 0) === 0) && (
                <p className="text-gray-500 text-sm text-center py-2">No data this month</p>
              )}
            </div>
          </div>

          {/* Donut chart */}
          <div className="bg-dark-secondary rounded-xl p-4">
            <h2 className="text-white font-medium text-sm mb-3">Spending Breakdown</h2>
            {categoryChartData.length > 0 ? (
              <div className="flex items-center">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%" cy="50%"
                      innerRadius={40}
                      outerRadius={65}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {categoryChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "8px" }}
                      formatter={(value) => `₹${value.toLocaleString()}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2 ml-2">
                  {categoryChartData.map(cat => (
                    <div key={cat.name} className="flex justify-between text-xs">
                      <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full mr-2 flex-shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-gray-300">{cat.name}</span>
                      </div>
                      <span className="text-white font-medium">₹{cat.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4 text-sm">No spending this month</p>
            )}
          </div>

          {/* Monthly trend */}
          <div className="bg-dark-secondary rounded-xl p-4">
            <h2 className="text-white font-medium text-sm mb-3">Monthly Trend</h2>
            {allMonthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={allMonthlyData.slice(-6)}>
                  <defs>
                    <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "8px" }}
                    formatter={value => [`₹${value.toLocaleString()}`, "Spent"]}
                  />
                  <Area type="monotone" dataKey="spent" stroke="#3B82F6" fill="url(#colorSpent)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-4 text-sm">No data yet</p>
            )}
          </div>

          {/* Item-wise breakdown per category */}
          {CATEGORIES.some(cat => (categoryData[cat.key] || []).length > 0) && (
            <div className="bg-dark-secondary rounded-xl p-4">
              <h2 className="text-white font-medium text-sm mb-3">Items Purchased This Month</h2>
              <div className="space-y-2">
                {CATEGORIES.map(cat => {
                  const items = categoryData[cat.key] || [];
                  if (items.length === 0) return null;

                  const breakdown = {};
                  items.forEach(item => {
                    const name = item.data?.items?.trim();
                    if (!name) return;
                    if (!breakdown[name]) breakdown[name] = { amount: 0, qty: 0, unit: item.data?.unit || "" };
                    breakdown[name].amount += parseInt(item.data?.amount || 0);
                    if (item.data?.qty) {
                      breakdown[name].qty += parseFloat(item.data.qty);
                      if (!breakdown[name].unit) breakdown[name].unit = item.data.unit || "";
                    }
                  });
                  const entries = Object.entries(breakdown).sort((a, b) => b[1].amount - a[1].amount);
                  const isOpen = itemsExpanded === cat.key;

                  return (
                    <div key={cat.key} className="bg-dark-tertiary rounded-xl overflow-hidden">
                      <button
                        className="w-full flex items-center justify-between px-3 py-3"
                        onClick={() => setItemsExpanded(p => p === cat.key ? null : cat.key)}
                      >
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                          <span className="text-white text-sm font-medium">{cat.name}</span>
                          <span className="text-gray-500 text-xs">{entries.length} item{entries.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-400 text-xs font-medium">₹{(categoryTotals[cat.key] || 0).toLocaleString()}</span>
                          <FiChevronRight
                            size={16}
                            className={`text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`}
                          />
                        </div>
                      </button>
                      {isOpen && (
                        <div className="px-3 pb-3 space-y-1.5">
                          {entries.map(([name, data]) => (
                            <div key={name} className="flex items-center justify-between bg-dark-secondary rounded-xl px-3 py-2">
                              <div className="flex items-center min-w-0">
                                <div className="w-1 h-4 rounded-full mr-2.5 flex-shrink-0" style={{ backgroundColor: cat.color }} />
                                <span className="text-gray-200 text-sm truncate">{name}</span>
                              </div>
                              <div className="flex items-center space-x-3 flex-shrink-0 ml-2">
                                {data.qty > 0 && (
                                  <span className="text-gray-400 text-xs">
                                    {data.qty % 1 === 0 ? data.qty : data.qty.toFixed(2)} {data.unit}
                                  </span>
                                )}
                                <span className="text-sm font-semibold" style={{ color: cat.color }}>
                                  ₹{data.amount.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}

      <CategoryDetailSheet
        cat={activeCat}
        items={activeCat?.items || []}
        onClose={() => setActiveCat(null)}
      />
    </div>
  );
};

export default Analytics;
