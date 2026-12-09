import { useEffect, useState } from "react";
import "./leaderboard.css";

function Leaderboard() {
  const [campus, setCampus] = useState("All Campuses");
  const [leaderboard, setLeaderboard] = useState([]);
  const [week, setWeek] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchLeaderboard();
  }, [campus]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      let url = "http://127.0.0.1:8000/api/leaderboard/";

      if (campus !== "All Campuses") {
        url += `?campus=${encodeURIComponent(campus)}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to load leaderboard"
        );
      }

      setLeaderboard(data.leaderboard || []);
      setWeek(data.week || "");
    } catch (error) {
      console.error(error);
      setError(error.message);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  const topReceiver =
    leaderboard.length > 0 ? leaderboard[0] : null;

  const totalKudos = leaderboard.reduce(
    (total, user) => total + Number(user.score || 0),
    0
  );

  return (
    <div className="leaderboard-page">

      {/* Page Header */}
      <div className="page-intro">
        <h1>Leaderboard</h1>
        <p>
          Celebrating the people spreading appreciation.
        </p>
      </div>

      {/* Filters */}
      <div className="leaderboard-filters">
        <select
          value={campus}
          onChange={(e) => setCampus(e.target.value)}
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

      {/* Summary Cards */}
      <div className="leaderboard-summary">

        {/* Top Receiver */}
        <div className="content-card leaderboard-stat-card">
          <span className="stat-icon purple">♛</span>

          <p>Top Receiver</p>

          <h2>
            {topReceiver ? topReceiver.name : "—"}
          </h2>

          <small>
            {topReceiver
              ? `${topReceiver.score} ${
                  Number(topReceiver.score) === 1
                    ? "point"
                    : "points"
                }`
              : "No data available"}
          </small>
        </div>

        {/* Total Kudos */}
        <div className="content-card leaderboard-stat-card">
          <span className="stat-icon blue">♡</span>

          <p>Total Kudos Score</p>

          <h2>{totalKudos}</h2>

          <small>Appreciation this week</small>
        </div>

        {/* Ranked Members */}
        <div className="content-card leaderboard-stat-card">
          <span className="stat-icon orange">♧</span>

          <p>Ranked Members</p>

          <h2>{leaderboard.length}</h2>

          <small>Members receiving kudos</small>
        </div>

      </div>

      {/* Rankings */}
      <section className="content-card leaderboard-card">

        <div className="section-heading">
          <div>
            <h3>Member Rankings</h3>

            <p>
              Rankings based on kudos received
              {week && ` • ${week}`}
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="leaderboard-message">
            <div className="loading-spinner"></div>
            <p>Loading leaderboard...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="leaderboard-message">
            <div className="message-icon">⚠️</div>

            <h3>Unable to load leaderboard</h3>

            <p>{error}</p>

            <button
              className="retry-button"
              onClick={fetchLeaderboard}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          leaderboard.length === 0 && (
            <div className="leaderboard-message">
              <div className="message-icon">♛</div>

              <h3>No Rankings Yet</h3>

              <p>
                No leaderboard data available for this
                week.
              </p>
            </div>
          )}

        {/* Table */}
        {!loading &&
          !error &&
          leaderboard.length > 0 && (
            <div className="leaderboard-table-wrapper">

              <div className="leaderboard-table">

                {/* Table Header */}
                <div className="leaderboard-table-header">

                  <div className="rank-column">
                    Rank
                  </div>

                  <div className="member-column">
                    Member
                  </div>

                  <div className="campus-column">
                    Campus
                  </div>

                  <div className="givers-column">
                    Givers
                  </div>

                  <div className="score-column">
                    Score
                  </div>

                </div>

                {/* Table Rows */}
                {leaderboard.map((user) => (
                  <div
                    className={`leaderboard-table-row ${
                      user.rank <= 3
                        ? "top-rank-row"
                        : ""
                    }`}
                    key={user.user_id}
                  >

                    {/* Rank */}
                    <div className="rank-column">
                      <div className="rank-number">

                        {user.rank === 1 && (
                          <span className="medal">
                            🥇
                          </span>
                        )}

                        {user.rank === 2 && (
                          <span className="medal">
                            🥈
                          </span>
                        )}

                        {user.rank === 3 && (
                          <span className="medal">
                            🥉
                          </span>
                        )}

                        {user.rank > 3 && (
                          <span className="normal-rank">
                            {user.rank}
                          </span>
                        )}

                      </div>
                    </div>

                    {/* Member */}
                    <div className="member-column">
                      <div className="member-info">

                        <div className="member-avatar">
                          {user.name
                            ?.charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="member-details">
                          <strong>
                            {user.name}
                          </strong>

                          <span>
                            Member
                          </span>
                        </div>

                      </div>
                    </div>

                    {/* Campus */}
                    <div className="campus-column">
                      <span className="campus-name">
                        {user.campus || "—"}
                      </span>
                    </div>

                    {/* Givers */}
                    <div className="givers-column">
                      <span className="giver-count">
                        {user.distinct_givers}
                      </span>

                      <span className="giver-label">
                        {Number(user.distinct_givers) ===
                        1
                          ? "giver"
                          : "givers"}
                      </span>
                    </div>

                    {/* Score */}
                    <div className="score-column">
                      <div className="score-value">
                        <strong>
                          {user.score}
                        </strong>

                        <span>
                          {Number(user.score) === 1
                            ? "point"
                            : "points"}
                        </span>
                      </div>
                    </div>

                  </div>
                ))}

              </div>
            </div>
          )}

      </section>
    </div>
  );
}

export default Leaderboard;
