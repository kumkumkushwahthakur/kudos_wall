import { useEffect, useState } from "react";
import "./leaderboard.css";

function Leaderboard() {
  const [campus, setCampus] = useState("All Campuses");
  const [leaderboard, setLeaderboard] = useState([]);
  const [week, setWeek] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const url =
        campus === "All Campuses"
          ? "https://kudos-wall.onrender.com/api/leaderboard/"
          : `https://kudos-wall.onrender.com/api/leaderboard/?campus=${encodeURIComponent(
              campus
            )}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load leaderboard.");
      }

      setLeaderboard(data.leaderboard || []);
      setWeek(data.week || "");
    } catch (err) {
      console.error("Leaderboard error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [campus]);

  const totalScore = leaderboard.reduce(
    (total, member) => total + Number(member.score || 0),
    0
  );

  const topReceiver = leaderboard.length > 0 ? leaderboard[0] : null;

  const rankedMembers = leaderboard.length;

  return (
    <div className="leaderboard-page">

      {/* ========================================
          HEADER
      ======================================== */}

      <section className="leaderboard-hero">

        <div className="leaderboard-hero-content">

          <span className="leaderboard-hero-label">
            RECOGNITION & APPRECIATION
          </span>

          <h1>Leaderboard</h1>

          <p>
            Celebrating the people spreading appreciation
            across our community.
          </p>

        </div>
        <div className="leaderboard-hero-art">
          ♛
        </div>

      </section>


      {/* ========================================
          FILTER
      ======================================== */}

      <div className="leaderboard-filter-card">

        <div className="leaderboard-filter-text">

          <span>EXPLORE</span>

          <h3>Weekly Rankings</h3>

          <p>
            See who is receiving the most appreciation this week.
          </p>

        </div>

        <div className="leaderboard-filter-control">

          <label>Campus</label>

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

      </div>


      {/* ========================================
          SUMMARY CARDS
      ======================================== */}

      <div className="leaderboard-summary">

        <div className="leaderboard-stat-card">

          <div className="leaderboard-stat-icon purple">
            ♛
          </div>

          <div className="leaderboard-stat-content">

            <span>TOP RECEIVER</span>

            <h2>
              {topReceiver ? topReceiver.name : "—"}
            </h2>

            <p>
              {topReceiver
                ? `${topReceiver.score} ${
                    Number(topReceiver.score) === 1
                      ? "point"
                      : "points"
                  }`
                : "No data yet"}
            </p>

          </div>

        </div>


        <div className="leaderboard-stat-card">

          <div className="leaderboard-stat-icon blue">
            ♡
          </div>

          <div className="leaderboard-stat-content">

            <span>TOTAL KUDOS SCORE</span>

            <h2>{totalScore}</h2>

            <p>
              {week
                ? `Appreciation • ${week}`
                : "Appreciation this week"}
            </p>

          </div>

        </div>


        <div className="leaderboard-stat-card">

          <div className="leaderboard-stat-icon orange">
            ♧
          </div>

          <div className="leaderboard-stat-content">

            <span>RANKED MEMBERS</span>

            <h2>{rankedMembers}</h2>

            <p>Members receiving kudos</p>

          </div>

        </div>

      </div>


      {/* ========================================
          ERROR
      ======================================== */}

      {error && (
        <div className="leaderboard-error">

          <div>
            <strong>Unable to load leaderboard</strong>

            <p>{error}</p>
          </div>

          <button
            className="leaderboard-retry"
            onClick={fetchLeaderboard}
          >
            Retry
          </button>

        </div>
      )}


      {/* ========================================
          LOADING
      ======================================== */}

      {loading && !error && (
        <div className="leaderboard-loading">

          <div className="leaderboard-spinner"></div>

          <p>Loading leaderboard...</p>

        </div>
      )}


      {/* ========================================
          EMPTY
      ======================================== */}

      {!loading && !error && leaderboard.length === 0 && (
        <section className="leaderboard-empty">

          <div className="leaderboard-empty-icon">
            ♛
          </div>

          <h2>No rankings yet</h2>

          <p>
            Leaderboard data will appear once members start
            receiving kudos.
          </p>

        </section>
      )}


      {/* ========================================
          LEADERBOARD
      ======================================== */}

      {!loading && !error && leaderboard.length > 0 && (
        <section className="leaderboard-card">

          <div className="leaderboard-section-header">

            <div>

              <span>EXPLORE</span>

              <h2>Member Rankings</h2>

              <p>
                Rankings based on kudos received
                {week ? ` • ${week}` : ""}
              </p>

            </div>

            <div className="leaderboard-count">
              {rankedMembers} members
            </div>

          </div>


          {/* ========================================
              TOP 3 SMALL CARDS
          ======================================== */}

          <div className="leaderboard-top-three">

            {leaderboard.slice(0, 3).map((member, index) => {

              const rank = member.rank || index + 1;

              return (
                <div
                  className={`leaderboard-top-card rank-${rank}`}
                  key={member.user_id}
                >

                  <div className="top-card-medal">

                    {rank === 1
                      ? "🥇"
                      : rank === 2
                      ? "🥈"
                      : "🥉"}

                  </div>

                  <div className="top-card-avatar">

                    {member.name
                      ? member.name.charAt(0).toUpperCase()
                      : "?"}

                  </div>

                  <h3>{member.name}</h3>

                  <p className="top-card-campus">
                    {member.campus || "—"}
                  </p>

                  <div className="top-card-score">

                    <strong>{member.score}</strong>

                    <span>
                      {Number(member.score) === 1
                        ? "point"
                        : "points"}
                    </span>

                  </div>

                  <div className="top-card-givers">

                    {member.distinct_givers || 0}{" "}
                    {Number(member.distinct_givers) === 1
                      ? "giver"
                      : "givers"}

                  </div>

                </div>
              );
            })}

          </div>


          {/* ========================================
              REMAINING MEMBERS
          ======================================== */}

          {leaderboard.length > 3 && (
            <div className="leaderboard-members">

              {leaderboard.slice(3).map((member, index) => {

                const rank = member.rank || index + 4;

                return (
                  <div
                    className="leaderboard-member-card"
                    key={member.user_id}
                  >

                    <div className="member-rank">
                      {rank}
                    </div>

                    <div className="member-avatar">

                      {member.name
                        ? member.name.charAt(0).toUpperCase()
                        : "?"}

                    </div>

                    <div className="member-info">

                      <h3>{member.name}</h3>

                      <p>
                        {member.campus || "—"}
                      </p>

                    </div>

                    <div className="member-givers">

                      <strong>
                        {member.distinct_givers || 0}
                      </strong>

                      <span>
                        {Number(member.distinct_givers) === 1
                          ? "giver"
                          : "givers"}
                      </span>

                    </div>

                    <div className="member-score">

                      <strong>{member.score}</strong>

                      <span>
                        {Number(member.score) === 1
                          ? "point"
                          : "points"}
                      </span>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </section>
      )}


      {/* ========================================
          FOOTER CTA
      ======================================== */}

      <section className="leaderboard-footer">

        <div className="leaderboard-footer-icon">
          ♡
        </div>

        <div className="leaderboard-footer-content">

          <span>KEEP THE APPRECIATION GOING</span>

          <h3>
            Someone deserves a little recognition?
          </h3>

          <p>
            Give Kudos and help them climb the leaderboard.
          </p>

        </div>

        <a
          href="/kudos"
          className="leaderboard-footer-button"
        >
          <span>＋</span>
          Give Kudos
        </a>

      </section>

    </div>
  );
}

export default Leaderboard;