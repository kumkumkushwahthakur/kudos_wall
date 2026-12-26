
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./userProfile.css";

function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchUserProfile() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `https://kudos-wall.onrender.com/api/users/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load profile.");
        }

        setUser(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchUserProfile();
  }, [userId]);

  const getInitials = (name) => {
    return (name || "U")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  };

  const getRoleName = (role) => {
    const roles = {
      member: "Student",
      campus_admin: "Campus Admin",
      org_admin: "Organization Admin",
    };

    return roles[role] || role || "Member";
  };

  if (loading) {
    return (
      <div className="user-profile-message">
        <div className="user-profile-spinner"></div>
        <h2>Loading Profile...</h2>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="user-profile-message">
        <div className="user-profile-message-icon">⚠️</div>
        <h2>Profile Not Available</h2>
        <p>{error || "User not found."}</p>

        <button onClick={() => navigate("/people")}>
          Back to People
        </button>
      </div>
    );
  }

  return (
    <div className="user-profile-page">
      <button
        className="user-profile-back"
        onClick={() => navigate("/people")}
      >
        ← Back to People
      </button>

      <section className="user-profile-header">
        <div className="user-profile-avatar">
          {getInitials(user.name)}
        </div>

        <div className="user-profile-details">
          <span className="user-profile-label">
            COMMUNITY PROFILE
          </span>

          <h1>{user.name}</h1>

          <span className={`user-profile-role role-${user.role}`}>
            {getRoleName(user.role)}
          </span>

          <p className="user-profile-campus">
            📍 {user.campus || "Campus not specified"}
          </p>
        </div>
      </section>

      <section className="user-profile-stats">
        <div className="user-profile-stat-card">
          <div className="user-profile-stat-icon purple">💜</div>
          <p>Kudos Received</p>
          <h2>{user.kudos_received ?? 0}</h2>
          <span>Appreciation from the community</span>
        </div>

        <div className="user-profile-stat-card">
          <div className="user-profile-stat-icon blue">🎉</div>
          <p>Kudos Given</p>
          <h2>{user.kudos_given ?? 0}</h2>
          <span>Appreciation shared with others</span>
        </div>

        <div className="user-profile-stat-card">
          <div className="user-profile-stat-icon orange">🏫</div>
          <p>Campus</p>
          <h2 className="user-profile-campus-name">
            {user.campus || "N/A"}
          </h2>
          <span>Community location</span>
        </div>
      </section>

      <section className="user-profile-about">
        <div className="user-profile-about-icon">✦</div>

        <div>
          <h2>About This Member</h2>
          <p>
            {user.name} is a part of the Kudos Wall community
            {user.campus ? ` at ${user.campus}` : ""}.
            Explore their contributions and celebrate
            appreciation across the community.
          </p>
        </div>
      </section>
    </div>
  );
}

export default UserProfile;
