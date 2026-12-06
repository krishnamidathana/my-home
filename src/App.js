import "./App.css";
import React, { useState } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import Addbills from "./pages/Addbills";
import Addestimate from "./pages/Addestimate";
import Navbar from "./components/Navbar";
import BottomNav from "./components/BottomNav";
import AddBottomSheet from "./components/AddBottomSheet";
import ItemBottomSheet from "./components/ItemBottomSheet";
import SuccessCard from "./components/SuccessCard";
import Analytics from "./pages/Analytics";
import Viewbills from "./pages/Viewbills";
import Wallet from "./pages/Wallet";
import Login from "./pages/Login";
import { ExpenseProvider } from "./context/ExpenseContext";
import { AuthProvider, useAuth } from "./context/AuthContext";

function AppInner() {
  const { user, isLoggedIn, checking } = useAuth();
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isItemSheetOpen, setIsItemSheetOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#f5f7ff" }}>
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#6366f1", borderTopColor: "transparent" }} />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Login />;
  }

  const handleAddClick = () => setIsAddSheetOpen(true);

  const handleSelectCategory = (category) => {
    setSelectedCategory(category);
    setIsAddSheetOpen(false);
    setIsItemSheetOpen(true);
  };

  const handleItemClose = () => {
    setIsItemSheetOpen(false);
    setSelectedCategory(null);
  };

  // offline: the bill is stored on the phone but hasn't reached Firebase yet.
  const handleSuccess = ({ offline } = {}) => {
    setIsItemSheetOpen(false);
    setSelectedCategory(null);
    setShowSuccess(offline ? "offline" : "saved");
  };

  return (
    // Keyed by account, so switching accounts starts with no data from the last one.
    <ExpenseProvider key={user.uid}>
      <HashRouter>
        <Navbar />
        <div className="App min-h-screen pb-24 pt-14 md:pt-16">
          <Routes>
            <Route path="/dashboard" element={<Viewbills />} />
            <Route path="/addbills" element={<Addbills />} />
            <Route path="/addestimate" element={<Addestimate />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="*" element={<Viewbills />} />
          </Routes>
        </div>
        <BottomNav onAddClick={handleAddClick} />

        <AddBottomSheet
          isOpen={isAddSheetOpen}
          onClose={() => setIsAddSheetOpen(false)}
          onSelectCategory={handleSelectCategory}
        />

        <ItemBottomSheet
          isOpen={isItemSheetOpen}
          category={selectedCategory}
          onClose={handleItemClose}
          onSuccess={handleSuccess}
        />

        <SuccessCard
          isVisible={!!showSuccess}
          offline={showSuccess === "offline"}
          onClose={() => setShowSuccess(false)}
        />
      </HashRouter>
    </ExpenseProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}

export default App;
