
import { useEffect, useState } from "react";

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
    <div>
      <section className="welcome-section">
        <div>
          <p className="eyebrow">YOUR COMMUNITY, YOUR APPRECIATION</p>
          <h1>Welcome back! <span>👋</span></h1>
          <p>
            Every appreciation makes our community stronger.
            Take a moment to celebrate someone today.
          </p>
        </div>

        <div className="welcome-art">✦</div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon purple">♡</span>
          <p>Kudos Received</p>
          <h2>{loading ? "..." : stats?.received ?? 0}</h2>
          <small>Your appreciation moments</small>
        </div>

        <div className="stat-card">
          <span className="stat-icon blue">↑</span>
          <p>Kudos Given</p>
          <h2>{loading ? "..." : stats?.given ?? 0}</h2>
          <small>People you appreciated</small>
        </div>

        <div className="stat-card">
          <span className="stat-icon orange">✦</span>
          <p>Weekly Budget</p>
          <h2>
            {loading ? "..." : `${stats?.weekly_used ?? 0} / 5`}
          </h2>
          <small>
            {loading
              ? "Loading weekly budget..."
              : `${stats?.weekly_remaining ?? 5} kudos available this week`}
          </small>
        </div>
      </div>

      {error && <p className="dashboard-error">{error}</p>}

      <div className="home-grid">
        <section className="content-card">
          <div className="section-heading">
            <div>
              <h3>Recent Kudos</h3>
              <p>Latest appreciation from your community</p>
            </div>

            <a href="/kudos">View all →</a>
          </div>

          {loading ? (
            <div className="empty-state compact-empty">
              <p>Loading recent kudos...</p>
            </div>
          ) : recentKudos.length > 0 ? (
            <div className="recent-kudos-list">
              {recentKudos.map(item => (
                <div className="recent-kudos-item" key={item.id}>
                  <div className="recent-kudos-icon">♡</div>

                  <div className="recent-kudos-details">
                    <h4>
                      {item.giver_name}
                      <span> appreciated </span>
                      {item.receiver_name}
                    </h4>

                    <p>{item.message}</p>

                    {item.tags?.length > 0 && (
                      <div className="recent-kudos-tags">
                        {item.tags.map((tag, index) => (
                          <span key={index}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <div className="empty-icon">♡</div>
              <h3>No kudos to show yet</h3>
              <p>
                Appreciation shared by your community will appear here.
              </p>
            </div>
          )}
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h3>Top Appreciated</h3>
              <p>This week's leaderboard</p>
            </div>

            <a href="/leaderboard">View all →</a>
          </div>

          {loading ? (
            <div className="empty-state compact-empty">
              <p>Loading leaderboard...</p>
            </div>
          ) : topMembers.length > 0 ? (
            <div className="top-member-list">
              {topMembers.map((member, index) => (
                <div className="top-member-item" key={member.id}>
                  <span className="top-member-rank">
                    {index + 1}
                  </span>

                  <div className="top-member-avatar">
                    {member.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="top-member-details">
                    <h4>{member.name}</h4>
                    <p>{member.campus}</p>
                  </div>

                  <span className="top-member-count">
                    ♡ {member.kudos_count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <div className="empty-icon">♛</div>
              <h3>Leaderboard is waiting</h3>
              <p>Member rankings will appear here.</p>
            </div>
          )}
        </section>
      </div>

      <section className="bottom-banner">
        <div>
          <h3>Know someone doing amazing work?</h3>
          <p>Take a moment to appreciate their contribution.</p>
        </div>

        <a href="/kudos">Explore Kudos Wall →</a>
      </section>
    </div>
  );
}

export default Home;
