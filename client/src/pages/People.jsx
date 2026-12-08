
import { useState } from "react";

function People() {
  const [search, setSearch] = useState("");
  const [campus, setCampus] = useState("All Campuses");
  const [role, setRole] = useState("All Roles");

  return (
    <div>
      <div className="page-intro">
        <h1>People</h1>
        <p>Meet the people who make our community special.</p>
      </div>

      <div className="people-filters">
        <input
          placeholder="Search members by name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={campus}
          onChange={e => setCampus(e.target.value)}
        >
          <option>All Campuses</option>
          <option>Sarjapur</option>
          <option>Pune</option>
          <option>Dantewada</option>
          <option>Jashpur</option>
          <option>Raipur</option>
          <option>Kishanganj</option>
          <option>Himachal Pradesh</option>
        </select>

        <select
          value={role}
          onChange={e => setRole(e.target.value)}
        >
          <option>All Roles</option>
          <option>Member</option>
          <option>Campus Admin</option>
          <option>Org Admin</option>
        </select>
      </div>

      <div className="people-grid">
        <div className="content-card empty-state">
          <div className="empty-icon">♧</div>
          <h2>No members to display</h2>
          <p>
            Members will appear here after connecting the backend.
          </p>
        </div>
      </div>
    </div>
  );
}

export default People;
