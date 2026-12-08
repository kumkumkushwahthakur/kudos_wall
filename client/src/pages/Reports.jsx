
function Reports() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CAMPUS MODERATION</span>
          <h1>Reports & Flags</h1>
          <p>Review reported kudos and take appropriate action.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Pending Reports</span>
          <h2>—</h2>
        </div>

        <div className="stat-card">
          <span>Reviewed Reports</span>
          <h2>—</h2>
        </div>

        <div className="stat-card">
          <span>Hidden Kudos</span>
          <h2>—</h2>
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Reported Kudos</h2>
          <span>Moderation queue</span>
        </div>

        <div className="empty-state">
          <div className="empty-icon">⚑</div>
          <h3>No reports to review</h3>
          <p>
            Reported kudos will appear here when members flag
            inappropriate content.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Reports;
