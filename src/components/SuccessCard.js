import React, { useEffect } from "react";
import { FiCheck } from "react-icons/fi";

const SuccessCard = ({ isVisible, onClose }) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dark-secondary rounded-3xl p-8 max-w-sm w-full text-center fade-in">
        <div className="success-check mb-6">
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-r from-accent-success to-emerald-600 flex items-center justify-center">
            <FiCheck className="text-white" size={48} />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Added Successfully!</h2>
        <p className="text-gray-400">Your item has been saved</p>
      </div>
    </div>
  );
};

export default SuccessCard;