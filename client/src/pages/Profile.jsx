
import { useEffect, useState } from "react";
import "../css/profile.css";

const API_URL = "https://kudos-wall.onrender.com/api";

function Profile() {
  const [user, setUser] = useState(null);
  const [received, setReceived] = useState(0);
  const [given, setGiven] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);

  const [editKudos, setEditKudos] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [editMessage, setEditMessage] = useState("");
  const [editTagIds, setEditTagIds] = useState([]);

  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  const [currentTime, setCurrentTime] = useState(Date.now());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  async function fetchEditRequiredKudos() {
    const response = await fetch(
      `${API_URL}/kudos/my-edit-required`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || "Unable to fetch Kudos requiring edits."
      );
    }

    setEditKudos(data.kudos || []);
    setAvailableTags(data.available_tags || []);
  }

  useEffect(() => {
    async function fetchProfile() {
      try {
        if (!token) {
          setError("Please login to view your profile.");
          return;
        }

        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to fetch profile.");
        }

        setUser(data);

        const statsResponse = await fetch(`${API_URL}/kudos/home`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const statsData = await statsResponse.json();

        if (!statsResponse.ok) {
          throw new Error(
            statsData.detail || "Unable to fetch kudos statistics."
          );
        }

        setReceived(statsData.stats.received);
        setGiven(statsData.stats.given);
        setRecentActivity(statsData.recent_kudos || []);

        await fetchEditRequiredKudos();
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  function startEditing(item) {
    setEditingId(item.id);
    setEditMessage(item.message);
    setEditTagIds(item.tags.map((tag) => tag.id));
    setEditError("");
    setEditSuccess("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditMessage("");
    setEditTagIds([]);
    setEditError("");
  }

  function toggleTag(tagId) {
    setEditTagIds((previous) =>
      previous.includes(tagId)
        ? previous.filter((id) => id !== tagId)
        : [...previous, tagId]
    );
  }

  function getRemainingTime(deadline) {
    const remaining = new Date(deadline).getTime() - currentTime;

    if (remaining <= 0) {
      return "Time expired";
    }

    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor(
      (remaining % (1000 * 60 * 60)) / (1000 * 60)
    );
    const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

    return `${hours}h ${minutes}m ${seconds}s`;
  }

  async function submitEditedKudos(kudosId) {
    setEditError("");
    setEditSuccess("");

    if (editMessage.trim().length < 10) {
      setEditError("Message must contain at least 10 characters.");
      return;
    }

    if (editMessage.trim().length > 280) {
      setEditError("Message cannot exceed 280 characters.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/kudos/${kudosId}/edit`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: editMessage.trim(),
            tag_ids: editTagIds,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update Kudos.");
      }

      setEditSuccess(
        "Kudos submitted successfully! It is now waiting for Admin approval."
      );

      setEditingId(null);
      setEditMessage("");
      setEditTagIds([]);

      await fetchEditRequiredKudos();
    } catch (error) {
      setEditError(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="profile-spinner"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-error">
        <p>{error}</p>
      </div>
    );
  }

  if (!user) return null;

  const initial = user.name?.trim()?.charAt(0).toUpperCase() || "U";

  return (
    <div className="profile-page">

      <section className="profile-hero">
        <div className="profile-hero-content">
          <h1>My Profile</h1>

          <p>
            Your appreciation journey and contribution to our community.
          </p>

          <div className="profile-hero-user">
            <div className="profile-avatar">{initial}</div>

            <div className="profile-user-details">
              <h2>{user.name}</h2>
              <span className="profile-role">{user.role}</span>
              <span className="profile-email">{user.email}</span>
            </div>
          </div>
        </div>

        <div className="profile-hero-art">♡</div>
      </section>

      <div className="profile-stats">

        <div className="profile-stat-card">
          <div className="profile-stat-icon purple">♡</div>

          <div className="profile-stat-content">
            <span>KUDOS RECEIVED</span>
            <h2>{received}</h2>
            <p>Appreciation received</p>
          </div>
        </div>

        <div className="profile-stat-card">
          <div className="profile-stat-icon blue">↑</div>

          <div className="profile-stat-content">
            <span>KUDOS GIVEN</span>
            <h2>{given}</h2>
            <p>Appreciation shared</p>
          </div>
        </div>

        <div className="profile-stat-card">
          <div className="profile-stat-icon orange">♧</div>

          <div className="profile-stat-content">
            <span>YOUR CAMPUS</span>
            <h2 className="profile-campus-stat">
              {user.campus || "—"}
            </h2>
            <p>Community location</p>
          </div>
        </div>

      </div>

      <section className="profile-content-card profile-edit-section">

        <div className="profile-section-header">
          <div>
            <span>NEEDS YOUR ATTENTION</span>
            <h2>Kudos Requiring Your Edit</h2>
            <p>
              These Kudos were hidden by an administrator and need your changes.
            </p>
          </div>

          <span className="profile-count">
            {editKudos.length} Pending
          </span>
        </div>

        {editSuccess && (
          <p className="profile-success">{editSuccess}</p>
        )}

        {editKudos.length === 0 ? (
          <div className="profile-empty-state">
            <div className="profile-empty-icon">✓</div>
            <h3>No Kudos requiring edits</h3>
            <p>
              If an administrator asks you to edit a Kudos,
              it will appear here.
            </p>
          </div>
        ) : (
          <div className="profile-edit-list">
            {editKudos.map((item) => {
              const isEditing = editingId === item.id;
              const remaining = getRemainingTime(item.edit_deadline);
              const expired = remaining === "Time expired";

              return (
                <div className="profile-edit-item" key={item.id}>

                  <div className="profile-edit-top">
                    <strong>Kudos for {item.receiver_name}</strong>

                    <span className={`profile-deadline ${expired ? "expired" : ""}`}>
                      {remaining}
                    </span>
                  </div>

                  <div className="profile-admin-remark">
                    <strong>Admin Remark</strong>
                    <p>{item.admin_remark}</p>
                  </div>

                  {!isEditing ? (
                    <>
                      <p className="profile-original-message">
                        {item.message}
                      </p>

                      <div className="profile-edit-tags">
                        {item.tags.map((tag) => (
                          <span key={tag.id}>{tag.name}</span>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="profile-primary-button"
                        disabled={expired}
                        onClick={() => startEditing(item)}
                      >
                        Edit Kudos
                      </button>
                    </>
                  ) : (
                    <div className="profile-edit-form">

                      <label>Edit Message</label>

                      <textarea
                        value={editMessage}
                        onChange={(event) =>
                          setEditMessage(event.target.value)
                        }
                        maxLength={280}
                        rows={4}
                      />

                      <small>{editMessage.length}/280 characters</small>

                      <h4>Select Tags</h4>

                      <div className="profile-tag-options">
                        {availableTags.map((tag) => (
                          <label key={tag.id}>
                            <input
                              type="checkbox"
                              checked={editTagIds.includes(tag.id)}
                              onChange={() => toggleTag(tag.id)}
                            />
                            {tag.name}
                          </label>
                        ))}
                      </div>

                      {editError && (
                        <p className="profile-form-error">{editError}</p>
                      )}

                      <div className="profile-edit-actions">
                        <button
                          type="button"
                          className="profile-primary-button"
                          disabled={saving || expired}
                          onClick={() => submitEditedKudos(item.id)}
                        >
                          {saving ? "Submitting..." : "Submit for Admin Review"}
                        </button>

                        <button
                          type="button"
                          className="profile-secondary-button"
                          disabled={saving}
                          onClick={cancelEditing}
                        >
                          Cancel
                        </button>
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

      </section>

      <section className="profile-content-card profile-activity-section">

        <div className="profile-section-header">
          <div>
            <span>YOUR CONTRIBUTIONS</span>
            <h2>Recent Activity</h2>
            <p>Your latest kudos activity.</p>
          </div>

          <span className="profile-count">
            {recentActivity.length} Activities
          </span>
        </div>

        {recentActivity.length === 0 ? (
          <div className="profile-empty-state">
            <div className="profile-empty-icon">♡</div>
            <h3>No activity yet</h3>
            <p>
              Your received and given kudos will appear here.
            </p>
          </div>
        ) : (
          <div className="profile-activity-list">

            {recentActivity.map((item) => {
              const isReceived = item.receiver_id === user.id;

              return (
                <div className="profile-activity-item" key={item.id}>

                  <div className={`profile-activity-icon ${isReceived ? "received" : "given"}`}>
                    {isReceived ? "♡" : "↑"}
                  </div>

                  <div className="profile-activity-content">

                    <div className="profile-activity-top">
                      <h3>
                        {isReceived
                          ? `You received kudos from ${item.giver_name}`
                          : `You gave kudos to ${item.receiver_name}`}
                      </h3>

                      <span className={`profile-activity-badge ${isReceived ? "received-badge" : "given-badge"}`}>
                        {isReceived ? "Received" : "Given"}
                      </span>
                    </div>

                    <div className="profile-activity-message">
                      {item.message}
                    </div>

                    {item.tags?.length > 0 && (
                      <div className="profile-activity-tags">
                        {item.tags.map((tag, index) => (
                          <span key={index}>{tag}</span>
                        ))}
                      </div>
                    )}

                    <small className="profile-activity-date">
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
