
import { useState } from "react";

function Leaderboard() {
  const [campus, setCampus] = useState("All Campuses");
  const [period, setPeriod] = useState("This Week");

  return (
    <div>
      <div className="page-intro">
        <h1>Leaderboard</h1>
        <p>Celebrating the people spreading appreciation.</p>
      </div>

      <div className="leaderboard-filters">
        <select
          value={period}
          onChange={e => setPeriod(e.target.value)}
        >
          <option>This Week</option>
          <option>Last Week</option>
        </select>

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
      </div>

      <div className="leaderboard-summary">
        <div className="content-card">
          <span className="stat-icon purple">♛</span>
          <p>Top Receiver</p>
          <h2>—</h2>
          <small>Member with most kudos</small>
        </div>

        <div className="content-card">
          <span className="stat-icon blue">♡</span>
          <p>Total Kudos</p>
          <h2>—</h2>
          <small>Appreciation this week</small>
        </div>

        <div className="content-card">
          <span className="stat-icon orange">♧</span>
          <p>Active Members</p>
          <h2>—</h2>
          <small>Members participating</small>
        </div>
      </div>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h3>Member Rankings</h3>
            <p>Rankings based on kudos received</p>
          </div>
        </div>

        <div className="empty-state">
          <div className="empty-icon">♛</div>
          <h2>Rankings will appear here</h2>
          <p>
            Leaderboard data will be available once the backend
            is connected.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Leaderboard;
