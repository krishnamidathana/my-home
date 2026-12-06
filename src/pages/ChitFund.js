import React, { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { ToastContainer, toast } from "react-toastify";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { FiPlus, FiTarget, FiTrendingUp, FiTrendingDown, FiX } from "react-icons/fi";

const SkeletonChit = () => (
  <div className="bg-dark-secondary rounded-2xl p-5 animate-pulse">
    <div className="h-5 w-32 bg-dark-tertiary rounded mb-3" />
    <div className="grid grid-cols-2 gap-3 mb-3">
      <div className="h-16 bg-dark-tertiary rounded-xl" />
      <div className="h-16 bg-dark-tertiary rounded-xl" />
    </div>
    <div className="h-12 bg-dark-tertiary rounded-xl mb-3" />
    <div className="h-32 bg-dark-tertiary rounded-xl" />
  </div>
);

const ChitFund = () => {
  const [chits, setChits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEntryForm, setShowEntryForm] = useState(null); // chitId
  const [entry, setEntry] = useState({ month: "", paid: "" });
  const [newChit, setNewChit] = useState({ name: "", totalAmount: "", period: "" });

  useEffect(() => {
    fetchChits();
  }, []);

  const fetchChits = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, "CHITS"));
      const chitsData = await Promise.all(
        snapshot.docs.map(async (chitDoc) => {
          const chitData = chitDoc.data();
          const entriesSnap = await getDocs(collection(db, `CHITS/${chitDoc.id}/entries`));

          let totalPaid = 0;
          const entries = {};
          entriesSnap.forEach(e => {
            entries[e.id] = e.data();
            totalPaid += e.data().paid || 0;
          });

          const monthlyActual = chitData.totalAmount / chitData.period;
          const entriesCount = Object.keys(entries).length;
          const totalExpected = monthlyActual * entriesCount;
          const totalProfit = totalExpected - totalPaid;
          const progressPct = Math.round((entriesCount / chitData.period) * 100);

          // Build bar chart data sorted by month
          const chartData = Object.entries(entries)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([month, data]) => ({
              month: new Date(month + "-01").toLocaleString("en-IN", { month: "short" }),
              paid: data.paid,
              expected: Math.round(monthlyActual),
              profit: data.profit,
            }));

          return {
            id: chitDoc.id,
            ...chitData,
            totalPaid,
            entries,
            monthlyActual,
            totalProfit,
            entriesCount,
            progressPct,
            chartData,
          };
        })
      );
      setChits(chitsData);
    } catch (error) {
      console.error("Error fetching chits:", error);
    }
    setLoading(false);
  };

  const handleCreateChit = async (e) => {
    e.preventDefault();
    if (!newChit.name || !newChit.totalAmount || !newChit.period) {
      toast.error("Please fill all fields", { theme: "dark" });
      return;
    }
    try {
      const chitId = newChit.name.trim().replace(/\s/g, "_");
      const existing = await getDoc(doc(db, "CHITS", chitId));
      if (existing.exists()) {
        toast.error("Chit with this name already exists", { theme: "dark" });
        return;
      }
      await setDoc(doc(db, "CHITS", chitId), {
        name: newChit.name.trim(),
        totalAmount: parseInt(newChit.totalAmount),
        period: parseInt(newChit.period),
      });
      toast.success("Chit created!", { theme: "dark", autoClose: 2000 });
      setNewChit({ name: "", totalAmount: "", period: "" });
      setShowCreateForm(false);
      fetchChits();
    } catch (err) {
      toast.error(err.message, { theme: "dark" });
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!entry.month || !entry.paid) {
      toast.error("Please fill all fields", { theme: "dark" });
      return;
    }
    const chit = chits.find(c => c.id === showEntryForm);
    if (!chit) return;
    try {
      const profit = chit.monthlyActual - parseInt(entry.paid);
      await setDoc(doc(db, `CHITS/${chit.id}/entries`, entry.month), {
        paid: parseInt(entry.paid),
        profit,
      });
      toast.success("Entry added!", { theme: "dark", autoClose: 2000 });
      setEntry({ month: "", paid: "" });
      setShowEntryForm(null);
      fetchChits();
    } catch (err) {
      toast.error(err.message, { theme: "dark" });
    }
  };

  return (
    <div className="min-h-screen bg-dark-primary p-3 md:p-6 pb-24 max-w-2xl md:mx-auto">
      <ToastContainer theme="dark" />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-white">Chit Funds</h1>
          <p className="text-gray-400 text-sm">Track your investments</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center space-x-1.5 px-3 py-2 bg-gradient-to-r from-accent-success to-emerald-600 text-white rounded-xl text-sm font-medium"
        >
          <FiPlus size={16} />
          <span>New Chit</span>
        </button>
      </div>

      {/* Create form */}
      {showCreateForm && (
        <div className="bg-dark-secondary rounded-2xl p-5 mb-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-white font-bold">Create New Chit</h2>
            <button onClick={() => setShowCreateForm(false)} className="text-gray-400">
              <FiX size={18} />
            </button>
          </div>
          <form onSubmit={handleCreateChit} className="space-y-3">
            <div>
              <label className="text-gray-400 text-sm mb-1 block">Chit Name</label>
              <input type="text" value={newChit.name}
                onChange={e => setNewChit(p => ({ ...p, name: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-dark-tertiary text-white"
                placeholder="e.g., 5 Lakh Gold Chit" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Total Amount (₹)</label>
                <input type="number" value={newChit.totalAmount}
                  onChange={e => setNewChit(p => ({ ...p, totalAmount: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-dark-tertiary text-white"
                  placeholder="100000" />
              </div>
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Period (Months)</label>
                <input type="number" value={newChit.period}
                  onChange={e => setNewChit(p => ({ ...p, period: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-dark-tertiary text-white"
                  placeholder="20" />
              </div>
            </div>
            <button type="submit"
              className="w-full py-3 bg-gradient-to-r from-accent-primary to-blue-600 text-white rounded-xl font-medium">
              Create Chit
            </button>
          </form>
        </div>
      )}

      {/* Chit cards */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonChit />
          <SkeletonChit />
        </div>
      ) : chits.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-400">No chit funds yet</p>
          <p className="text-gray-500 text-sm mt-1">Tap "New Chit" to create one</p>
        </div>
      ) : (
        <div className="space-y-5">
          {chits.map(chit => (
            <div key={chit.id} className="bg-dark-secondary rounded-2xl p-5">

              {/* Chit header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-white font-bold text-lg">{chit.name}</h3>
                  <div className="flex items-center text-gray-400 text-xs mt-0.5">
                    <FiTarget size={12} className="mr-1" />
                    ₹{chit.totalAmount.toLocaleString()} / {chit.period} months
                  </div>
                </div>
                <button
                  onClick={() => setShowEntryForm(showEntryForm === chit.id ? null : chit.id)}
                  className="p-2 bg-accent-primary/10 text-accent-primary rounded-xl"
                >
                  <FiPlus size={18} />
                </button>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-dark-tertiary rounded-xl p-3 text-center">
                  <p className="text-gray-400 text-xs mb-0.5">Monthly</p>
                  <p className="text-white font-bold text-sm">₹{Math.round(chit.monthlyActual).toLocaleString()}</p>
                </div>
                <div className="bg-dark-tertiary rounded-xl p-3 text-center">
                  <p className="text-gray-400 text-xs mb-0.5">Total Paid</p>
                  <p className="text-white font-bold text-sm">₹{chit.totalPaid.toLocaleString()}</p>
                </div>
                <div className="bg-dark-tertiary rounded-xl p-3 text-center">
                  <p className="text-gray-400 text-xs mb-0.5">Months</p>
                  <p className="text-white font-bold text-sm">{chit.entriesCount}/{chit.period}</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mb-4">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>Progress</span>
                  <span>{chit.progressPct}%</span>
                </div>
                <div className="h-2 bg-dark-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent-primary rounded-full transition-all"
                    style={{ width: `${chit.progressPct}%` }}
                  />
                </div>
              </div>

              {/* Profit/Loss */}
              <div className={`rounded-xl p-3 mb-4 flex items-center justify-between ${chit.totalProfit >= 0 ? "bg-green-500/10" : "bg-red-500/10"}`}>
                <div>
                  <p className="text-gray-400 text-xs">Total Profit / Loss</p>
                  <p className={`font-bold text-lg ${chit.totalProfit >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {chit.totalProfit >= 0 ? "+" : ""}₹{chit.totalProfit.toLocaleString()}
                  </p>
                </div>
                {chit.totalProfit >= 0
                  ? <FiTrendingUp className="text-green-400" size={24} />
                  : <FiTrendingDown className="text-red-400" size={24} />
                }
              </div>

              {/* Bar chart */}
              {chit.chartData.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">Monthly Payments</p>
                  <div className="overflow-x-auto -mx-1 px-1">
                    <div style={{ width: Math.max(300, chit.chartData.length * 40), height: 150 }}>
                      <BarChart
                        width={Math.max(300, chit.chartData.length * 40)}
                        height={150}
                        data={chit.chartData}
                        barSize={20}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} width={50} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "8px" }}
                          formatter={(value, name) => [`₹${value.toLocaleString()}`, name === "paid" ? "Paid" : "Expected"]}
                        />
                        <ReferenceLine
                          y={Math.round(chit.monthlyActual)}
                          stroke="#3B82F6"
                          strokeDasharray="4 2"
                          label={{ value: "Expected", position: "insideTopRight", fontSize: 9, fill: "#3B82F6" }}
                        />
                        <Bar dataKey="paid" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </div>
                  </div>
                </div>
              )}

              {/* Add entry form */}
              {showEntryForm === chit.id && (
                <div className="mt-4 pt-4 border-t border-dark-tertiary">
                  <form onSubmit={handleAddEntry} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-gray-400 text-xs mb-1 block">Month</label>
                        <input type="month" value={entry.month}
                          onChange={e => setEntry(p => ({ ...p, month: e.target.value }))}
                          className="w-full px-3 py-2.5 rounded-xl bg-dark-tertiary text-white text-sm" />
                      </div>
                      <div>
                        <label className="text-gray-400 text-xs mb-1 block">Amount Paid (₹)</label>
                        <input type="number" value={entry.paid}
                          onChange={e => setEntry(p => ({ ...p, paid: e.target.value }))}
                          placeholder={Math.round(chit.monthlyActual)}
                          className="w-full px-3 py-2.5 rounded-xl bg-dark-tertiary text-white text-sm" />
                      </div>
                    </div>
                    <button type="submit"
                      className="w-full py-3 bg-gradient-to-r from-accent-primary to-blue-600 text-white rounded-xl font-medium text-sm">
                      Add Entry
                    </button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChitFund;
