import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import GiveKudosModal from "./GiveKudosModal";

function Layout() {
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const location = useLocation();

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

  // Fetch notifications and unread count
  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) return;

    try {
      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [notificationResponse, countResponse] = await Promise.all([
        fetch("http://127.0.0.1:8000/api/notifications/", {
          headers
        }),
        fetch("http://127.0.0.1:8000/api/notifications/unread-count", {
          headers
        })
      ]);

      if (!notificationResponse.ok || !countResponse.ok) {
        throw new Error("Unable to fetch notifications");
      }

      const notificationData = await notificationResponse.json();
      const countData = await countResponse.json();

      setNotifications(notificationData);
      setUnreadCount(countData.unread_count);

    } catch (error) {
      console.error("Notification error:", error);
    }
  }, []);

  // Load notifications when Layout mounts
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    window.addEventListener("kudos-updated", fetchNotifications);

    return () => {
      clearInterval(interval);
      window.removeEventListener("kudos-updated", fetchNotifications);
    };
  }, [fetchNotifications]);

  // Open notification modal and mark all as read
  async function handleBellClick() {
    setShowNotifications(true);

    if (unreadCount === 0) return;

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/notifications/read-all",
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark notifications as read");
      }

      await fetchNotifications();

    } catch (error) {
      console.error("Mark all notifications error:", error);
    }
  }

  // Mark individual notification as read
  async function handleNotificationClick(item) {
    if (item.is_read) return;

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/notifications/${item.id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read");
      }

      await fetchNotifications();

    } catch (error) {
      console.error("Mark notification error:", error);
    }
  }

  // Format notification date
  function formatNotificationDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  // Submit Kudos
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

        {/* Top Header */}
        <header className="topbar">
          <div className="topbar-actions">

            {/* Notification Bell */}
            <button
              className="notification-btn"
              aria-label="Notifications"
              aria-expanded={showNotifications}
              onClick={handleBellClick}
            >
              ♧

              {unreadCount > 0 && (
                <span className="notification-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Give Kudos Button */}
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

        {/* Success Toast */}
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

        {/* Page Content */}
        <div className="page-content">
          <Outlet />
        </div>

      </main>

      {/* Give Kudos Modal */}
      {showModal && (
        <GiveKudosModal
          onClose={() => setShowModal(false)}
          onSubmit={handleKudosSubmit}
        />
      )}

      {/* Notification Modal */}
      {showNotifications && (
        <div
          className="notification-modal-overlay"
          onClick={() => setShowNotifications(false)}
        >
          <div
            className="notification-modal"
            onClick={(e) => e.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="notification-modal-header">
              <div>
                <div className="notification-modal-icon">♡</div>
                <h2>Notifications</h2>
                <p>Stay updated with your latest activities.</p>
              </div>

              <button
                className="notification-close-btn"
                onClick={() => setShowNotifications(false)}
                aria-label="Close notifications"
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div className="notification-modal-body">

              <div className="notification-section-title">
                <h3>All Notifications</h3>
                <span>{notifications.length} total</span>
              </div>

              {notifications.length === 0 ? (
                <div className="notification-empty">
                  <span>♡</span>
                  <h3>No notifications yet</h3>
                  <p>
                    When someone appreciates you, it will appear here.
                  </p>
                </div>
              ) : (
                <div className="notification-list">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      className={`notification-item ${
                        !item.is_read ? "unread" : ""
                      }`}
                      onClick={() => handleNotificationClick(item)}
                    >
                      <div className="notification-item-icon">
                        ♡
                      </div>

                      <div className="notification-item-content">
                        <p>{item.message}</p>
                        <small>
                          {formatNotificationDate(item.created_at)}
                        </small>
                      </div>

                      {!item.is_read && (
                        <span className="unread-dot"></span>
                      )}
                    </button>
                  ))}
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Layout;
