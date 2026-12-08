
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

  function handleKudosSubmit() {
    setNotification("Form is ready. Backend integration is pending.");
  }

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div>
            <small>Workspace / {titles[location.pathname]}</small>
            <h2>{titles[location.pathname]}</h2>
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
