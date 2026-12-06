import React, { useState } from "react";
import { deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useExpense, adjustWallet, isCurrentMonthBill } from "../context/ExpenseContext";
import { RiDeleteBin6Fill } from "react-icons/ri";
import { FiShoppingBag, FiDroplet, FiX, FiChevronLeft, FiChevronRight, FiHeart, FiZap, FiEdit2, FiCheck } from "react-icons/fi";
import { GiFruitBowl, GiMeat } from "react-icons/gi";

const UNITS = ["kg", "g", "ltr", "ml", "pcs", "dozen", "pack"];

const categoryConfig = {
  kirana:     { name: "Kirana",     collection: "KIRANA",    icon: <FiShoppingBag size={20} />, iconSmall: <FiShoppingBag size={14} />, color: "#F59E0B" },
  vegetables: { name: "Vegetables", collection: "VEGETABLES", icon: <GiFruitBowl size={20} />,  iconSmall: <GiFruitBowl size={14} />,  color: "#10B981" },
  milk:       { name: "Milk",       collection: "MILK",       icon: <FiDroplet size={20} />,    iconSmall: <FiDroplet size={14} />,    color: "#3B82F6" },
  meat:       { name: "Meat",       collection: "MEAT",       icon: <GiMeat size={20} />,       iconSmall: <GiMeat size={14} />,       color: "#EF4444" },
  petrol:     { name: "Petrol",     collection: "PETROL",     icon: <FiZap size={20} />,        iconSmall: <FiZap size={14} />,        color: "#EAB308" },
  medicine:   { name: "Medicine",   collection: "MEDICINE",   icon: <FiHeart size={20} />,      iconSmall: <FiHeart size={14} />,      color: "#EC4899" },
  others:     { name: "Others",     collection: "OTHERS",     icon: <FiDroplet size={20} />,    iconSmall: <FiDroplet size={14} />,    color: "#8B5CF6" },
};

const CATEGORY_ORDER = ["kirana", "vegetables", "milk", "meat", "petrol", "medicine", "others"];

const SkeletonRing = () => (
  <div className="w-28 h-28 rounded-full bg-dark-tertiary animate-pulse mx-auto" />
);

const SkeletonCard = () => (
  <div className="bg-dark-secondary rounded-2xl p-4 animate-pulse">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-dark-tertiary" />
        <div>
          <div className="w-20 h-4 bg-dark-tertiary rounded mb-1" />
          <div className="w-12 h-3 bg-dark-tertiary rounded" />
        </div>
      </div>
      <div className="text-right">
        <div className="w-16 h-5 bg-dark-tertiary rounded mb-1" />
        <div className="w-12 h-3 bg-dark-tertiary rounded" />
      </div>
    </div>
    <div className="h-1.5 bg-dark-tertiary rounded-full mb-3" />
    <div className="flex justify-between">
      <div className="w-14 h-8 bg-dark-tertiary rounded" />
      <div className="w-14 h-8 bg-dark-tertiary rounded" />
    </div>
  </div>
);

const ConcentricRings = ({ budget, spent, balance }) => {
  const percentage = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const outerRadius = 60, middleRadius = 45, innerRadius = 30, ringWidth = 10;
  const middleCircum = 2 * Math.PI * middleRadius;
  const innerCircum = 2 * Math.PI * innerRadius;
  const spentRatio = Math.min(percentage / 100, 1);
  const balanceRatio = budget > 0 ? Math.min(Math.max(balance, 0) / budget, 1) : 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-36 h-36">
        <svg className="w-36 h-36 transform -rotate-90">
          <circle cx="72" cy="72" r={outerRadius} stroke="#e0e7ff" strokeWidth={ringWidth} fill="none" />
          <circle cx="72" cy="72" r={middleRadius} stroke="#e0e7ff" strokeWidth={ringWidth} fill="none" />
          <circle cx="72" cy="72" r={innerRadius}  stroke="#e0e7ff" strokeWidth={ringWidth} fill="none" />
          <circle cx="72" cy="72" r={middleRadius} stroke="#6366f1" strokeWidth={ringWidth} fill="none"
            strokeDasharray={middleCircum} strokeDashoffset={middleCircum * (1 - spentRatio)} strokeLinecap="round" />
          <circle cx="72" cy="72" r={innerRadius} stroke="#06B6D4" strokeWidth={ringWidth} fill="none"
            strokeDasharray={innerCircum} strokeDashoffset={innerCircum * (1 - balanceRatio)} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span style={{ color: "#1a1840" }} className="font-bold text-2xl">{percentage}%</span>
          <span style={{ color: "#9ca3af" }} className="text-xs">Spent</span>
        </div>
      </div>
      <div className="flex justify-center gap-4 mt-3">
        <div className="text-center">
          <span className="block w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: "#e0e7ff" }} />
          <span style={{ color: "#9ca3af" }} className="text-xs">Budget</span>
          <p style={{ color: "#1a1840" }} className="text-sm font-medium">₹{budget.toLocaleString()}</p>
        </div>
        <div className="text-center">
          <span className="block w-3 h-3 rounded-full bg-indigo-500 mx-auto mb-1" />
          <span style={{ color: "#9ca3af" }} className="text-xs">Spent</span>
          <p className="text-indigo-500 text-sm font-medium">₹{spent.toLocaleString()}</p>
        </div>
        <div className="text-center">
          <span className="block w-3 h-3 rounded-full bg-cyan-500 mx-auto mb-1" />
          <span style={{ color: "#9ca3af" }} className="text-xs">Balance</span>
          <p className={`text-sm font-medium ${balance < 0 ? "text-red-500" : "text-cyan-500"}`}>
            {balance < 0 ? `-₹${Math.abs(balance).toLocaleString()}` : `₹${balance.toLocaleString()}`}
          </p>
        </div>
      </div>
    </div>
  );
};

const CategoryDetailSheet = ({ categoryId, onClose, categoryData, estimates, categoryTotals, deleteItem }) => {
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  if (!categoryId) return null;
  const config = categoryConfig[categoryId];
  const items = categoryData[categoryId] || [];
  const estimate = estimates[categoryId] || 0;
  const spent = categoryTotals[categoryId] || 0;
  const balance = estimate - spent;

  const sortedItems = [...items].sort((a, b) => {
    const parse = (d) => {
      if (!d) return 0;
      const [day, month, year] = d.split("/");
      return new Date(`${year}-${month}-${day}`).getTime();
    };
    return parse(b.data?.date) - parse(a.data?.date);
  });

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({
      items: item.data?.items || "",
      amount: item.data?.amount || "",
      qty: item.data?.qty || "",
      unit: item.data?.unit || "kg",
      paymentMode: item.data?.paymentMode || "digital",
    });
  };

  const saveEdit = async (item) => {
    setSaving(true);
    try {
      // Move the wallet by exactly what changed: give back the old amount, take the new one.
      const oldAmt = parseInt(item.data?.amount) || 0;
      const newAmt = parseInt(editForm.amount) || 0;
      const oldMode = item.data?.paymentMode || "digital";
      const newMode = editForm.paymentMode;
      const walletChanges = !isCurrentMonthBill(item) ? []
        : oldMode === newMode ? [adjustWallet(newMode, oldAmt - newAmt)]
        : [adjustWallet(oldMode, oldAmt), adjustWallet(newMode, -newAmt)];

      await Promise.all([...walletChanges, updateDoc(doc(db, config.collection, item.id), {
        data: {
          ...item.data,
          items: editForm.items.trim(),
          amount: String(parseInt(editForm.amount) || 0),
          ...(editForm.qty ? { qty: parseFloat(editForm.qty), unit: editForm.unit } : { qty: null, unit: null }),
          paymentMode: editForm.paymentMode,
        },
      })]);
      setEditingId(null);
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end" onClick={onClose}>
      <div
        className="w-full max-w-lg mx-auto bg-dark-secondary rounded-t-3xl animate-slide-up flex flex-col"
        style={{ height: "90vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 bg-gray-600 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-dark-tertiary flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: `${config.color}25` }}>
              <span style={{ color: config.color }}>{config.icon}</span>
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">{config.name}</h2>
              <p className="text-gray-400 text-xs">{items.length} item{items.length !== 1 ? "s" : ""}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-dark-tertiary text-gray-400 hover:text-white">
            <FiX size={20} />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 px-5 py-4 flex-shrink-0">
          <div className="bg-dark-tertiary rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs mb-1">Estimate</p>
            <p className="text-white font-bold text-sm">₹{estimate.toLocaleString()}</p>
          </div>
          <div className="bg-dark-tertiary rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs mb-1">Spent</p>
            <p className="text-green-400 font-bold text-sm">₹{spent.toLocaleString()}</p>
          </div>
          <div className="bg-dark-tertiary rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs mb-1">Balance</p>
            <p className={`font-bold text-sm ${balance < 0 ? "text-red-400" : "text-cyan-400"}`}>
              {balance < 0 ? `-₹${Math.abs(balance).toLocaleString()}` : `₹${balance.toLocaleString()}`}
            </p>
          </div>
        </div>

        {/* Label */}
        <div className="px-5 pb-2 flex-shrink-0">
          <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Transactions</p>
        </div>

        {/* Scrollable list */}
        <div className="overflow-y-auto flex-1 px-5 pb-10">
          {sortedItems.length > 0 ? (
            <div className="space-y-2">
              {sortedItems.map((item) => (
                <div key={item.id} className="bg-dark-tertiary rounded-xl overflow-hidden">
                  {editingId === item.id ? (
                    /* Edit form */
                    <div className="p-3 space-y-2">
                      <input
                        value={editForm.items}
                        onChange={e => setEditForm(p => ({ ...p, items: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-dark-secondary text-white text-sm"
                        placeholder="Item name"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={editForm.amount}
                          onChange={e => setEditForm(p => ({ ...p, amount: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-dark-secondary text-white text-sm"
                          placeholder="Amount ₹"
                        />
                        <input
                          type="number"
                          value={editForm.qty}
                          onChange={e => setEditForm(p => ({ ...p, qty: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-dark-secondary text-white text-sm"
                          placeholder="Qty (optional)"
                          step="any"
                        />
                      </div>
                      {editForm.qty ? (
                        <div className="flex flex-wrap gap-1.5">
                          {UNITS.map(u => (
                            <button
                              key={u}
                              type="button"
                              onMouseDown={e => e.preventDefault()}
                              onClick={() => setEditForm(p => ({ ...p, unit: u }))}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium ${editForm.unit === u ? "bg-accent-primary text-white" : "bg-dark-secondary text-gray-400"}`}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      ) : null}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setEditForm(p => ({ ...p, paymentMode: "cash" }))}
                          className={`py-2 rounded-lg text-xs font-medium border ${editForm.paymentMode === "cash" ? "border-green-500 text-green-400 bg-green-500/10" : "border-dark-secondary text-gray-400 bg-dark-secondary"}`}
                        >
                          Cash
                        </button>
                        <button
                          onClick={() => setEditForm(p => ({ ...p, paymentMode: "digital" }))}
                          className={`py-2 rounded-lg text-xs font-medium border ${editForm.paymentMode === "digital" ? "border-blue-500 text-blue-400 bg-blue-500/10" : "border-dark-secondary text-gray-400 bg-dark-secondary"}`}
                        >
                          Digital
                        </button>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex-1 py-2 rounded-lg bg-dark-secondary text-gray-400 text-sm"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => saveEdit(item)}
                          disabled={saving}
                          className="flex-1 py-2 rounded-lg bg-accent-primary text-white text-sm font-medium flex items-center justify-center space-x-1"
                        >
                          <FiCheck size={14} />
                          <span>{saving ? "Saving..." : "Save"}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Normal row */
                    <div className="flex items-center px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{item.data?.items}</p>
                        <p className="text-gray-400 text-xs mt-0.5">
                          {item.data?.date}
                          {item.data?.qty ? ` · ${item.data.qty} ${item.data.unit || ""}` : ""}
                          {item.data?.paymentMode ? ` · ${item.data.paymentMode}` : ""}
                        </p>
                      </div>
                      <span className="text-green-400 font-semibold text-sm mx-3">
                        ₹{parseInt(item.data?.amount || 0).toLocaleString()}
                      </span>
                      <button
                        onClick={() => startEdit(item)}
                        className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 flex-shrink-0 mr-1"
                      >
                        <FiEdit2 size={13} />
                      </button>
                      <button
                        onClick={() => deleteItem(categoryId, item.id)}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 flex-shrink-0"
                      >
                        <RiDeleteBin6Fill size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="text-5xl mb-3 flex justify-center" style={{ color: config.color }}>
                {config.icon}
              </div>
              <p className="text-gray-400 text-sm">No items this month</p>
              <p className="text-gray-500 text-xs mt-1">Tap + to add expenses</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const formatMonth = (m) => {
  const [year, month] = m.split("-");
  return new Date(year, month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
};

const Viewbills = () => {
  const {
    loading, estimates, categoryData, categoryTotals,
    spentTotal, totalBudget, balance, carryForward,
    selectedMonth, setSelectedMonth, currentMonth, error,
  } = useExpense();

  const [activeCategory, setActiveCategory] = useState(null);

  const goPrevMonth = () => {
    const [y, m] = selectedMonth.split("-").map(Number);
    setSelectedMonth(m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`);
  };

  const goNextMonth = () => {
    if (selectedMonth === currentMonth) return;
    const [y, m] = selectedMonth.split("-").map(Number);
    setSelectedMonth(m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`);
  };

  const deleteItem = async (categoryId, itemId) => {
    const shouldDelete = window.confirm("Delete this item?");
    if (shouldDelete) {
      try {
        const config = categoryConfig[categoryId];
        const item = (categoryData[categoryId] || []).find(i => i.id === itemId);
        // Give the bill's amount back to the wallet it was paid from.
        const refund = item && isCurrentMonthBill(item)
          ? adjustWallet(item.data?.paymentMode || "digital", parseInt(item.data?.amount) || 0)
          : null;
        await Promise.all([deleteDoc(doc(db, config.collection, itemId)), refund]);
        setActiveCategory(null);
      } catch (error) {
        console.error("Error deleting:", error);
      }
    }
  };

  return (
    <div className="min-h-screen bg-dark-primary p-3 md:p-6 pb-24 max-w-4xl md:mx-auto">
      {/* Header with month selector */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <div className="flex items-center space-x-1 bg-dark-secondary rounded-xl px-2 py-1">
          <button onClick={goPrevMonth} className="p-1 text-gray-400 hover:text-white">
            <FiChevronLeft size={16} />
          </button>
          <span className="text-white text-xs font-medium px-1 min-w-[90px] text-center">
            {formatMonth(selectedMonth)}
          </span>
          <button
            onClick={goNextMonth}
            disabled={selectedMonth === currentMonth}
            className={`p-1 ${selectedMonth === currentMonth ? "text-gray-600" : "text-gray-400 hover:text-white"}`}
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl px-4 py-3 mb-3 text-sm" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
          {error}
        </div>
      )}

      {/* Ring chart */}
      <div className="bg-dark-secondary rounded-xl p-5 mb-3">
        {loading ? <SkeletonRing /> : (
          <ConcentricRings budget={totalBudget} spent={spentTotal} balance={balance} />
        )}
      </div>

      {/* Carry forward banner */}
      {!loading && carryForward > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2.5 mb-3 flex items-center justify-between">
          <span className="text-green-400 text-sm">Carry forward from last month</span>
          <span className="text-green-300 font-bold text-sm">+₹{carryForward.toLocaleString()}</span>
        </div>
      )}

      {/* Category cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6, 7].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="space-y-3">
          {CATEGORY_ORDER.map((catId) => {
            const config = categoryConfig[catId];
            const estimate = estimates[catId] || 0;
            const spent = categoryTotals[catId] || 0;
            const catBalance = estimate - spent;
            const itemCount = (categoryData[catId] || []).length;
            const pct = estimate > 0 ? Math.min((spent / estimate) * 100, 100) : 0;
            const over = spent > estimate && estimate > 0;

            return (
              <button
                key={catId}
                onClick={() => setActiveCategory(catId)}
                className="w-full text-left active:scale-[0.98] transition-transform"
              >
                <div
                  className="rounded-2xl overflow-hidden"
                  style={{
                    background: "#ffffff",
                    border: `1.5px solid ${config.color}25`,
                    boxShadow: `0 2px 12px ${config.color}18, 0 1px 4px rgba(0,0,0,0.05)`,
                  }}
                >
                  {/* Colored top accent bar */}
                  <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${config.color}, ${config.color}88)` }} />

                  <div className="p-4">
                    {/* Row 1: icon + name + amount */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${config.color}15` }}
                        >
                          <span style={{ color: config.color }}>{config.icon}</span>
                        </div>
                        <div>
                          <p style={{ color: "#1a1840" }} className="font-bold text-base leading-tight">{config.name}</p>
                          <p className="text-xs mt-0.5" style={{ color: `${config.color}99` }}>
                            {itemCount} purchase{itemCount !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p style={{ color: "#1a1840" }} className="font-bold text-xl leading-tight">
                          ₹{spent.toLocaleString()}
                        </p>
                        <p style={{ color: "#9ca3af" }} className="text-xs mt-0.5">
                          {estimate > 0 ? `of ₹${estimate.toLocaleString()}` : "no budget"}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mb-3">
                      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${config.color}15` }}>
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: estimate > 0 ? `${pct}%` : spent > 0 ? "100%" : "0%",
                            background: over ? "#EF4444" : `linear-gradient(90deg, ${config.color}, ${config.color}cc)`,
                          }}
                        />
                      </div>
                      {estimate > 0 && (
                        <div className="flex justify-between mt-1">
                          <span style={{ color: "#9ca3af" }} className="text-xs">{Math.round(pct)}% used</span>
                          {over
                            ? <span className="text-red-500 text-xs font-medium">Over ₹{(spent - estimate).toLocaleString()}</span>
                            : <span style={{ color: config.color }} className="text-xs font-medium">₹{catBalance.toLocaleString()} left</span>
                          }
                        </div>
                      )}
                    </div>

                    {/* Budget / Balance chips */}
                    <div className="flex space-x-2">
                      <div className="flex-1 rounded-xl px-3 py-2" style={{ backgroundColor: `${config.color}0d` }}>
                        <p style={{ color: "#9ca3af" }} className="text-xs">Budget</p>
                        <p style={{ color: "#374151" }} className="text-sm font-semibold">
                          {estimate > 0 ? `₹${estimate.toLocaleString()}` : "—"}
                        </p>
                      </div>
                      <div className="flex-1 rounded-xl px-3 py-2" style={{ backgroundColor: catBalance >= 0 ? "#f0fdf4" : "#fef2f2" }}>
                        <p style={{ color: "#9ca3af" }} className="text-xs">Balance</p>
                        <p style={{ color: catBalance >= 0 ? "#16a34a" : "#dc2626" }} className="text-sm font-semibold">
                          {catBalance < 0 ? "-" : ""}₹{Math.abs(catBalance).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CategoryDetailSheet
        categoryId={activeCategory}
        onClose={() => setActiveCategory(null)}
        categoryData={categoryData}
        estimates={estimates}
        categoryTotals={categoryTotals}
        deleteItem={deleteItem}
      />
    </div>
  );
};

export default Viewbills;
