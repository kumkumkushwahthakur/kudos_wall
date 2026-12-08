
function Profile() {
  return (
    <div>
      <div className="page-intro">
        <h1>My Profile</h1>
        <p>Your appreciation journey and activity.</p>
      </div>

      <section className="content-card profile-header">
        <div className="profile-avatar">U</div>

        <div>
          <h2>Your Name</h2>
          <p>Member</p>
          <span className="profile-status">Profile details will appear here</span>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon purple">♡</span>
          <p>Kudos Received</p>
          <h2>—</h2>
        </div>

        <div className="stat-card">
          <span className="stat-icon blue">↑</span>
          <p>Kudos Given</p>
          <h2>—</h2>
        </div>

        <div className="stat-card">
          <span className="stat-icon orange">♧</span>
          <p>Campus</p>
          <h2 className="campus-stat">—</h2>
        </div>
      </div>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest kudos activity</p>
          </div>
        </div>

        <div className="empty-state">
          <div className="empty-icon">◉</div>
          <h2>No activity yet</h2>
          <p>Your received and given kudos will appear here.</p>
        </div>
      </section>
    </div>
  );
}

export default Profile;
