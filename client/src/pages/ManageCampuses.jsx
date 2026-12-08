
function ManageCampuses() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ORGANISATION</span>
          <h1>Manage Campuses</h1>
          <p>Create and manage campuses across the organisation.</p>
        </div>

        <button className="primary-btn" disabled>
          + Add Campus
        </button>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>All Campuses</h2>
          <span>Campus directory</span>
        </div>

        <div className="empty-state">
          <div className="empty-icon">⌂</div>
          <h3>No campus data available</h3>
          <p>
            Campus information will appear here after backend
            integration.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ManageCampuses;
