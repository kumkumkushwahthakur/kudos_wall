
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import GiveKudosModal from "./GiveKudosModal";

function Layout() {
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState("");

  const location = useLocation();

  const titles = {
    "/home": "Home",
    "/kudos": "Kudos Wall",
    "/leaderboard": "Leaderboard",
    "/people": "People",
    "/profile": "My Profile",
    "/reports": "Reports",
    "/manage-campuses": "Manage Campuses",
    "/manage-roles": "Manage Roles",
    "/digests": "Digests",
  };

  const currentTitle = titles[location.pathname] || "Dashboard";

  async function handleKudosSubmit(kudosData) {
    const token = localStorage.getItem("token");

    const response = await fetch("http://127.0.0.1:8000/api/kudos/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(kudosData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to send kudos.");
    }

    setShowModal(false);
    setNotification("Kudos sent successfully! ♡");

    window.dispatchEvent(new Event("kudos-updated"));

    setTimeout(() => {
      setNotification("");
    }, 3500);
  }

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-heading">
            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-current">{currentTitle}</span>
            </div>

            <h2>{currentTitle}</h2>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="notification-btn"
              aria-label="Notifications"
              title="Notifications"
            >
              ♧
            </button>

            <button
              type="button"
              className="primary-btn give-kudos-btn"
              onClick={() => setShowModal(true)}
            >
              <span className="give-kudos-icon">＋</span>
              Give Kudos
            </button>
          </div>
        </header>

        {notification && (
          <div className="toast" role="status">
            <span className="toast-message">
              <span className="toast-success-icon">✓</span>
              {notification}
            </span>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setNotification("")}
            >
              ×
            </button>
          </div>
        )}

        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {showModal && (
        <GiveKudosModal
          onClose={() => setShowModal(false)}
          onSubmit={handleKudosSubmit}
        />
      )}
    </div>
  );
}

export default Layout;