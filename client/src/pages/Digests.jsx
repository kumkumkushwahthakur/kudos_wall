
import { useEffect, useRef, useState } from "react";
import "./digests.css";

const API_URL = "https://kudos-wall.onrender.com/api";

function getRole() {
  const token = localStorage.getItem("token");

  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role || null;
  } catch {
    return null;
  }
}

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  };
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function WinnerList({ items, type }) {
  if (!items || items.length === 0) {
    return (
      <div className="digest-winner-empty">
        No winners available for this period.
      </div>
    );
  }

  return (
    <div className="digest-winner-list">
      {items.map((item, index) => (
        <div
          className="digest-winner-row"
          key={item.user_id || item.campus || index}
        >
          <div className={`digest-winner-medal medal-${index + 1}`}>
            {index + 1}
          </div>

          <div className="digest-winner-details">
            <strong>{type === "campus" ? item.campus : item.name}</strong>
            <span>
              {type === "campus"
                ? "Campus"
                : item.campus || "Campus unavailable"}
            </span>
          </div>

          <div className="digest-winner-count">
            <strong>{item.count}</strong>
            <span>Kudos</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function DigestWinners({ digest, isOrgAdmin }) {
  const [activeTab, setActiveTab] = useState(
    isOrgAdmin ? "campus" : "students"
  );

  return (
    <div className="digest-winners-section">
      <div className="digest-winners-heading">
        <div>
          <span className="digests-section-eyebrow">
            {digest.period_type?.toUpperCase() || "WEEKLY"} RECOGNITION
          </span>
          <h4>Celebrate the Winners</h4>
          <p>Top performers based on kudos received during this period.</p>
        </div>
      </div>

      {isOrgAdmin && (
        <div className="digest-winner-tabs">
          <button
            className={activeTab === "campus" ? "active" : ""}
            onClick={() => setActiveTab("campus")}
          >
            Campus Winners
          </button>

          <button
            className={activeTab === "students" ? "active" : ""}
            onClick={() => setActiveTab("students")}
          >
            Student Winners
          </button>
        </div>
      )}

      {activeTab === "campus" && isOrgAdmin ? (
        <WinnerList items={digest.campus_winners} type="campus" />
      ) : (
        <WinnerList items={digest.top_receivers} type="student" />
      )}

      <div className="digest-tag-of-week">
        <span>✦ Popular Tag</span>
        <strong>{digest.tag_of_week || "No popular tag"}</strong>
      </div>
    </div>
  );
}

function Digests() {
  const role = getRole();
  const isOrgAdmin = role === "org_admin";

  const [digests, setDigests] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState("");
  const [periodType, setPeriodType] = useState("weekly");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const messageTimer = useRef(null);

  function showMessage(type, message) {
    setError("");
    setSuccess("");

    if (messageTimer.current) {
      clearTimeout(messageTimer.current);
    }

    if (type === "success") {
      setSuccess(message);
    } else {
      setError(message);
    }

    messageTimer.current = setTimeout(() => {
      setSuccess("");
      setError("");
    }, 4000);
  }

  useEffect(() => {
    fetchDigests();
    fetchCampuses();

    return () => {
      if (messageTimer.current) {
        clearTimeout(messageTimer.current);
      }
    };
  }, []);

  async function fetchDigests() {
    try {
      const response = await fetch(`${API_URL}/digests/`, {
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to load digest history.");
      }

      setDigests(result);
    } catch (err) {
      showMessage("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCampuses() {
    if (!isOrgAdmin) return;

    try {
      const response = await fetch(`${API_URL}/campuses/`, {
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to load campuses.");
      }

      setCampuses(result);
    } catch (err) {
      showMessage("error", err.message);
    }
  }

  async function handleGenerateDigest() {
    if (periodType === "custom") {
      if (!customStartDate || !customEndDate) {
        showMessage("error", "Please select both start date and end date.");
        return;
      }

      if (customEndDate < customStartDate) {
        showMessage("error", "End date cannot be before start date.");
        return;
      }
    }

    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      const params = new URLSearchParams();

      params.set("period_type", periodType);

      if (periodType === "custom") {
        params.set("start_date", customStartDate);
        params.set("end_date", customEndDate);
      }

      if (isOrgAdmin && selectedCampus) {
        params.set("campus", selectedCampus);
      }

      const url = `${API_URL}/digests/generate?${params.toString()}`;

      const response = await fetch(url, {
        method: "POST",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to generate digest.");
      }

      await fetchDigests();

      showMessage(
        result.action === "already_up_to_date" ? "success" : "success",
        result.message || "Digest generated successfully."
      );
    } catch (err) {
      showMessage("error", err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeleteDigest() {
    if (!confirmDelete) return;

    const digestId = confirmDelete.id;

    try {
      setDeletingId(digestId);
      setMenuId(null);

      const response = await fetch(`${API_URL}/digests/${digestId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to delete digest.");
      }

      setDigests((previous) =>
        previous.filter((item) => item.id !== digestId)
      );

      setConfirmDelete(null);
      showMessage("success", result.message || "Digest deleted successfully.");
    } catch (err) {
      showMessage("error", err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const totalKudos = digests.reduce(
    (total, item) => total + Number(item.total_kudos || 0),
    0
  );

  const latestDigest = digests[0];

  const totalParticipants = latestDigest
    ? Number(latestDigest.participating_members || 0)
    : 0;

  return (
    <div className="digests-page">
      <section className="digests-hero">
        <div className="digests-hero-content">
          <span className="digests-hero-eyebrow">
            ORGANIZATION INSIGHTS
          </span>

          <h1>Appreciation Digests</h1>

          <p>
            Celebrate achievements, recognize contributions and
            explore appreciation trends across your organization.
          </p>

          <div className="digests-hero-note">
            ✦ Every appreciation deserves to be celebrated.
          </div>
        </div>

        <div className="digests-hero-illustration">
          <div className="digests-hero-circle">
            <div className="digests-hero-icon">▤</div>
            <span>★</span>
          </div>
        </div>
      </section>

      <section className="digests-stats-grid">
        <div className="digests-stat-card">
          <div className="digests-stat-icon purple">▤</div>
          <div>
            <span>Total Digests</span>
            <h2>{digests.length}</h2>
            <p>Generated summaries</p>
          </div>
          <strong>01</strong>
        </div>

        <div className="digests-stat-card">
          <div className="digests-stat-icon blue">♡</div>
          <div>
            <span>Total Kudos</span>
            <h2>{totalKudos}</h2>
            <p>Across saved digests</p>
          </div>
          <strong>02</strong>
        </div>

        <div className="digests-stat-card">
          <div className="digests-stat-icon orange">♛</div>
          <div>
            <span>Participating Members</span>
            <h2>{totalParticipants}</h2>
            <p>Latest digest</p>
          </div>
          <strong>03</strong>
        </div>
      </section>

      <div className="digests-content-grid">
        <section className="digests-history-card">
          <div className="digests-section-top">
            <div>
              <span className="digests-section-eyebrow">
                APPRECIATION REPORTS
              </span>
              <h2>Digest History</h2>
              <p>View and manage previously generated reports.</p>
            </div>

            <button
              className="generate-digest-btn"
              onClick={handleGenerateDigest}
              disabled={generating || loading}
            >
              {generating ? "Generating..." : "+ Generate Digest"}
            </button>
          </div>

          <div className="digest-campus-selector">
            <label htmlFor="digest-period">Select duration</label>

            <select
              id="digest-period"
              value={periodType}
              onChange={(event) => setPeriodType(event.target.value)}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom Date Range</option>
            </select>

            {periodType === "custom" && (
              <>
                <label htmlFor="digest-start-date">From</label>
                <input
                  id="digest-start-date"
                  type="date"
                  value={customStartDate}
                  onChange={(event) => setCustomStartDate(event.target.value)}
                  style={{
                    padding: "10px 13px",
                    border: "1px solid #e8e2f1",
                    borderRadius: "8px",
                    color: "#403752",
                    fontFamily: "inherit",
                    fontSize: "12px",
                    background: "white",
                  }}
                />

                <label htmlFor="digest-end-date">To</label>
                <input
                  id="digest-end-date"
                  type="date"
                  min={customStartDate || undefined}
                  value={customEndDate}
                  onChange={(event) => setCustomEndDate(event.target.value)}
                  style={{
                    padding: "10px 13px",
                    border: "1px solid #e8e2f1",
                    borderRadius: "8px",
                    color: "#403752",
                    fontFamily: "inherit",
                    fontSize: "12px",
                    background: "white",
                  }}
                />
              </>
            )}
          </div>

          {isOrgAdmin && (
            <div className="digest-campus-selector">
              <label htmlFor="digest-campus">Generate digest for</label>
              <select
                id="digest-campus"
                value={selectedCampus}
                onChange={(event) => setSelectedCampus(event.target.value)}
              >
                <option value="">Entire Organization</option>
                {campuses.map((campus) => (
                  <option key={campus.id} value={campus.name}>
                    {campus.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {success && (
            <div className="digest-alert success">{success}</div>
          )}

          {error && (
            <div className="digest-alert error">{error}</div>
          )}

          {loading ? (
            <div className="digests-empty-state">
              <p>Loading digest history...</p>
            </div>
          ) : digests.length === 0 ? (
            <div className="digests-empty-state">
              <div className="digests-empty-icon">▤</div>
              <h3>No digests generated yet</h3>
              <p>
                Generate your first appreciation report to see
                campus and student winners here.
              </p>
            </div>
          ) : (
            <div className="digest-history-list">
              {digests.map((digest) => (
                <article className="digest-history-item" key={digest.id}>
                  <div className="digest-history-heading">
                    <div>
                      <span className="digests-section-eyebrow">
                        {(digest.period_type || "weekly").toUpperCase()} SUMMARY
                      </span>
                      <h3>{digest.period_label || digest.week}</h3>
                      <p>
                        {digest.campus || "Entire Organization"} · Generated{" "}
                        {formatDate(digest.generated_at)}
                      </p>
                    </div>

                    <div className="digest-menu-wrapper">
                      <button
                        className="digest-menu-button"
                        onClick={() =>
                          setMenuId(menuId === digest.id ? null : digest.id)
                        }
                        aria-label="Digest options"
                      >
                        ⋮
                      </button>

                      {menuId === digest.id && (
                        <div className="digest-menu">
                          <button
                            onClick={() => {
                              setConfirmDelete(digest);
                              setMenuId(null);
                            }}
                          >
                            <span>⌫</span> Delete Digest
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="digest-summary-stats">
                    <div>
                      <span>Total Kudos</span>
                      <strong>{digest.total_kudos}</strong>
                    </div>

                    <div>
                      <span>Distinct Givers</span>
                      <strong>{digest.distinct_givers}</strong>
                    </div>

                    <div>
                      <span>Participants</span>
                      <strong>{digest.participating_members}</strong>
                    </div>
                  </div>

                  <DigestWinners
                    digest={digest}
                    isOrgAdmin={isOrgAdmin}
                  />
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="digests-info-card">
          <span className="digests-section-eyebrow">
            DIGEST HIGHLIGHTS
          </span>

          <h2>Celebrate Your People</h2>

          <p>
            Digests capture appreciation for a selected period and
            recognize the people and campuses making a difference.
          </p>

          <div className="digests-info-item">
            <span className="digests-info-check">✓</span>
            <div>
              <strong>Campus Winners</strong>
              <p>Recognize campuses receiving the most student kudos.</p>
            </div>
          </div>

          <div className="digests-info-item">
            <span className="digests-info-check">✓</span>
            <div>
              <strong>Student Winners</strong>
              <p>Celebrate students receiving the most appreciation.</p>
            </div>
          </div>

          <div className="digests-info-item">
            <span className="digests-info-check">✓</span>
            <div>
              <strong>Popular Tag</strong>
              <p>Discover the most appreciated quality during the period.</p>
            </div>
          </div>
        </aside>
      </div>

      {confirmDelete && (
        <div className="digest-modal-overlay">
          <div className="digest-delete-modal">
            <div className="digest-delete-icon">!</div>
            <h3>Delete Digest?</h3>
            <p>
              Are you sure you want to delete the digest for{" "}
              <strong>
                {confirmDelete.period_label || confirmDelete.week}
              </strong>
              ? This action cannot be undone.
            </p>

            <div className="digest-modal-actions">
              <button
                className="digest-cancel-btn"
                onClick={() => setConfirmDelete(null)}
                disabled={deletingId !== null}
              >
                Cancel
              </button>

              <button
                className="digest-confirm-delete-btn"
                onClick={handleDeleteDigest}
                disabled={deletingId !== null}
              >
                {deletingId ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Digests;
