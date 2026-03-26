import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import * as db from "../services/localDB";
import { getTierInfo } from "./LevelUpModal";

function Navbar({ auth }) {
  const { user, stats, logout } = auth;
  const [showProfile, setShowProfile] = useState(false);
  const [profileTab, setProfileTab] = useState("info"); // info | password | danger
  const [displayName, setDisplayName] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Load profile on open
  useEffect(() => {
    if (showProfile && user) {
      const profile = db.getProfile(user.id);
      setDisplayName(profile.displayName || "");
      setMsg({ type: "", text: "" });
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setConfirmDelete(false);
      setProfileTab("info");
    }
  }, [showProfile, user]);

  // Close on outside click
  useEffect(() => {
    if (!showProfile) return;
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showProfile]);

  const handleSaveProfile = () => {
    setMsg({ type: "", text: "" });
    try {
      db.updateProfile(user.id, { displayName: displayName.trim() });
      setMsg({ type: "success", text: "Profile updated!" });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleChangePassword = () => {
    setMsg({ type: "", text: "" });
    if (newPw !== confirmPw) {
      setMsg({ type: "error", text: "Passwords do not match." });
      return;
    }
    try {
      db.changePassword(user.id, currentPw, newPw);
      setMsg({ type: "success", text: "Password changed!" });
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteAccount = () => {
    db.deleteAccount(user.id);
    auth.setUser(null);
    navigate("/login");
  };

  const tierInfo = stats ? getTierInfo(stats.level || 1) : getTierInfo(1);
  const profile = user ? db.getProfile(user.id) : {};
  const avatarLetter = (profile.displayName || user?.email || "U").charAt(0).toUpperCase();

  return (
    <header className="nav-shell">
      <div className="nav-brand">
        <div className="nav-logo">
          <svg viewBox="0 0 32 32" width="32" height="32" fill="none">
            <rect width="32" height="32" rx="8" fill="url(#navGrad)" />
            <path d="M10 22V14l6-5 6 5v8l-6-3-6 3z" fill="#fff" opacity="0.9" />
            <defs>
              <linearGradient id="navGrad" x1="0" y1="0" x2="32" y2="32">
                <stop stopColor="#e4542f" />
                <stop offset="1" stopColor="#ff8a5c" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div>
          <h1 className="nav-title">StreakForge</h1>
          <p className="nav-eyebrow">Gamified Habit Tracker</p>
        </div>
      </div>

      <nav className="nav-links">
        {user ? <NavLink to="/dashboard" className="nav-link">Dashboard</NavLink> : null}
        {user ? <NavLink to="/stats" className="nav-link">Stats</NavLink> : null}
        {user ? <NavLink to="/achievements" className="nav-link">Achievements</NavLink> : null}
        {!user ? <NavLink to="/login" className="nav-link">Login</NavLink> : null}
        {!user ? <NavLink to="/register" className="nav-link">Register</NavLink> : null}
      </nav>

      {user ? (
        <div className="nav-user" ref={dropdownRef}>
          <div
            className="nav-avatar-circle"
            onClick={() => setShowProfile(!showProfile)}
            title="Profile settings"
            style={{ cursor: "pointer" }}
          >
            {avatarLetter}
          </div>
          <button className="btn-logout" onClick={logout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="profile-dropdown">
              {/* Header */}
              <div className="profile-header">
                <div className="profile-avatar-lg" style={{ background: tierInfo.gradient }}>
                  {avatarLetter}
                </div>
                <div>
                  <p className="profile-name">{profile.displayName || "No name set"}</p>
                  <p className="profile-email">{user.email}</p>
                  <span className="profile-tier-badge" style={{ background: tierInfo.color }}>
                    {tierInfo.name} · Level {stats?.level || 1}
                  </span>
                </div>
              </div>

              {/* Tabs */}
              <div className="profile-tabs">
                <button
                  className={`profile-tab ${profileTab === "info" ? "profile-tab-active" : ""}`}
                  onClick={() => { setProfileTab("info"); setMsg({ type: "", text: "" }); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  Profile
                </button>
                <button
                  className={`profile-tab ${profileTab === "password" ? "profile-tab-active" : ""}`}
                  onClick={() => { setProfileTab("password"); setMsg({ type: "", text: "" }); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Password
                </button>
                <button
                  className={`profile-tab ${profileTab === "danger" ? "profile-tab-active" : ""}`}
                  onClick={() => { setProfileTab("danger"); setMsg({ type: "", text: "" }); setConfirmDelete(false); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  Account
                </button>
              </div>

              {/* Tab Content */}
              <div className="profile-body">
                {/* Feedback message */}
                {msg.text && (
                  <div className={`profile-msg ${msg.type === "success" ? "profile-msg-ok" : "profile-msg-err"}`}>
                    {msg.text}
                  </div>
                )}

                {profileTab === "info" && (
                  <>
                    <label className="profile-label">Display Name</label>
                    <input
                      className="profile-input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Enter your name..."
                      maxLength={40}
                    />
                    <button className="profile-save-btn" onClick={handleSaveProfile}>
                      Save Changes
                    </button>
                  </>
                )}

                {profileTab === "password" && (
                  <>
                    <label className="profile-label">Current Password</label>
                    <input
                      className="profile-input"
                      type="password"
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                      placeholder="Enter current password"
                    />
                    <label className="profile-label">New Password</label>
                    <input
                      className="profile-input"
                      type="password"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      placeholder="At least 6 characters"
                    />
                    <label className="profile-label">Confirm New Password</label>
                    <input
                      className="profile-input"
                      type="password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      placeholder="Re-enter new password"
                    />
                    <button className="profile-save-btn" onClick={handleChangePassword}>
                      Update Password
                    </button>
                  </>
                )}

                {profileTab === "danger" && (
                  <div className="profile-danger-zone">
                    <p className="profile-danger-text">
                      This will permanently delete your account and all your habits, logs, and stats. This cannot be undone.
                    </p>
                    {!confirmDelete ? (
                      <button className="profile-delete-btn" onClick={() => setConfirmDelete(true)}>
                        Delete My Account
                      </button>
                    ) : (
                      <div className="profile-delete-confirm">
                        <p className="profile-delete-warning">Are you sure? All data will be lost forever.</p>
                        <div className="profile-delete-actions">
                          <button className="profile-cancel-btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
                          <button className="profile-delete-btn" onClick={handleDeleteAccount}>Yes, Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
