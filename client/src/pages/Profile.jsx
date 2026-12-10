import { useEffect, useState } from "react";
import "../css/profile.css";
function Profile() {
  const [user, setUser] = useState(null);
  const [received, setReceived] = useState(0);
  const [given, setGiven] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setError("Please login to view your profile.");
          return;
        }

        const response = await fetch(
          "http://127.0.0.1:8000/api/auth/me",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to fetch profile.");
        }

        setUser(data);

        const statsResponse = await fetch(
          "http://127.0.0.1:8000/api/kudos/home",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const statsData = await statsResponse.json();

        if (!statsResponse.ok) {
          throw new Error(
            statsData.detail || "Unable to fetch kudos statistics."
          );
        }

        setReceived(statsData.stats.received);
        setGiven(statsData.stats.given);
        setRecentActivity(statsData.recent_kudos || []);

      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="page-intro">
        <h1>Loading Profile...</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-intro">
        <p>{error}</p>
      </div>
    );
  }

  if (!user) return null;

  const initial =
    user.name?.trim()?.charAt(0).toUpperCase() || "U";

  return (
    <div>

      {/* Profile Header */}
      <section className="content-card profile-header">
        <div className="profile-avatar">
          {initial}
        </div>

        <div>
          <h2>{user.name}</h2>
          <p>{user.role}</p>

          <span className="profile-status">
            {user.email}
          </span>
        </div>
      </section>

      {/* Profile Statistics */}
      <div className="stats-grid">

        <div className="stat-card">
          <span className="stat-icon purple">♡</span>
          <p>Kudos Received</p>
          <h2>{received}</h2>
        </div>

        <div className="stat-card">
          <span className="stat-icon blue">↑</span>
          <p>Kudos Given</p>
          <h2>{given}</h2>
        </div>

        <div className="stat-card">
          <span className="stat-icon orange">♧</span>
          <p>Campus</p>
          <h2 className="campus-stat">
            {user.campus}
          </h2>
        </div>

      </div>

      {/* Recent Activity */}
      <section className="content-card recent-activity-card">

        <div className="recent-activity-heading">
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest kudos activity</p>
          </div>

          <span className="recent-activity-count">
            {recentActivity.length} Activities
          </span>
        </div>

        {recentActivity.length === 0 ? (
          <div className="recent-empty-state">
            <div className="recent-empty-icon">♡</div>
            <h3>No activity yet</h3>
            <p>
              Your received and given kudos will appear here.
            </p>
          </div>
        ) : (
          <div className="recent-activity-list">

            {recentActivity.map((item) => {
              const isReceived = item.receiver_id === user.id;

              return (
                <div className="recent-activity-item" key={item.id}>

                  <div className={`recent-activity-icon ${
                    isReceived ? "received" : "given"
                  }`}>
                    {isReceived ? "♡" : "↑"}
                  </div>

                  <div className="recent-activity-content">

                    <div className="recent-activity-top">
                      <h4>
                        {isReceived
                          ? `You received kudos from ${item.giver_name}`
                          : `You gave kudos to ${item.receiver_name}`}
                      </h4>

                      <span className={`recent-activity-badge ${
                        isReceived ? "received-badge" : "given-badge"
                      }`}>
                        {isReceived ? "Received" : "Given"}
                      </span>
                    </div>

                    <div className="recent-activity-message">
                      {item.message}
                    </div>

                    {item.tags?.length > 0 && (
                      <div className="recent-activity-tags">
                        {item.tags.map((tag, index) => (
                          <span key={index}>{tag}</span>
                        ))}
                      </div>
                    )}

                    <small className="recent-activity-date">
                      ◷ {new Date(item.created_at).toLocaleString()}
                    </small>

                  </div>
                </div>
              );
            })}

          </div>
        )}
      </section>

    </div>
  );
}

export default Profile;
