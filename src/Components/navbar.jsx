// src/components/Navbar.jsx
import { useEffect, useRef, useState } from "react";
import logo from "../assets/Pj Soft.png";

function Navbar({ activeView, onNavigate, user, onLogout }) {
  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "registration", label: "Members" },
    { id: "shares", label: "Shares" },
    { id: "savings", label: "Monthly Savings" },
    { id: "loans", label: "Loan Records" },
    { id: "settings", label: "Settings" },
  ];
  const profileRef = useRef(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const displayName = user?.fullName || "Administrator";
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || "A";

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };
    const closeOnOutsideClick = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, []);

  return (
    <>
      <header className="top-navbar">
        <button
          className="navbar-brand"
          type="button"
          onClick={() => {
            setProfileOpen(false);
            onNavigate("dashboard");
          }}
          aria-label="Go to PJSoftTech dashboard"
        >
          <img src={logo} alt="PJSoftTech logo" />
          <span>
            <strong>PJSoftTech. Pvt.Ltd</strong>
            <small>Private Members Savings &amp; Loan Group</small>
          </span>
        </button>
        <div className="nav-user" ref={profileRef}>
          <button
            type="button"
            className="nav-user-trigger"
            aria-expanded={profileOpen}
            aria-haspopup="true"
            onClick={() => setProfileOpen((open) => !open)}
          >
            <span className="user-avatar">{avatarInitial}</span>
            <span className="nav-user-copy"><strong>{displayName}</strong><small>Admin account</small></span>
            <span className="nav-user-chevron" aria-hidden="true">⌄</span>
          </button>
          {profileOpen && (
            <div className="admin-profile-popover" role="status">
              <strong>{displayName}</strong>
              <span>{user?.userId || "Administrator account"}</span>
              <button
                type="button"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="nav-links">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activeView === item.id ? "active" : ""}
              onClick={() => {
                setProfileOpen(false);
                onNavigate(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </aside>
    </>
  );
}

export default Navbar;
