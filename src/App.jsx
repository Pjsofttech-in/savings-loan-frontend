// src/App.jsx
import { useEffect, useState } from "react";
import { toSentenceCase } from "./utils/formHelpers";
import "./App.css";
import "./banking.css";
import Navbar from "./Components/navbar";
import Dashboard from "./Components/Dashboard";
import RegistrationForm from "./Pages/registration/RegistrationForm";
import RegistrationDashboard from "./Pages/registration/RegistrationDashboard";
import List from "./Pages/registration/List";
import SharesApplicationForm from "./Pages/shares/SharesApplicationForm";
import SharesDashboard from "./Pages/shares/SharesDashboard";
import SharesList from "./Pages/shares/SharesList"; // Corrected path to shares folder

import AddMember from "./Components/AddMember";

// Monthly Savings Pages
import MonthlySavingForm from "./Pages/Savings/MonthlySavingForm";
import MonthlySavingDashboard from "./Pages/Savings/MonthlySavingDashboard";
import MonthlySavingList from "./Pages/Savings/monthlySavinglist";
import LoanDashboard from "./Pages/Loans/LoanDashboard";
import LoanForm from "./Pages/Loans/LoanForm";
import LoanApplicants from "./Pages/Loans/LoanApplicants";
import LoanList from "./Pages/Loans/LoanList";

import Settings from "./Pages/Settings";
import AdminLogin from "./Pages/AdminLogin";

const LEGACY_SENSITIVE_STORAGE_KEYS = [
  "cached_members_list",
  "memberRegistrations",
  "sharesApplications",
  "memberRegistrationDraft",
  "app_registration_settings",
];
const ADMIN_SESSION_STORAGE_KEY = "pj_admin_session";

function readAdminSession() {
  const token = sessionStorage.getItem("token");
  const savedSession = sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY);
  if (!token || !savedSession) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    return null;
  }

  try {
    const session = JSON.parse(savedSession);
    if (session?.role === "ADMIN") return session;
  } catch {
    // Discard invalid session metadata and require a fresh sign-in.
  }

  sessionStorage.removeItem("token");
  sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
  return null;
}

function migrateLegacySensitiveStorage() {
  ["memberRegistrationDraft", "app_registration_settings"].forEach((key) => {
    const saved = localStorage.getItem(key);
    if (saved && !sessionStorage.getItem(key)) sessionStorage.setItem(key, saved);
  });
  clearLegacySensitiveStorage();
}

function clearLegacySensitiveStorage() {
  LEGACY_SENSITIVE_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
}

function App() {
  const [adminSession, setAdminSession] = useState(readAdminSession);
  const [sessionNotice, setSessionNotice] = useState("");
  const [activeView, setActiveView] = useState("dashboard");
  const [regSlide, setRegSlide] = useState("dashboard");
  const [sharesSlide, setSharesSlide] = useState("dashboard");
  const [savingsSlide, setSavingsSlide] = useState("dashboard"); // "dashboard" | "form" | "list"
  const [loanSlide, setLoanSlide] = useState("dashboard");

  useEffect(() => {
    migrateLegacySensitiveStorage();
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
      setSessionNotice("Your session has expired. Please sign in again.");
      setAdminSession(null);
    };

    window.addEventListener("pj-auth-expired", handleAuthExpired);
    return () => window.removeEventListener("pj-auth-expired", handleAuthExpired);
  }, []);

  useEffect(() => {
    const formatTextInput = (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
      if (field.autocomplete === "username") return;
      if (field instanceof HTMLInputElement && !["text", "search"].includes(field.type)) return;

      const formattedValue = toSentenceCase(field.value);
      if (formattedValue !== field.value) {
        const valueSetter = Object.getOwnPropertyDescriptor(field.constructor.prototype, "value")?.set;
        valueSetter?.call(field, formattedValue);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };

    document.addEventListener("input", formatTextInput, true);
    return () => document.removeEventListener("input", formatTextInput, true);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    setSessionNotice("");
    setAdminSession(null);
  }

  const handleAdminLogin = (session) => {
    sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify(session));
    setSessionNotice("");
    setAdminSession(session);
  };

  // Every admin API call needs the bearer token issued at sign-in, so nothing else renders without it.
  if (!adminSession) {
    return <AdminLogin notice={sessionNotice} onLogin={handleAdminLogin} />;
  }

  return (
    <div className="app-shell min-h-screen bg-[#eef2ef]">
      <Navbar 
        user={adminSession}
        onLogout={handleLogout}
        activeView={activeView} 
        onNavigate={(view) => {
          setActiveView(view);
          if (view === "registration") {
            setRegSlide("dashboard");
          }
          if (view === "shares") setSharesSlide("dashboard");
          if (view === "savings") setSavingsSlide("dashboard");
          if (view === "loans") setLoanSlide("dashboard");
        }} 
      />

      <div className="app-content min-h-[calc(100vh-72px)]">
        
        {/* Main System Dashboard */}
        {activeView === "dashboard" && (
          <Dashboard onShowUserList={() => { setActiveView("savings"); setSavingsSlide("list"); }} />
        )}

        {/* Member Registration Sections */}
        {activeView === "registration" && (
          <div className="flex flex-col min-h-full">
            <div className="workflow-header bg-white border-b border-slate-200 px-8 py-3 flex items-center justify-between shadow-sm sticky top-[76px] z-20">
              <div className="workflow-tabs flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button onClick={() => setRegSlide("dashboard")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${regSlide === "dashboard" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Dashboard</button>
                <button onClick={() => setRegSlide("form")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${regSlide === "form" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Registration Form</button>
                <button onClick={() => setRegSlide("financial")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${regSlide === "financial" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Financial Records</button>
                <button onClick={() => setRegSlide("list")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${regSlide === "list" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Members</button>
              </div>
            </div>
            <div className="workflow-content max-w-[1400px] mx-auto w-full flex-1 p-6">
              {regSlide === "dashboard" && <RegistrationDashboard onShowList={() => setRegSlide("list")} />}
              {regSlide === "form" && <RegistrationForm onSuccess={() => setRegSlide("list")} />}
              {regSlide === "financial" && (
                <List view="financial" />
              )}
              {regSlide === "list" && <List />}
            </div>
          </div>
        )}

        {/* Shares Application Sections */}
        {activeView === "shares" && (
          <div className="flex flex-col min-h-full">
            <div className="workflow-header bg-white border-b border-slate-200 px-8 py-3 flex items-center justify-between shadow-sm sticky top-[76px] z-20">
              <div className="workflow-tabs flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button onClick={() => setSharesSlide("dashboard")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${sharesSlide === "dashboard" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Dashboard</button>
                <button onClick={() => setSharesSlide("form")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${sharesSlide === "form" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Shares Form</button>
                <button onClick={() => setSharesSlide("list")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${sharesSlide === "list" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Shares Records</button>
              </div>
            </div>
            <div className="workflow-content max-w-[1400px] mx-auto w-full flex-1 p-6">
              {sharesSlide === "dashboard" && <SharesDashboard onShowList={() => setSharesSlide("list")} />}
              {sharesSlide === "form" && <SharesApplicationForm />}
              {sharesSlide === "list" && <SharesList readOnly />}
            </div>
          </div>
        )}

        {/* Monthly Savings Sections */}
        {activeView === "savings" && (
          <div className="flex flex-col min-h-full">
            <div className="workflow-header bg-white border-b border-slate-200 px-8 py-3 flex items-center justify-between shadow-sm sticky top-[76px] z-20">
              <div className="workflow-tabs flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button onClick={() => setSavingsSlide("dashboard")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${savingsSlide === "dashboard" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Dashboard</button>
                <button onClick={() => setSavingsSlide("form")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${savingsSlide === "form" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>2. Monthly Saving Form</button>
                <button onClick={() => setSavingsSlide("list")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${savingsSlide === "list" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>3. Saving Records Table</button>
              </div>
            </div>
            <div className="workflow-content max-w-[1400px] mx-auto w-full flex-1 p-6">
              {savingsSlide === "dashboard" && (
                <MonthlySavingDashboard 
                  onStartSaving={() => setSavingsSlide("form")} 
                  onShowList={() => setSavingsSlide("list")} 
                />
              )}
              {savingsSlide === "form" && <MonthlySavingForm />}
              {savingsSlide === "list" && (
                <MonthlySavingList 
                  onStartSaving={() => setSavingsSlide("form")} 
                />
              )}
            </div>
          </div>
        )}

        {/* Loan Management */}
        {activeView === "loans" && (
          <div className="flex flex-col min-h-full">
            <div className="workflow-header bg-white border-b border-slate-200 px-8 py-3 flex items-center justify-between shadow-sm sticky top-[76px] z-20">
              <div className="workflow-tabs flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button onClick={() => setLoanSlide("dashboard")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${loanSlide === "dashboard" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Dashboard</button>
                <button onClick={() => setLoanSlide("form")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${loanSlide === "form" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Loan Application</button>
                <button onClick={() => setLoanSlide("applicants")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${loanSlide === "applicants" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Loan Applicants</button>
                <button onClick={() => setLoanSlide("list")} className={`workflow-tab px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${loanSlide === "list" ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Loan Records</button>
              </div>
            </div>
            <div className="workflow-content max-w-[1400px] mx-auto w-full flex-1 p-6">
              {loanSlide === "dashboard" && <LoanDashboard onShowApplicants={() => setLoanSlide("applicants")} onShowList={() => setLoanSlide("list")} />}
              {loanSlide === "form" && <LoanForm onSuccess={() => setLoanSlide("applicants")} />}
              {loanSlide === "applicants" && <LoanApplicants />}
              {loanSlide === "list" && <LoanList />}
            </div>
          </div>
        )}

        {/* Other system routes */}
        {activeView === "add-member" && <AddMember />}
        {activeView === "settings" && <Settings />}

      </div>
    </div>
  );
}

export default App;