
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  House,
  Heart,
  Trophy,
  UsersRound,
  CircleUserRound,
  Flag,
  CalendarDays,
  Building2,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { getUserRole } from "../utils/auth";

function Sidebar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [sidebarWidth, setSidebarWidth] = useState(250);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-width",
      `${sidebarWidth}px`
    );

    return () => {
      document.documentElement.style.removeProperty(
        "--sidebar-width"
      );
    };
  }, [sidebarWidth]);

  function handleResize(e) {
    const newWidth = Math.min(
      380,
      Math.max(200, e.clientX)
    );

    setSidebarWidth(newWidth);
  }

  useEffect(() => {
    async function fetchUser() {
      try {
        const token = localStorage.getItem("token");

        if (!token) return;

        const response = await fetch(
          "https://kudos-wall.onrender.com/api/auth/me",
          {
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

  const role = user?.role || getUserRole();

  const commonLinks = [
    { path: "/home", label: "Home", icon: House },
    { path: "/kudos", label: "Kudos Wall", icon: Heart },
    { path: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { path: "/people", label: "People", icon: UsersRound },
    { path: "/profile", label: "My Profile", icon: CircleUserRound },
  ];

  const initial =
    user?.name?.trim()?.charAt(0).toUpperCase() || "U";

  const displayRole = {
    member: "Member",
    campus_admin: "Campus Admin",
    org_admin: "Organization Admin",
  }[role] || "Member";

  function renderLink(item) {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        end
        className={({ isActive }) =>
          isActive ? "sidebar-link active" : "sidebar-link"
        }
      >
        <span className="sidebar-link-icon">
          <Icon size={19} strokeWidth={1.8} />
        </span>

        <span className="sidebar-link-label">
          {item.label}
        </span>
      </NavLink>
    );
  }

  return (
    <aside className="sidebar">

      <div className="sidebar-logo">
        <div className="logo-icon">K</div>

        <div className="sidebar-brand-text">
          <h2>Kudos Wall</h2>
          <p>Celebrate every contribution</p>
        </div>
      </div>

      <nav className="sidebar-menu">

        <div className="sidebar-section">
          <p className="menu-heading">MAIN MENU</p>

          <div className="sidebar-nav-group">
            {commonLinks.map(renderLink)}
          </div>
        </div>

        {(role === "campus_admin" || role === "org_admin") && (
          <div className="sidebar-section">
            <p className="menu-heading">ADMINISTRATION</p>

            <div className="sidebar-nav-group">
              {renderLink({
                path: "/reports",
                label: "Manage Reports",
                icon: Flag,
              })}

              {renderLink({
                path: "/digests",
                label: "Weekly Digests",
                icon: CalendarDays,
              })}
            </div>
          </div>
        )}

        {role === "org_admin" && (
          <div className="sidebar-section">
            <p className="menu-heading">
              ORGANIZATION MANAGEMENT
            </p>

            <div className="sidebar-nav-group">
              {renderLink({
                path: "/manage-campuses",
                label: "Manage Campuses",
                icon: Building2,
              })}

              {renderLink({
                path: "/manage-roles",
                label: "Manage Users & Roles",
                icon: ShieldCheck,
              })}
            </div>
          </div>
        )}

      </nav>

      <div className="sidebar-bottom">

        <div className="sidebar-account-label">
          YOUR ACCOUNT
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">{initial}</div>

          <div className="sidebar-user-info">
            <h4>{user?.name || "Loading..."}</h4>
            <p>{displayRole}</p>

            {user?.campus && (
              <p className="sidebar-user-campus">
                {user.campus}
              </p>
            )}
          </div>

          <span className="user-status-dot" />
        </div>

        <button
          type="button"
          className="logout-btn"
          onClick={handleLogout}
        >
          <span className="logout-icon">
            <LogOut size={17} strokeWidth={1.8} />
          </span>

          <span>Logout</span>
        </button>

      </div>

      {/* Sidebar Resize Handle */}
      <div
        className="sidebar-resize-handle"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) {
            handleResize(e);
          }
        }}
      />

    </aside>
  );
}

export default Sidebar;
