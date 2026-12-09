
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
    "/profile": "My Profile"
  };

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
          <div>
            <small>
              Workspace / {titles[location.pathname] || "Page"}
            </small>
            <h2>{titles[location.pathname] || "Page"}</h2>
          </div>

          <div className="topbar-actions">
            <button className="notification-btn" aria-label="Notifications">
              ♧
            </button>

            <button
              className="primary-btn"
              onClick={() => setShowModal(true)}
            >
              + Give Kudos
            </button>
          </div>
        </header>

        {notification && (
          <div className="toast">
            {notification}
            <button onClick={() => setNotification("")}>×</button>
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
