import { useEffect, useState } from "react";
import "../css/profile.css";

function KudosWall() {
  const [kudos, setKudos] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("All");
  const [campus, setCampus] = useState("All Campuses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Report states
  const [reportingKudosId, setReportingKudosId] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [reportError, setReportError] = useState("");

  const token = localStorage.getItem("token");

  function getCurrentUserId() {
    try {
      const payload = JSON.parse(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
      );

      return payload.user_id ?? payload.id ?? payload.sub;
    } catch {
      return null;
    }
  }

  const currentUserId = getCurrentUserId();

  function canWithdraw(item) {
    const isMyKudos =
      String(item.giver_id) === String(currentUserId);

    const createdAt = new Date(item.created_at).getTime();
    const now = Date.now();

    const withinTenMinutes =
      now - createdAt <= 10 * 60 * 1000;

    return isMyKudos && withinTenMinutes;
  }

  async function withdrawKudos(kudosId) {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/kudos/${kudosId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to withdraw Kudos.");
      }

      await fetchKudos();
    } catch (err) {
      setError(err.message);
    }
  }

  // Submit Report
  async function submitReport(kudosId) {
    try {
      setReportError("");
      setReportMessage("");

      const reason = reportReason.trim();

      if (!reason) {
        setReportError("Please enter a reason for reporting.");
        return;
      }

      setReportLoading(true);

      const response = await fetch(
        `http://127.0.0.1:8000/api/kudos/${kudosId}/report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reason: reason,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit report.");
      }

      setReportMessage("Report submitted successfully!");
      setReportReason("");
      setReportingKudosId(null);

    } catch (err) {
      setReportError(err.message);
    } finally {
      setReportLoading(false);
    }
  }

  async function fetchKudos() {
    try {
      setError("");

      const params = new URLSearchParams();

      if (campus !== "All Campuses") {
        params.append("campus", campus);
      }

      if (tag !== "All") {
        const selectedTag = availableTags.find(
          item => item.name === tag
        );

        if (selectedTag) {
          params.append("tag_id", selectedTag.id);
        }
      }

      params.append("limit", "100");

      const response = await fetch(
        `http://127.0.0.1:8000/api/kudos/?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load Kudos Wall.");
      }

      const data = await response.json();
      setKudos(data.kudos || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function fetchTags() {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/api/tags/",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setAvailableTags(data);
        }
      } catch (err) {
        console.error("Tags loading failed:", err);
      }
    }

    fetchTags();
  }, [token]);

  useEffect(() => {
    fetchKudos();
  }, [campus, tag, availableTags]);

  useEffect(() => {
    const refresh = () => fetchKudos();

    window.addEventListener("kudos-updated", refresh);

    return () => {
      window.removeEventListener("kudos-updated", refresh);
    };
  }, [campus, tag, availableTags]);

  const filteredKudos = kudos.filter(item => {
    const value = search.trim().toLowerCase();

    if (!value) return true;

    return (
      item.message.toLowerCase().includes(value) ||
      item.giver_name.toLowerCase().includes(value) ||
      item.receiver_name.toLowerCase().includes(value)
    );
  });

  return (
    <div>
      <div className="page-intro">
        <h1>Kudos Wall</h1>
        <p>
          A space to celebrate the amazing people and contributions
          across our community.
        </p>
      </div>

      <div className="wall-toolbar">
        <input
          type="text"
          placeholder="Search kudos or people..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={campus}
          onChange={e => setCampus(e.target.value)}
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

      <div className="filter-row">
        {["All", ...availableTags.map(item => item.name)].map(item => (
          <button
            key={item}
            className={tag === item ? "filter-chip active" : "filter-chip"}
            onClick={() => setTag(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      {reportMessage && (
        <p className="form-success">{reportMessage}</p>
      )}

      {reportError && (
        <p className="form-error">{reportError}</p>
      )}

      <section className="content-card wall-container">
        {loading ? (
          <div className="empty-state">
            <h3>Loading kudos...</h3>
          </div>
        ) : filteredKudos.length > 0 ? (
          <div className="wall-kudos-list">
            {filteredKudos.map(item => (
              <div className="wall-kudos-item" key={item.id}>
                <div className="wall-kudos-avatar">
                  {item.giver_name.charAt(0).toUpperCase()}
                </div>

                <div className="wall-kudos-content">
                  <h3>
                    {item.giver_name}
                    <span> appreciated </span>
                    {item.receiver_name}
                  </h3>

                  <p>{item.message}</p>

                  <div className="wall-kudos-meta">
                    <span>{item.giver_campus}</span>
                    <span>→</span>
                    <span>{item.receiver_campus}</span>
                  </div>

                  <div className="recent-kudos-tags">
                    {item.tags.map(itemTag => (
                      <span key={itemTag.id}>{itemTag.name}</span>
                    ))}
                  </div>

                  <small>
                    {new Date(item.created_at).toLocaleString("en-IN")}
                  </small>

                  <div className="kudos-actions">
                    {canWithdraw(item) && (
                      <button
                        className="withdraw-btn"
                        onClick={() => withdrawKudos(item.id)}
                      >
                        Withdraw
                      </button>
                    )}

                    <button
                      className="report-btn"
                      onClick={() => {
                        setReportingKudosId(
                          reportingKudosId === item.id ? null : item.id
                        );
                        setReportReason("");
                        setReportError("");
                        setReportMessage("");
                      }}
                    >
                      Report
                    </button>
                  </div>

                  {reportingKudosId === item.id && (
                    <div className="report-form">
                      <h4>Report this Kudos</h4>

                      <textarea
                        placeholder="Enter the reason for reporting..."
                        value={reportReason}
                        maxLength={500}
                        onChange={e => setReportReason(e.target.value)}
                      />

                      <div>
                        <button
                          className="report-submit-btn"
                          onClick={() => submitReport(item.id)}
                          disabled={reportLoading}
                        >
                          {reportLoading ? "Submitting..." : "Submit Report"}
                        </button>

                        <button
                          className="report-cancel-btn"
                          onClick={() => {
                            setReportingKudosId(null);
                            setReportReason("");
                            setReportError("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">♡</div>
            <h2>No kudos found</h2>
            <p>
              Try another search or filter, or be the first to appreciate
              someone!
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default KudosWall;