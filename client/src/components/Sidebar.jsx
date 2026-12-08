
import { NavLink, useNavigate } from "react-router-dom";
import { getUserRole } from "../utils/auth";

function Sidebar() {
  const navigate = useNavigate();
  const role = getUserRole();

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

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">K</div>
        <div>
          <h2>Kudos Wall</h2>
          <p>Celebrate every contribution</p>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="menu-heading">MENU</p>

        {commonLinks.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {(role === "campus_admin" || role === "org_admin") && (
          <>
            <p className="menu-heading account-heading">
              CAMPUS ADMINISTRATION
            </p>

            <NavLink
              to="/reports"
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <span>⚑</span>
              Reports
            </NavLink>
          </>
        )}

        {role === "org_admin" && (
          <>
            <p className="menu-heading account-heading">
              ORGANISATION
            </p>

            <NavLink
              to="/manage-campuses"
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <span>⌂</span>
              Manage Campuses
            </NavLink>

            <NavLink
              to="/manage-roles"
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <span>♙</span>
              Manage Roles
            </NavLink>

            <NavLink
              to="/digests"
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <span>▤</span>
              Weekly Digests
            </NavLink>
          </>
        )}
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="user-avatar">U</div>
          <div>
            <h4>My Account</h4>
            <p>
              {role === "org_admin"
                ? "Org Admin"
                : role === "campus_admin"
                ? "Campus Admin"
                : "Member"}
            </p>
          </div>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          ↪ Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
