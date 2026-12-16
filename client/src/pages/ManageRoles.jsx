
import { useEffect, useState } from "react";
import "./manageRoles.css";

const API_URL = "https://kudos-wall.onrender.com/api";

const roleOptions = [
  { value: "member", label: "Member" },
  { value: "campus_admin", label: "Campus Admin" },
  { value: "org_admin", label: "Organization Admin" },
];

const campuses = [
  "Sarjapur",
  "Pune",
  "Dantewada",
  "Jashpur",
  "Raipur",
  "Kishanganj",
  "Himachal Pradesh",
];

function ManageRoles() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [campusFilter, setCampusFilter] = useState("All Campuses");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [selectedRoles, setSelectedRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function fetchUsers() {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login again to manage user roles.");
        setUsers([]);
        return;
      }

      const params = new URLSearchParams();

      if (search.trim()) {
        params.append("search", search.trim());
      }

      if (campusFilter !== "All Campuses") {
        params.append("campus", campusFilter);
      }

      const response = await fetch(
        `${API_URL}/users/search?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load users.");
      }

      setUsers(data);
      setSelectedRoles((previous) => {
        const updated = { ...previous };

        data.forEach((user) => {
          updated[user.id] = user.role;
        });

        return updated;
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, [search, campusFilter]);

  const filteredUsers = users.filter((user) => {
    if (roleFilter === "All Roles") return true;
    return user.role === roleFilter;
  });

  const roleCounts = {
    member: users.filter((user) => user.role === "member").length,
    campus_admin: users.filter((user) => user.role === "campus_admin").length,
    org_admin: users.filter((user) => user.role === "org_admin").length,
  };

  function handleRoleChange(userId, role) {
    setSelectedRoles((previous) => ({
      ...previous,
      [userId]: role,
    }));
  }

  async function updateRole(user) {
    const newRole = selectedRoles[user.id];

    if (!newRole || newRole === user.role) {
      return;
    }

    try {
      setUpdatingId(user.id);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/users/${user.id}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update role.");
      }

      setSuccess(`${user.name}'s role updated successfully.`);
      await fetchUsers();
    } catch (err) {
      setError(err.message || "Unable to update role.");
    } finally {
      setUpdatingId(null);
    }
  }

  function getRoleLabel(role) {
    return roleOptions.find((item) => item.value === role)?.label || role;
  }

  return (
    <div className="manage-roles-page">
      <section className="manage-roles-hero">
        <div className="manage-roles-hero-content">
          <span className="manage-roles-hero-eyebrow">
            ORGANIZATION CONTROL CENTER
          </span>
          <h1>Manage Roles</h1>
          <p>
            Manage your community members, assign responsibilities and
            control access across your organization.
          </p>
          <div className="manage-roles-hero-note">
            <span>✦</span>
            Keep your organization access organized and secure.
          </div>
        </div>
        <div className="manage-roles-hero-art" aria-hidden="true">
          <div className="hero-art-circle hero-art-circle-one" />
          <div className="hero-art-circle hero-art-circle-two" />
          <div className="hero-art-card">
            <span className="hero-art-icon">♙</span>
            <span className="hero-art-card-line" />
            <span className="hero-art-card-line short" />
            <span className="hero-art-card-check">✓</span>
          </div>
        </div>
      </section>

      <section className="manage-roles-stats">
        <div className="manage-stat-card">
          <div className="manage-stat-icon member-stat-icon">♡</div>
          <div className="manage-stat-info">
            <span>Total Members</span>
            <strong>{roleCounts.member}</strong>
            <small>Community members</small>
          </div>
          <span className="manage-stat-symbol">01</span>
        </div>

        <div className="manage-stat-card">
          <div className="manage-stat-icon campus-stat-icon">♙</div>
          <div className="manage-stat-info">
            <span>Campus Admins</span>
            <strong>{roleCounts.campus_admin}</strong>
            <small>Campus-level access</small>
          </div>
          <span className="manage-stat-symbol">02</span>
        </div>

        <div className="manage-stat-card">
          <div className="manage-stat-icon org-stat-icon">♛</div>
          <div className="manage-stat-info">
            <span>Organization Admins</span>
            <strong>{roleCounts.org_admin}</strong>
            <small>Organization-level access</small>
          </div>
          <span className="manage-stat-symbol">03</span>
        </div>
      </section>

      <div className="manage-roles-content-grid">
        <section className="manage-users-section">
          <div className="manage-users-heading">
            <div>
              <span className="manage-section-eyebrow">PEOPLE & PERMISSIONS</span>
              <h2>Manage User Access</h2>
              <p>Search members and update their assigned roles.</p>
            </div>
            <span className="total-users-badge">
              {filteredUsers.length} Users
            </span>
          </div>

          <div className="user-search-filters">
            <div className="user-search-box">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search by member name..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <select
              value={campusFilter}
              onChange={(event) => setCampusFilter(event.target.value)}
            >
              <option value="All Campuses">All Campuses</option>
              {campuses.map((campus) => (
                <option key={campus} value={campus}>
                  {campus}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="All Roles">All Roles</option>
              {roleOptions.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {success && (
            <div className="manage-roles-success" role="status">
              <span>✓</span>
              {success}
              <button type="button" onClick={() => setSuccess("")}>
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="manage-roles-error" role="alert">
              <span>!</span>
              {error}
              <button type="button" onClick={() => setError("")}>
                ×
              </button>
            </div>
          )}

          {loading ? (
            <div className="manage-roles-empty">
              <span className="manage-roles-loader" />
              <h3>Loading members...</h3>
              <p>Please wait while we fetch user details.</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="manage-roles-empty">
              <span>♙</span>
              <h3>No members found</h3>
              <p>Try changing your search or filters.</p>
            </div>
          ) : (
            <div className="manage-users-list">
              {filteredUsers.map((user) => {
                const changed = selectedRoles[user.id] !== user.role;

                return (
                  <div className="manage-user-card" key={user.id}>
                    <div className="manage-user-avatar">
                      {user.name?.trim()?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="manage-user-details">
                      <h3>{user.name}</h3>
                      <p className="manage-user-email">{user.email}</p>
                      <div className="manage-user-meta">
                        <span>{user.campus || "No campus assigned"}</span>
                        <span className={`current-role-badge ${user.role}`}>
                          {getRoleLabel(user.role)}
                        </span>
                      </div>
                    </div>

                    <div className="manage-user-actions">
                      <label htmlFor={`role-${user.id}`}>Change role</label>
                      <select
                        id={`role-${user.id}`}
                        value={selectedRoles[user.id] || user.role}
                        onChange={(event) =>
                          handleRoleChange(user.id, event.target.value)
                        }
                      >
                        {roleOptions.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={!changed || updatingId === user.id}
                        onClick={() => updateRole(user)}
                      >
                        {updatingId === user.id ? "Updating..." : "Update Role"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="manage-roles-footer">
            Role changes take effect immediately after a successful update.
          </div>
        </section>

        <aside className="role-access-panel">
          <div className="role-access-heading">
            <span className="manage-section-eyebrow">ACCESS OVERVIEW</span>
            <h2>Role Permissions</h2>
            <p>Each role has different responsibilities within Kudos Wall.</p>
          </div>

          <div className="role-access-item">
            <div className="role-access-icon member">♡</div>
            <div>
              <h3>Member</h3>
              <p>Give, receive and react to kudos. View the community leaderboard.</p>
            </div>
          </div>

          <div className="role-access-item">
            <div className="role-access-icon campus_admin">♙</div>
            <div>
              <h3>Campus Admin</h3>
              <p>Access reports and digests for their assigned campus.</p>
            </div>
          </div>

          <div className="role-access-item">
            <div className="role-access-icon org_admin">♛</div>
            <div>
              <h3>Organization Admin</h3>
              <p>Manage campuses, user roles, organization reports and digests.</p>
            </div>
          </div>

          <div className="role-access-tip">
            <span>✦</span>
            <div>
              <strong>Access tip</strong>
              <p>
                Assign admin permissions only to trusted people who need
                management access.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ManageRoles;
