import { useEffect, useState } from "react";
import "./kudosWall.css";

const API_URL = "https://kudos-wall.onrender.com/api";

function KudosWall() {
  const [kudos, setKudos] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [reportedKudosIds, setReportedKudosIds] = useState([]);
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
      if (!token) return null;

      const payload = JSON.parse(
        atob(
          token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/")
        )
      );

      return payload.user_id ?? payload.id ?? payload.sub;
    } catch {
      return null;
    }
  }

  const currentUserId = getCurrentUserId();

  function getInitial(name) {
    return name?.charAt(0)?.toUpperCase() || "?";
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function canWithdraw(item) {
    const isMyKudos =
      String(item.giver_id) === String(currentUserId);

    const createdAt = new Date(item.created_at).getTime();

    const withinTenMinutes =
      Date.now() - createdAt <= 10 * 60 * 1000;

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
          (item) => item.name === tag
        );

        if (selectedTag) {
          params.append("tag_id", selectedTag.id);
        }
      }

      params.append("limit", "100");

      const response = await fetch(
        `${API_URL}/kudos/?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load Kudos Wall."
        );
      }

      setKudos(data.kudos || []);

    } catch (err) {
      console.error("Kudos loading error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchMyReports() {
    try {
      if (!token) return;

      const response = await fetch(
        `${API_URL}/reports/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load your reports."
        );
      }

      const activeReportIds = (data.kudos_ids || []).map(Number);

      setReportedKudosIds(activeReportIds);

      setReportingKudosId((previous) => {
        if (
          previous !== null &&
          activeReportIds.includes(Number(previous))
        ) {
          return null;
        }

        return previous;
      });
    } catch (err) {
      console.error("My reports loading error:", err);
    }
  }

  async function withdrawKudos(kudosId) {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/kudos/${kudosId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to withdraw Kudos."
        );
      }

      await fetchKudos();

      window.dispatchEvent(new Event("kudos-updated"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitReport(kudosId) {
    try {
      setReportError("");
      setReportMessage("");

      const reason = reportReason.trim();

      if (reason.length < 5) {
        setReportError(
          "Please enter a reason with at least 5 characters."
        );
        return;
      }

      if (reason.length > 500) {
        setReportError(
          "Report reason cannot exceed 500 characters."
        );
        return;
      }

      setReportLoading(true);
      setReportActionKudosId(kudosId);

      const response = await fetch(
        `${API_URL}/reports/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kudos_id: kudosId,
            reason,
          }),
        }
      );

      const responseText = await response.text();

      let data = {};

      try {
        data = JSON.parse(responseText);
      } catch {
        data = {
          detail: responseText || "Unknown server response",
        };
      }

      if (!response.ok) {
        const errorMessage =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || data);

        throw new Error(
          errorMessage || "Unable to submit report."
        );
      }

      // Immediately update the UI after successful submission.
      setReportedKudosIds((previous) => {
        if (previous.includes(Number(kudosId))) {
          return previous;
        }

        return [...previous, Number(kudosId)];
      });

      setReportMessage(
        data.message || "Report submitted successfully!"
      );

      setReportReason("");
      setReportingKudosId(null);

      await fetchMyReports();
    } catch (err) {
      console.error("Report submission failed:", err);
      setReportError(err.message);
    } finally {
      setReportLoading(false);
      setReportActionKudosId(null);
    }
  }

  async function withdrawReport(kudosId) {
    try {
      setReportError("");
      setReportMessage("");
      setReportLoading(true);
      setReportActionKudosId(kudosId);

      const response = await fetch(
        `${API_URL}/reports/my/${kudosId}/withdraw`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to revert report."
        );
      }

      setReportedKudosIds((previous) =>
        previous.filter(
          (id) => Number(id) !== Number(kudosId)
        )
      );

      setReportMessage("Report reverted successfully!");

      await fetchMyReports();
    } catch (err) {
      setReportError(err.message);
    } finally {
      setReportLoading(false);
      setReportActionKudosId(null);
    }
  }

  useEffect(() => {
    async function fetchTags() {
      try {
        const response = await fetch(
          `${API_URL}/tags/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load tags.");
        }

        const data = await response.json();
        setAvailableTags(data);
      } catch (err) {
        console.error("Tags loading failed:", err);
      }
    }

    if (token) {
      fetchTags();
      fetchMyReports();
    }
  }, [token]);

  useEffect(() => {
    fetchKudos();
  }, [campus, tag, availableTags]);

  // Refresh reports periodically so admin actions are reflected.
  useEffect(() => {
    if (!token) return;

    const refreshReports = () => {
      fetchMyReports();
    };

    const intervalId = setInterval(
      refreshReports,
      5000
    );

    window.addEventListener("focus", refreshReports);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", refreshReports);
    };
  }, [token]);

  useEffect(() => {
    const refresh = () => {
      fetchKudos();
      fetchMyReports();
    };

    window.addEventListener("kudos-updated", refresh);

    return () => {
      window.removeEventListener("kudos-updated", refresh);
    };
  }, [campus, tag, availableTags]);

  const filteredKudos = kudos.filter((item) => {
    const value = search.trim().toLowerCase();

    if (!value) return true;

    return (
      (item.message || "").toLowerCase().includes(value) ||
      (item.giver_name || "").toLowerCase().includes(value) ||
      (item.receiver_name || "").toLowerCase().includes(value)
    );
  });

  return (
    <div className="kudos-page">

      <div className="kudos-page-header">
      </div>

      <section className="kudos-hero">
        <div className="kudos-hero-content">
          <div className="kudos-hero-label">
            <span>✦</span>
            COMMUNITY APPRECIATION
          </div>

          <h2>
            Celebrate the people
            <br />
            who make a difference.
          </h2>

          <p>
            Explore appreciation shared across the community.
            Search, filter and discover the moments that matter.
          </p>
        </div>

        <div className="kudos-hero-decoration">
          <div className="kudos-circle-one"></div>
          <div className="kudos-circle-two"></div>
          <div className="kudos-star">✦</div>
          <div className="kudos-heart">♡</div>
        </div>
      </section>

      {error && (
        <div className="kudos-error">
          <span>!</span>
          {error}
        </div>
      )}

      {reportMessage && (
        <div className="kudos-success">
          <span>✓</span>
          {reportMessage}
        </div>
      )}

      {reportError && (
        <div className="kudos-error">
          <span>!</span>
          {reportError}
        </div>
      )}

      <section className="kudos-filter-card">
        <div className="kudos-filter-header">
          <div>
            <span className="kudos-section-label">EXPLORE</span>
            <h2>Find Appreciation</h2>
            <p>Search and filter kudos from your community.</p>
          </div>
        </div>

        <div className="kudos-filter-body">
          <div className="kudos-search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search kudos or people..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="kudos-select-box">
            <select
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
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
        </div>

        <div className="kudos-tags-section">
          <span className="kudos-filter-label">FILTER BY TAG</span>

          <div className="kudos-tag-list">
            {[
              "All",
              ...availableTags.map((item) => item.name),
            ].map((item) => (
              <button
                type="button"
                key={item}
                className={
                  tag === item ? "kudos-tag active" : "kudos-tag"
                }
                onClick={() => setTag(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="kudos-wall-card"/>
        <div className="kudos-card-header">
          <div>
            <span className="kudos-section-label">COMMUNITY</span>
            <h2>Recent Appreciation</h2>
            <p>The latest kudos shared by community members.</p>
          </div>

          <div className="kudos-count">
            {filteredKudos.length} kudos
          </div>
        </div>

      {reportMessage && (
        <p className="form-success">{reportMessage}</p>
      )}

      {reportError && (
        <p className="form-error">{reportError}</p>
      )}

      <section className="content-card wall-container">
        {loading ? (
          <div className="kudos-loading">
            <div className="kudos-loader"></div>
            <p>Loading kudos...</p>
          </div>
        ) : filteredKudos.length > 0 ? (
          <div className="kudos-list">
            {filteredKudos.map((item) => (
              <div className="kudos-item" key={item.id}>

                <div className="kudos-item-top">
                  <span className="kudos-item-label">
                    APPRECIATION
                  </span>
                  <span className="kudos-heart">♡</span>
                </div>

                <div className="kudos-people-row">

                  <div className="kudos-person">
                    <div className="kudos-avatar">
                      {getInitial(item.giver_name)}
                    </div>

                    <div className="kudos-person-details">
                      <span className="kudos-person-role">FROM</span>
                      <strong>{item.giver_name}</strong>
                      <small>
                        {item.giver_campus || "Campus not available"}
                      </small>
                    </div>
                  </div>

                  <div className="kudos-people-arrow">→</div>

                  <div className="kudos-person">
                    <div className="kudos-avatar receiver-avatar">
                      {getInitial(item.receiver_name)}
                    </div>

                    <div className="kudos-person-details">
                      <span className="kudos-person-role">TO</span>
                      <strong>{item.receiver_name}</strong>
                      <small>
                        {item.receiver_campus || "Campus not available"}
                      </small>
                    </div>
                  </div>

                </div>

                <div className="kudos-message-box">
                  <span className="kudos-message-label">
                    MESSAGE
                  </span>
                  <p className="kudos-message">
                    “{item.message}”
                  </p>
                </div>

                <div className="kudos-item-tags">
                  {item.tags?.map((itemTag) => (
                    <span key={itemTag.id}>
                      {itemTag.name}
                    </span>
                  ))}
                </div>

                <div className="kudos-footer">
                  <small>{formatDate(item.created_at)}</small>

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

                {String(item.giver_id) !== String(currentUserId) && (
                  <>
                    <div className="kudos-actions">
                      {reportedKudosIds.includes(Number(item.id)) ? (
                        <div className="report-action-group">
                          <button
                            type="button"
                            className="report-btn reported-btn"
                            disabled
                            title="You have already reported this Kudos"
                          >
                            Reported
                          </button>

                          <button
                            type="button"
                            className="report-cancel-btn"
                            disabled={
                              reportLoading &&
                              Number(reportActionKudosId) === Number(item.id)
                            }
                            onClick={() => withdrawReport(item.id)}
                          >
                            {reportLoading &&
                            Number(reportActionKudosId) === Number(item.id)
                              ? "Reverting..."
                              : "Revert Report"}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="report-btn"
                          disabled={reportLoading}
                          onClick={() => {
                            if (reportingKudosId === item.id) {
                              setReportingKudosId(null);
                              setReportReason("");
                              setReportError("");
                              return;
                            }

                            setReportingKudosId(item.id);
                            setReportReason("");
                            setReportError("");
                            setReportMessage("");
                          }}
                        >
                          Report
                        </button>
                      )}
                    </div>

                    {reportingKudosId === item.id && (
                      <div className="report-form">
                        <h4>Report this Kudos</h4>

                        <textarea
                          placeholder="Enter the reason for reporting..."
                          value={reportReason}
                          maxLength={500}
                          onChange={(e) => setReportReason(e.target.value)}
                        />

                        <div className="report-form-actions">
                          <button
                            type="button"
                            className="report-submit-btn"
                            onClick={() => submitReport(item.id)}
                            disabled={reportLoading}
                          >
                            {reportLoading ? "Submitting..." : "Submit Report"}
                          </button>

                          <button
                            type="button"
                            className="report-cancel-btn"
                            disabled={reportLoading}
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
                  </>
                )}

              </div>
            ))}
          </div>
        ) : (
          <div className="kudos-empty">
            <div className="kudos-empty-icon">♡</div>
            <h3>No kudos found</h3>
            <p>
              Try another search or filter, or be the first to
              appreciate someone!
            </p>
          </div>
        )}
      </section>

      <section className="kudos-cta">
        <div className="kudos-cta-icon">✦</div>

        <div className="kudos-cta-content">
          <h2>
            Appreciation makes a community stronger.
          </h2>
          <p>
            Take a moment to recognize someone's contribution.
          </p>
        </div>

        <a href="/kudos">
          Give Kudos <span>→</span>
        </a>
      </section>

    </div>
  );
}


export default KudosWall;