
function Home() {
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
          <h2>—</h2>
          <small>Your appreciation moments</small>
        </div>

        <div className="stat-card">
          <span className="stat-icon blue">↑</span>
          <p>Kudos Given</p>
          <h2>—</h2>
          <small>People you appreciated</small>
        </div>

        <div className="stat-card">
          <span className="stat-icon orange">✦</span>
          <p>Weekly Budget</p>
          <h2>— / 5</h2>
          <small>Kudos available this week</small>
        </div>
      </div>

      <div className="home-grid">
        <section className="content-card">
          <div className="section-heading">
            <div>
              <h3>Recent Kudos</h3>
              <p>Latest appreciation from your community</p>
            </div>

            <a href="/kudos">View all →</a>
          </div>

          <div className="empty-state compact-empty">
            <div className="empty-icon">♡</div>
            <h3>No kudos to show yet</h3>
            <p>Appreciation shared by your community will appear here.</p>
          </div>
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h3>Top Appreciated</h3>
              <p>This week's leaderboard</p>
            </div>

            <a href="/leaderboard">View all →</a>
          </div>

          <div className="empty-state compact-empty">
            <div className="empty-icon">♛</div>
            <h3>Leaderboard is waiting</h3>
            <p>Member rankings will appear here.</p>
          </div>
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
