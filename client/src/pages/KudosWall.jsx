
import { useState } from "react";

function KudosWall() {
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("All");
  const [campus, setCampus] = useState("All Campuses");

  return (
    <div>
      <div className="page-intro">
        <h1>Kudos Wall</h1>
        <p>
          A space to celebrate the amazing people and contributions
          across our community.
        </p>
      </div>

      <div className="wall-toolbar">
        <input
          type="text"
          placeholder="Search kudos or people..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select value={campus} onChange={e => setCampus(e.target.value)}>
          <option>All Campuses</option>
          <option>Sarjapur</option>
          <option>Pune</option>
          <option>Dantewada</option>
          <option>Jashpur</option>
          <option>Raipur</option>
          <option>Kishanganj</option>
          <option>Himachal Pradesh</option>
        </select>
      </div>

      <div className="filter-row">
        {["All", "Teamwork", "Ownership", "Innovation", "Leadership", "Support", "Excellence"].map(item => (
          <button
            key={item}
            className={tag === item ? "filter-chip active" : "filter-chip"}
            onClick={() => setTag(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="content-card">
        <div className="empty-state">
          <div className="empty-icon">♡</div>
          <h2>No kudos yet</h2>
          <p>
            When people start appreciating each other,
            their kudos will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}

export default KudosWall;
