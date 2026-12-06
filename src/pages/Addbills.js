import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { addDoc, collection } from "firebase/firestore";
import { useExpense } from "../context/ExpenseContext";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.min.css";
import {
  FiShoppingBag,
  FiDroplet,
  FiMeh,
  FiCalendar,
  FiDollarSign,
  FiPlus,
  FiList
} from "react-icons/fi";
import { GiFruitBowl, GiMeat } from "react-icons/gi";

const Addbills = () => {
  const { refresh } = useExpense();
  const [data, setData] = useState({
    date: "",
    category: "",
    items: "",
    amount: ""
  });

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setData(prev => ({ ...prev, date: today }));
  }, []);

  const categories = [
    { value: "KIRANA", label: "Kirana", icon: <FiShoppingBag />, color: "from-amber-500 to-amber-600" },
    { value: "VEGETABLES", label: "Vegetables", icon: <GiFruitBowl />, color: "from-emerald-500 to-emerald-600" },
    { value: "MILK", label: "Dairy", icon: <FiDroplet />, color: "from-sky-500 to-sky-600" },
    { value: "MEAT", label: "Meat", icon: <GiMeat />, color: "from-rose-500 to-rose-600" },
    { value: "OTHERS", label: "Other", icon: <FiMeh />, color: "from-purple-500 to-purple-600" }
  ];

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!data.category || !data.date || !data.items || !data.amount) {
      toast.error("Please fill all input fields", {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
      return;
    }

    try {
      const collectionRef = collection(db, data.category);
      await addDoc(collectionRef, { data });
      await refresh();

      toast.success("Bill Added Successfully", {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });

      setData({
        date: new Date().toISOString().split('T')[0],
        category: "",
        items: "",
        amount: ""
      });

    } catch (error) {
      toast.error(error.message || "Failed to add bill", {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="min-h-screen bg-dark-primary p-3 md:p-8">
      <ToastContainer theme="dark" />

      <div className="max-w-md mx-auto">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-white">Add New Bill</h1>
          <p className="text-gray-400 mt-2">Track your daily expenses</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-dark-secondary rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-accent-primary to-blue-600 p-4">
            <h2 className="text-xl font-semibold text-white">Bill Details</h2>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Category
              </label>
              <div className="relative">
                <select
                  name="category"
                  value={data.category}
                  onChange={handleInputChange}
                  className="block w-full pl-10 pr-3 py-3 rounded-xl bg-dark-tertiary border border-dark-tertiary appearance-none cursor-pointer"
                  required
                >
                  <option value="" className="bg-dark-secondary">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value} className="bg-dark-secondary">
                      {cat.label}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiShoppingBag className="text-gray-400" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  name="date"
                  value={data.date}
                  onChange={handleInputChange}
                  className="block w-full pl-10 pr-3 py-3 rounded-xl bg-dark-tertiary border border-dark-tertiary"
                  required
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiCalendar className="text-gray-400" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Items
              </label>
              <div className="relative">
                <textarea
                  name="items"
                  value={data.items}
                  onChange={handleInputChange}
                  placeholder="Enter items (e.g., Onions, Soaps, etc.)"
                  className="block w-full pl-10 pr-3 py-3 rounded-xl bg-dark-tertiary border border-dark-tertiary min-h-[100px]"
                  required
                />
                <div className="absolute top-3 left-3">
                  <FiList className="text-gray-400" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Amount
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-400">₹</span>
                </div>
                <input
                  type="number"
                  name="amount"
                  value={data.amount}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  className="block w-full pl-10 pr-3 py-3 rounded-xl bg-dark-tertiary border border-dark-tertiary"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex justify-center items-center px-6 py-4 border border-transparent text-base font-medium rounded-xl text-white bg-gradient-to-r from-accent-primary to-blue-600 hover:from-blue-600 hover:to-blue-700 transition-all duration-200 mt-6"
            >
              <FiPlus className="mr-2" />
              Add Bill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Addbills;