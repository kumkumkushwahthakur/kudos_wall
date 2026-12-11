import { useEffect, useState } from "react";
import "./home.css";

function Home() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://127.0.0.1:8000/api/kudos/home",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Session expired. Please login again."
              : "Unable to load dashboard data."
          );
        }

        const data = await response.json();

        setDashboard(data);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();

    window.addEventListener("kudos-updated", fetchDashboard);

    return () => {
      window.removeEventListener("kudos-updated", fetchDashboard);
    };
  }, []);

  const stats = dashboard?.stats;
  const recentKudos = dashboard?.recent_kudos || [];
  const topMembers = dashboard?.top_members || [];

  return (
    <div className="home-page">

      {/* ========================================
          PAGE HEADER
      ======================================== */}

      <div className="home-page-header">
        <div>
          <h1>Good to see you again 👋</h1>

          <p>
            Keep the appreciation going and make someone's day.
          </p>
        </div>
      </div>


      {/* ========================================
          HERO
      ======================================== */}

      <section className="home-hero">

        <div className="home-hero-content">

          <div className="home-hero-label">
            <span>✦</span>
            COMMUNITY APPRECIATION
          </div>

          <h2>
            Celebrate the people
            <br />
            who make a difference.
          </h2>

          <p>
            A little appreciation goes a long way.
            Recognize someone's effort and spread positivity
            across your community.
          </p>

          <a href="/kudos" className="home-hero-button">
            Appreciate someone
            <span>→</span>
          </a>

        </div>

        <div className="home-hero-decoration">
          <div className="hero-circle hero-circle-one"></div>
          <div className="hero-circle hero-circle-two"></div>

          <div className="hero-star">
            ✦
          </div>

          <div className="hero-heart">
            ♡
          </div>
        </div>

      </section>


      {/* ========================================
          ERROR
      ======================================== */}

      {error && (
        <div className="home-error">
          <span>!</span>
          {error}
        </div>
      )}


      {/* ========================================
          STATS
      ======================================== */}

      <section className="home-stats">

        {/* RECEIVED */}

        <div className="home-stat-card">

          <div className="home-stat-top">

            <div className="home-stat-icon received">
              ♡
            </div>

            <span className="home-stat-label">
              RECEIVED
            </span>

          </div>

          <h3>
            {loading
              ? "..."
              : stats?.received ?? 0}
          </h3>

          <p>
            Kudos received
          </p>

        </div>


        {/* GIVEN */}

        <div className="home-stat-card">

          <div className="home-stat-top">

            <div className="home-stat-icon given">
              ↑
            </div>

            <span className="home-stat-label">
              GIVEN
            </span>

          </div>

          <h3>
            {loading
              ? "..."
              : stats?.given ?? 0}
          </h3>

          <p>
            People appreciated
          </p>

        </div>


        {/* WEEKLY BUDGET */}

        <div className="home-stat-card">

          <div className="home-stat-top">

            <div className="home-stat-icon budget">
              ✦
            </div>

            <span className="home-stat-label">
              THIS WEEK
            </span>

          </div>

          <h3>
            {loading
              ? "..."
              : `${stats?.weekly_used ?? 0} / 5`}
          </h3>

          <p>
            Kudos available:{" "}
            {loading
              ? "..."
              : stats?.weekly_remaining ?? 5}
          </p>

          <div className="home-progress">

            <div
              className="home-progress-bar"
              style={{
                width: `${
                  loading
                    ? 0
                    : Math.min(
                        ((stats?.weekly_used ?? 0) / 5) * 100,
                        100
                      )
                }%`,
              }}
            ></div>

          </div>

        </div>

      </section>


      {/* ========================================
          MAIN CONTENT
      ======================================== */}

      <section className="home-main-grid">


        {/* ========================================
            RECENT KUDOS
        ======================================== */}

        <div className="home-card recent-card">

          <div className="home-card-header">

            <div>

              <span className="home-section-label">
                ACTIVITY
              </span>

              <h2>
                Recent Kudos
              </h2>

              <p>
                Latest appreciation from your community
              </p>

            </div>

            <a href="/kudos">
              View all →
            </a>

          </div>


          {loading ? (

            <div className="home-loading">

              <div className="home-loader"></div>

              <p>
                Loading recent kudos...
              </p>

            </div>

          ) : recentKudos.length > 0 ? (

            <div className="home-kudos-list">

              {recentKudos.map((item) => (

                <div
                  className="home-kudos-item"
                  key={item.id}
                >

                  <div className="home-kudos-avatar">
                    {item.receiver_name
                      ?.charAt(0)
                      .toUpperCase()}
                  </div>


                  <div className="home-kudos-body">

                    <div className="home-kudos-title">

                      <strong>
                        {item.giver_name}
                      </strong>

                      <span>
                        appreciated
                      </span>

                      <strong>
                        {item.receiver_name}
                      </strong>

                    </div>


                    <p>
                      {item.message}
                    </p>


                    {item.tags?.length > 0 && (

                      <div className="home-tags">

                        {item.tags.map((tag, index) => (
                          <span key={index}>
                            {tag}
                          </span>
                        ))}

                      </div>

                    )}

                  </div>


                  <div className="home-kudos-heart">
                    ♡
                  </div>

                </div>

              ))}

            </div>

          ) : (

            <div className="home-empty">

              <div className="home-empty-icon">
                ♡
              </div>

              <h3>
                No kudos yet
              </h3>

              <p>
                Appreciation from your community
                will appear here.
              </p>

            </div>

          )}

        </div>


        {/* ========================================
            TOP APPRECIATED
        ======================================== */}

        <div className="home-card leaderboard-card">

          <div className="home-card-header">

            <div>

              <span className="home-section-label">
                COMMUNITY
              </span>

              <h2>
                Top Appreciated
              </h2>

              <p>
                This week's leading members
              </p>

            </div>

            <a href="/leaderboard">
              View all →
            </a>

          </div>


          {loading ? (

            <div className="home-loading">

              <div className="home-loader"></div>

              <p>
                Loading leaderboard...
              </p>

            </div>

          ) : topMembers.length > 0 ? (

            <div className="home-members">

              {topMembers.map((member, index) => (

                <div
                  className="home-member"
                  key={member.id}
                >

                  <div
                    className={`home-rank rank-${index + 1}`}
                  >
                    {index + 1}
                  </div>


                  <div className="home-member-avatar">

                    {member.name
                      ?.charAt(0)
                      .toUpperCase()}

                  </div>


                  <div className="home-member-info">

                    <h3>
                      {member.name}
                    </h3>

                    <p>
                      {member.campus}
                    </p>

                  </div>


                  <div className="home-member-score">

                    <span>
                      ♡
                    </span>

                    {member.kudos_count}

                  </div>

                </div>

              ))}

            </div>

          ) : (

            <div className="home-empty">

              <div className="home-empty-icon">
                ♛
              </div>

              <h3>
                Leaderboard is waiting
              </h3>

              <p>
                Member rankings will appear here.
              </p>

            </div>

          )}

        </div>

      </section>


      {/* ========================================
          BOTTOM CTA
      ======================================== */}

      <section className="home-cta">

        <div className="home-cta-icon">
          ✦
        </div>

        <div className="home-cta-content">

          <h2>
            Someone deserves a little appreciation?
          </h2>

          <p>
            Take a moment to recognize their contribution.
          </p>

        </div>

        <a href="/kudos">

          Give Kudos

          <span>
            →
          </span>

        </a>

      </section>

    </div>
  );
}

export default Home;