
function Digests() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">WEEKLY INSIGHTS</span>
          <h1>Weekly Digests</h1>
          <p>Generate and review organisation appreciation summaries.</p>
        </div>

        <button className="primary-btn" disabled>
          Generate Digest
        </button>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Digest History</h2>
          <span>Weekly summaries</span>
        </div>

        <div className="empty-state">
          <div className="empty-icon">▤</div>
          <h3>No digests generated yet</h3>
          <p>
            Weekly appreciation summaries will appear here
            after backend integration.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Digests;
