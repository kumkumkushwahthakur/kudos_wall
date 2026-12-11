
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getUserRole } from "../utils/auth";

function Sidebar() {
  const navigate = useNavigate();
  const role = getUserRole();

  const [user, setUser] = useState(null);

  useEffect(() => {
    async function fetchUser() {
      try {
        const token = localStorage.getItem("token");

        if (!token) return;

        const response = await fetch(
          "http://127.0.0.1:8000/api/auth/me",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch user details");
        }

        const data = await response.json();
        setUser(data);
      } catch (error) {
        console.error("Sidebar user error:", error);
      }
    }

    fetchUser();
  }, []);

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  const commonLinks = [
    { path: "/home", label: "Home", icon: "⌂" },
    { path: "/kudos", label: "Kudos Wall", icon: "♡" },
    { path: "/leaderboard", label: "Leaderboard", icon: "♛" },
    { path: "/people", label: "People", icon: "♙" },
    { path: "/profile", label: "My Profile", icon: "⚙" },
  ];

  const initial =
    user?.name?.trim()?.charAt(0).toUpperCase() || "U";

  const displayRole = role
    ? role.replaceAll("_", " ")
    : "Member";

  function renderLink(item) {
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end
        className={({ isActive }) =>
          isActive ? "sidebar-link active" : "sidebar-link"
        }
      >
        <span className="sidebar-link-icon">{item.icon}</span>
        <span className="sidebar-link-label">{item.label}</span>
        <span className="sidebar-active-indicator" />
      </NavLink>
    );
  }

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-logo">
        <div className="logo-icon">K</div>

        <div className="sidebar-brand-text">
          <h2>Kudos Wall</h2>
          <p>Celebrate every contribution</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-menu">
        <p className="menu-heading">MAIN MENU</p>

        <div className="sidebar-nav-group">
          {commonLinks.map(renderLink)}
        </div>

        {(role === "campus_admin" || role === "org_admin") && (
          <>
            <p className="menu-heading account-heading">
              CAMPUS ADMINISTRATION
            </p>

            <div className="sidebar-nav-group">
              {renderLink({
                path: "/reports",
                label: "Reports",
                icon: "⚑",
              })}
            </div>
          </>
        )}

        {role === "org_admin" && (
          <>
            <p className="menu-heading account-heading">
              ORGANISATION
            </p>

            <div className="sidebar-nav-group">
              {renderLink({
                path: "/manage-campuses",
                label: "Manage Campuses",
                icon: "⌂",
              })}

              {renderLink({
                path: "/manage-roles",
                label: "Manage Roles",
                icon: "♙",
              })}

              {renderLink({
                path: "/digests",
                label: "Weekly Digests",
                icon: "▤",
              })}
            </div>
          </>
        )}
      </nav>

      {/* User Account */}
      <div className="sidebar-bottom">
        <div className="sidebar-account-label">YOUR ACCOUNT</div>

        <div className="sidebar-user">
          <div className="user-avatar">{initial}</div>

          <div className="sidebar-user-info">
            <h4>{user?.name || "Loading..."}</h4>
            <p>{user?.campus || displayRole}</p>
          </div>

          <span className="user-status-dot" />
        </div>

        <button
          type="button"
          className="logout-btn"
          onClick={handleLogout}
        >
          <span className="logout-icon">↪</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

