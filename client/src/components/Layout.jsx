
import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import GiveKudosModal from "./GiveKudosModal";

function Layout() {
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const token = localStorage.getItem("token");

        if (!token) return;

        const response = await fetch(
          "https://kudos-wall.onrender.com/api/notifications/unread-count",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();
        setUnreadCount(data.unread_count);
      } catch (error) {
        console.error("Notification count error:", error);
      }
    }

    fetchUnreadCount();

    window.addEventListener("focus", fetchUnreadCount);
    window.addEventListener("notifications-updated", fetchUnreadCount);

    return () => {
      window.removeEventListener("focus", fetchUnreadCount);
      window.removeEventListener("notifications-updated", fetchUnreadCount);
    };
  }, []);

  async function handleKudosSubmit(kudosData) {
    const token = localStorage.getItem("token");

    const response = await fetch(
      "https://kudos-wall.onrender.com/api/kudos/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(kudosData),
      }
    );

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
          <div className="topbar-actions">
            <button
              type="button"
              className="notification-btn"
              aria-label={`Notifications, ${unreadCount} unread`}
              title="Notifications"
              onClick={() => navigate("/notifications")}
            >
              <span className="bell-icon">🔔</span>

              {unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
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
