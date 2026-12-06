import React from "react";
import { FiX, FiShoppingBag, FiDroplet, FiMeh, FiHeart, FiZap } from "react-icons/fi";
import { GiFruitBowl, GiMeat } from "react-icons/gi";

const categories = [
  { id: "kirana",     name: "Kirana",     icon: <FiShoppingBag size={26} />, color: "from-amber-500 to-amber-600",   bgColor: "bg-amber-500/20" },
  { id: "vegetables", name: "Vegetables", icon: <GiFruitBowl size={26} />,   color: "from-emerald-500 to-emerald-600", bgColor: "bg-emerald-500/20" },
  { id: "milk",       name: "Milk",       icon: <FiDroplet size={26} />,     color: "from-sky-500 to-sky-600",       bgColor: "bg-sky-500/20" },
  { id: "meat",       name: "Meat",       icon: <GiMeat size={26} />,        color: "from-rose-500 to-rose-600",     bgColor: "bg-rose-500/20" },
  { id: "petrol",     name: "Petrol",     icon: <FiZap size={26} />,         color: "from-yellow-500 to-yellow-600", bgColor: "bg-yellow-500/20" },
  { id: "medicine",   name: "Medicine",   icon: <FiHeart size={26} />,       color: "from-pink-500 to-pink-600",     bgColor: "bg-pink-500/20" },
  { id: "others",     name: "Others",     icon: <FiMeh size={26} />,         color: "from-purple-500 to-purple-600", bgColor: "bg-purple-500/20" },
];

const AddBottomSheet = ({ isOpen, onClose, onSelectCategory }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg mx-auto bg-dark-secondary rounded-t-3xl p-5 pb-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center mb-4">
          <div className="w-10 h-1 bg-gray-600 rounded-full" />
        </div>

        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-white">Select Category</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-dark-tertiary hover:bg-gray-600 transition-colors"
          >
            <FiX className="text-white" size={20} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => onSelectCategory(category)}
              className="flex flex-col items-center p-2.5 rounded-2xl bg-dark-tertiary hover:scale-105 transition-all group"
            >
              <div className={`p-2.5 rounded-xl ${category.bgColor} group-hover:scale-110 transition-transform mb-1.5`}>
                <div className={`text-white`} style={{ color: category.bgColor.includes("amber") ? "#F59E0B" : category.bgColor.includes("emerald") ? "#10B981" : category.bgColor.includes("sky") ? "#0EA5E9" : category.bgColor.includes("rose") ? "#F43F5E" : category.bgColor.includes("yellow") ? "#EAB308" : category.bgColor.includes("pink") ? "#EC4899" : "#8B5CF6" }}>
                  {category.icon}
                </div>
              </div>
              <span className="text-xs text-gray-300 font-medium text-center leading-tight">{category.name}</span>
            </button>
          ))}
        </div>

        <p className="text-gray-500 text-xs text-center mt-5">Tap a category to add expense</p>
      </div>
    </div>
  );
};

export default AddBottomSheet;
