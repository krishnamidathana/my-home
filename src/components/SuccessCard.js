import React, { useEffect } from "react";
import { FiCheck, FiCloudOff } from "react-icons/fi";

const SuccessCard = ({ isVisible, offline, onClose }) => {
  // Close on its own. onClose is left out of the deps so a re-render doesn't restart the timer.
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, offline ? 4000 : 2500);
      return () => clearTimeout(timer);
    }
  }, [isVisible, offline]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dark-secondary rounded-3xl p-8 max-w-sm w-full text-center fade-in">
        <div className="success-check mb-6">
          <div className={`w-24 h-24 mx-auto rounded-full bg-gradient-to-r flex items-center justify-center ${
            offline ? "from-amber-500 to-amber-600" : "from-accent-success to-emerald-600"
          }`}>
            {offline ? <FiCloudOff className="text-white" size={44} /> : <FiCheck className="text-white" size={48} />}
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          {offline ? "Saved on this phone" : "Added Successfully!"}
        </h2>
        <p className="text-gray-400">
          {offline ? "No internet right now. It will upload when you're back online." : "Your item has been saved"}
        </p>
      </div>
    </div>
  );
};

export default SuccessCard;