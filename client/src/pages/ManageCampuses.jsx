
import { useEffect, useState } from "react";
import "./manageCampuses.css";

const API_BASE = "https://kudos-wall.onrender.com/api/campuses";

function ManageCampuses() {
  const [campuses, setCampuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [campusName, setCampusName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("token");

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || data.message || "Something went wrong");
    }

    return data;
  }

  async function fetchCampuses() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(`${API_BASE}/all`);
      setCampuses(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCampuses();
  }, []);

  const totalCampuses = campuses.length;
  const activeCampuses = campuses.filter(
    (campus) => campus.is_active
  ).length;
  const inactiveCampuses = totalCampuses - activeCampuses;

  async function handleAddCampus(e) {
    e.preventDefault();

    const name = campusName.trim();

    if (!name) {
      setError("Please enter a campus name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`${API_BASE}/`, {
        method: "POST",
        body: JSON.stringify({ name }),
      });

      setCampusName("");
      setShowModal(false);
      setSuccess("Campus created successfully.");
      await fetchCampuses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCampusStatus(campus) {
    const action = campus.is_active ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${campus.name}?`
    );

    if (!confirmed) return;

    setUpdatingId(campus.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`${API_BASE}/${campus.id}/${action}`, {
        method: "PATCH",
      });

      setSuccess(
        `Campus ${action === "activate" ? "activated" : "deactivated"} successfully.`
      );

      await fetchCampuses();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="manage-campuses-page">
      <section className="campuses-hero">
        <div className="campuses-hero-content">
          <span className="campuses-hero-eyebrow">
            ORGANIZATION CONTROL CENTER
          </span>

          <h1>Manage Campuses</h1>

          <p>
            Create, organize and manage all campuses across your
            organization from one place.
          </p>

          <div className="campuses-hero-note">
            ✦ Keep your campus network organized and connected.
          </div>
        </div>

        <div className="campuses-hero-illustration">
          <div className="campuses-hero-circle">
            <div className="campuses-hero-icon">⌂</div>
            <span>✓</span>
          </div>
        </div>
      </section>

      <section className="campuses-stats-grid">
        <div className="campuses-stat-card">
          <div className="campuses-stat-icon purple">⌂</div>
          <div>
            <span>Total Campuses</span>
            <h2>{loading ? "..." : totalCampuses}</h2>
            <p>Across the organization</p>
          </div>
          <strong>01</strong>
        </div>

        <div className="campuses-stat-card">
          <div className="campuses-stat-icon blue">✓</div>
          <div>
            <span>Active Campuses</span>
            <h2>{loading ? "..." : activeCampuses}</h2>
            <p>Currently operational</p>
          </div>
          <strong>02</strong>
        </div>

        <div className="campuses-stat-card">
          <div className="campuses-stat-icon orange">⌖</div>
          <div>
            <span>Inactive Campuses</span>
            <h2>{loading ? "..." : inactiveCampuses}</h2>
            <p>Currently deactivated</p>
          </div>
          <strong>03</strong>
        </div>
      </section>

      {error && (
        <div className="campuses-alert error">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {success && (
        <div className="campuses-alert success">
          {success}
          <button onClick={() => setSuccess("")}>×</button>
        </div>
      )}

      <div className="campuses-content-grid">
        <section className="campuses-directory-card">
          <div className="campuses-section-top">
            <div>
              <span className="campuses-section-eyebrow">
                CAMPUS MANAGEMENT
              </span>
              <h2>All Campuses</h2>
              <p>View and manage your organization's campuses.</p>
            </div>

            <button
              className="add-campus-btn"
              onClick={() => {
                setCampusName("");
                setError("");
                setShowModal(true);
              }}
            >
              + Add Campus
            </button>
          </div>

          {loading ? (
            <div className="campuses-empty-state">
              <p>Loading campuses...</p>
            </div>
          ) : campuses.length === 0 ? (
            <div className="campuses-empty-state">
              <div className="campuses-empty-icon">⌂</div>
              <h3>No campus data available</h3>
              <p>
                Add your first campus to start managing your organization.
              </p>
            </div>
          ) : (
            <div className="campuses-list">
              {campuses.map((campus) => (
                <div className="campus-list-item" key={campus.id}>
                  <div className="campus-list-icon">⌂</div>

                  <div className="campus-list-details">
                    <h3>{campus.name}</h3>
                    <span>Campus ID: {campus.id}</span>
                  </div>

                  <span
                    className={`campus-status ${
                      campus.is_active ? "active" : "inactive"
                    }`}
                  >
                    {campus.is_active ? "Active" : "Inactive"}
                  </span>

                  <button
                    className={`campus-status-btn ${
                      campus.is_active ? "deactivate" : "activate"
                    }`}
                    onClick={() => handleCampusStatus(campus)}
                    disabled={updatingId === campus.id}
                  >
                    {updatingId === campus.id
                      ? "Updating..."
                      : campus.is_active
                        ? "Deactivate"
                        : "Activate"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="campuses-info-card">
          <span className="campuses-section-eyebrow">
            CAMPUS OVERVIEW
          </span>

          <h2>Campus Administration</h2>

          <p>
            Manage your organization's campus network from a single
            place.
          </p>

          <div className="campuses-info-item">
            <span className="campuses-info-check">✓</span>
            <div>
              <strong>Campus Directory</strong>
              <p>View all registered campuses.</p>
            </div>
          </div>

          <div className="campuses-info-item">
            <span className="campuses-info-check">✓</span>
            <div>
              <strong>Campus Details</strong>
              <p>Manage campus information.</p>
            </div>
          </div>

          <div className="campuses-info-item">
            <span className="campuses-info-check">✓</span>
            <div>
              <strong>Campus Status</strong>
              <p>Activate or deactivate campuses.</p>
            </div>
          </div>
        </aside>
      </div>

      {showModal && (
        <div
          className="campus-modal-overlay"
          onClick={() => !saving && setShowModal(false)}
        >
          <div
            className="campus-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="campus-modal-heading">
              <div>
                <span className="campuses-section-eyebrow">
                  CAMPUS MANAGEMENT
                </span>
                <h2>Add New Campus</h2>
                <p>Enter the name of the campus you want to create.</p>
              </div>

              <button
                className="campus-modal-close"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddCampus}>
              <label htmlFor="campusName">Campus Name</label>

              <input
                id="campusName"
                type="text"
                placeholder="Enter campus name"
                value={campusName}
                onChange={(e) => setCampusName(e.target.value)}
                maxLength={100}
                required
              />

              {error && (
                <p className="campus-modal-error">{error}</p>
              )}

              <div className="campus-modal-actions">
                <button
                  type="button"
                  className="campus-cancel-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="campus-save-btn"
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create Campus"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageCampuses;
