
import { useEffect, useState } from "react";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  async function fetchNotifications() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "https://kudos-wall.onrender.com/api/notifications/",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load notifications");
      }

      setNotifications(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function markAsRead(notificationId) {
    try {
      const response = await fetch(
        `https://kudos-wall.onrender.com/api/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to update notification");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );

      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) {
      setError(error.message);
    }
  }

  async function markAllAsRead() {
    try {
      const response = await fetch(
        "https://kudos-wall.onrender.com/api/notifications/read-all",
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update notifications");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) {
      setError(error.message);
    }
  }

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <h2>Notifications</h2>
          <p>
            You have {unreadCount} unread notifications.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            className="primary-btn"
            onClick={markAllAsRead}
          >
            Mark all as read
          </button>
        )}
      </div>

      {error && (
        <p className="notification-error">{error}</p>
      )}

      {loading ? (
        <p className="notifications-empty">Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <div className="notifications-empty">
          <span>♧</span>
          <h3>No notifications yet</h3>
          <p>When someone gives you kudos, it will appear here.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`notification-card ${
                item.is_read ? "read" : "unread"
              }`}
            >
              <div className="notification-icon">♡</div>

              <div className="notification-details">
                <p>{item.message}</p>
                <span>{formatDate(item.created_at)}</span>
              </div>

              {!item.is_read && (
                <button
                  type="button"
                  className="mark-read-btn"
                  onClick={() => markAsRead(item.id)}
                >
                  Mark as read
                </button>
              )}

              {!item.is_read && (
                <span className="unread-dot" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notifications;
