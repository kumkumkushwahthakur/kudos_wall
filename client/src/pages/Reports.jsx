
import { useEffect, useState } from "react";
import "./reports.css";

const API_URL = "https://kudos-wall.onrender.com/api";

function Reports() {
  const [reports, setReports] = useState([]);
  const [pendingReview, setPendingReview] = useState([]);

  const [stats, setStats] = useState({
    pending: 0,
    reviewed: 0,
    hidden: 0,
  });

  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedAction, setSelectedAction] = useState("");
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState(null);

  const token = localStorage.getItem("token");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [reportsResponse, pendingResponse] = await Promise.all([
        fetch(
          `${API_URL}/admin/reports?report_status=${filter}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        ),
        fetch(`${API_URL}/admin/pending-review`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const reportsData = await reportsResponse.json();
      const pendingData = await pendingResponse.json();

      if (!reportsResponse.ok) {
        throw new Error(
          reportsData.detail || "Unable to load reports"
        );
      }

      if (!pendingResponse.ok) {
        throw new Error(
          pendingData.detail || "Unable to load pending reviews"
        );
      }

      const reportList = Array.isArray(reportsData)
        ? reportsData
        : reportsData.reports || [];

      const sortedReports = [...reportList].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      const pendingList = Array.isArray(pendingData)
        ? pendingData
        : [];

      setReports(sortedReports);
      setPendingReview(pendingList);

      setStats({
        pending: reportList.filter(
          (report) => report.status === "open"
        ).length,
        reviewed: reportList.filter(
          (report) =>
            report.status === "resolved" ||
            report.status === "dismissed"
        ).length,
        hidden: pendingList.length,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filter]);

  const openActionModal = (report, action) => {
    setSelectedReport(report);
    setSelectedAction(action);
    setRemark("");
    setError("");
  };

  const closeModal = () => {
    if (submitting) return;

    setSelectedReport(null);
    setSelectedAction("");
    setRemark("");
  };

  const submitAction = async () => {
    if (!selectedReport || !selectedAction) return;

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(
        `${API_URL}/admin/reports/${selectedReport.report_id}/resolve`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: selectedAction,
            resolution: remark.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Action could not be completed"
        );
      }

      setSelectedReport(null);
      setSelectedAction("");
      setRemark("");

      await fetchReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const approveKudos = async (kudosId) => {
    try {
      setApprovingId(kudosId);
      setError("");

      const response = await fetch(
        `${API_URL}/admin/kudos/${kudosId}/approve`,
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
          data.detail || "Unable to approve Kudos"
        );
      }

      await fetchReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setApprovingId(null);
    }
  };

  const getActionTitle = () => {
    const titles = {
      hide: "Hide Kudos",
      dismiss: "Dismiss Report",
      restore: "Restore Kudos",
      delete: "Delete Kudos",
    };

    return titles[selectedAction] || "Confirm Action";
  };

  const getActionDescription = () => {
    const descriptions = {
      hide: "This Kudos will be hidden. The giver will get 24 hours to edit it. After editing, it will wait for admin approval.",
      dismiss:
        "This report will be dismissed. The Kudos will remain unchanged.",
      restore: "This Kudos will become visible again.",
      delete: "This Kudos will be permanently deleted.",
    };

    return descriptions[selectedAction] || "";
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <span className="reports-eyebrow">MODERATION</span>
          <h1>Manage Reports</h1>
          <p>Review reported Kudos and take appropriate action.</p>
        </div>
      </div>

      <div className="reports-stats">
        <div className="report-stat-card">
          <span>Pending Reports</span>
          <h2>{stats.pending}</h2>
        </div>

        <div className="report-stat-card">
          <span>Reviewed Reports</span>
          <h2>{stats.reviewed}</h2>
        </div>

        <div className="report-stat-card">
          <span>Pending Reviews</span>
          <h2>{stats.hidden}</h2>
        </div>
      </div>

      {error && !selectedReport && (
        <div className="reports-error">{error}</div>
      )}

      <div className="reports-content">
        <div className="reports-list-heading">
          <div>
            <h2>Pending Review</h2>
            <p>
              Edited Kudos waiting for your approval. They remain hidden
              until approved.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="reports-empty">
            Loading pending reviews...
          </div>
        ) : pendingReview.length === 0 ? (
          <div className="reports-empty">
            <h3>No Kudos waiting for review</h3>
            <p>Edited Kudos submitted by members will appear here.</p>
          </div>
        ) : (
          <div className="reports-cards">
            {pendingReview.map((item) => (
              <div className="report-card" key={item.kudos_id}>
                <div className="report-card-top">
                  <div>
                    <span className="report-id">
                      KUDOS #{item.kudos_id}
                    </span>

                    <span className="report-status pending">
                      Pending Review
                    </span>
                  </div>

                  <span className="report-date">
                    {formatDate(item.edited_at)}
                  </span>
                </div>

                <div className="report-details">
                  <div>
                    <span>Kudos giver</span>
                    <strong>{item.giver || "N/A"}</strong>
                  </div>

                  <div>
                    <span>Kudos receiver</span>
                    <strong>{item.receiver || "N/A"}</strong>
                  </div>
                </div>

                <div className="reported-message">
                  <span>Updated Kudos Message</span>
                  <p>{item.message || "No message available"}</p>
                </div>

                <div className="reported-reason">
                  <span>Updated Tags</span>
                  <p>
                    {item.tags?.length
                      ? item.tags.map((tag) => tag.name).join(", ")
                      : "No tags"}
                  </p>
                </div>

                <div className="report-actions">
                  <button
                    className="action-restore"
                    onClick={() => approveKudos(item.kudos_id)}
                    disabled={approvingId === item.kudos_id}
                  >
                    {approvingId === item.kudos_id
                      ? "Approving..."
                      : "Approve & Publish"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="reports-content">
        <div className="reports-list-heading">
          <div>
            <h2>Reported Kudos</h2>
            <p>Check the details and decide what action to take.</p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Reports</option>
            <option value="open">Pending</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {loading ? (
          <div className="reports-empty">Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="reports-empty">
            <h3>No reports found</h3>
            <p>There are no reports in this category.</p>
          </div>
        ) : (
          <div className="reports-cards">
            {reports.map((report) => (
              <div className="report-card" key={report.report_id}>
                <div className="report-card-top">
                  <div>
                    <span className="report-id">
                      REPORT #{report.report_id}
                    </span>

                    <span
                      className={`report-status ${
                        report.status === "resolved"
                          ? "resolved"
                          : "pending"
                      }`}
                    >
                      {report.status || "open"}
                    </span>
                  </div>

                  <span className="report-date">
                    {formatDate(report.created_at)}
                  </span>
                </div>

                <div className="report-details">
                  <div>
                    <span>Reported by</span>
                    <strong>{report.reporter || "N/A"}</strong>
                  </div>

                  <div>
                    <span>Kudos giver</span>
                    <strong>{report.giver || "N/A"}</strong>
                  </div>

                  <div>
                    <span>Kudos receiver</span>
                    <strong>{report.receiver || "N/A"}</strong>
                  </div>
                </div>

                <div className="reported-message">
                  <span>Kudos Message</span>
                  <p>{report.message || "No message available"}</p>
                </div>

                <div className="reported-reason">
                  <span>Report Reason</span>
                  <p>{report.reason || "No reason provided"}</p>
                </div>

                {report.resolution && (
                  <div className="previous-resolution">
                    <span>Admin Remark</span>
                    <p>{report.resolution}</p>
                  </div>
                )}

                {report.moderation_status === "edit_required" && (
                  <div className="previous-resolution">
                    <span>Moderation Status</span>
                    <p>
                      Hidden — waiting for the giver to edit this Kudos.
                      The 24-hour edit period is active.
                    </p>
                  </div>
                )}

                {report.moderation_status === "pending_review" && (
                  <div className="previous-resolution">
                    <span>Moderation Status</span>
                    <p>
                      The giver has edited this Kudos. It is waiting for
                      approval in the Pending Review section.
                    </p>
                  </div>
                )}

                <div className="report-actions">
                  {report.status === "open" ? (
                    <>
                      <button
                        className="action-hide"
                        onClick={() =>
                          openActionModal(report, "hide")
                        }
                        disabled={
                          report.moderation_status === "edit_required" ||
                          report.moderation_status === "pending_review"
                        }
                      >
                        Hide Kudos
                      </button>

                      <button
                        className="action-dismiss"
                        onClick={() =>
                          openActionModal(report, "dismiss")
                        }
                      >
                        Dismiss
                      </button>

                      <button
                        className="action-delete"
                        onClick={() =>
                          openActionModal(report, "delete")
                        }
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      {report.moderation_status === "edit_required" && (
                        <button
                          className="action-restore"
                          onClick={() =>
                            openActionModal(report, "restore")
                          }
                        >
                          Restore Kudos
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedReport && (
        <div
          className="remark-overlay"
          onClick={closeModal}
        >
          <div
            className="remark-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="remark-modal-heading">
              <div>
                <span className="reports-eyebrow">
                  ADMIN MODERATION
                </span>
                <h2>{getActionTitle()}</h2>
              </div>

              <button
                className="remark-close"
                onClick={closeModal}
                disabled={submitting}
              >
                ×
              </button>
            </div>

            <p className="remark-description">
              {getActionDescription()}
            </p>

            <div className="remark-kudos-info">
              <span>Kudos Message</span>
              <p>{selectedReport.message || "N/A"}</p>
            </div>

            <label htmlFor="admin-remark">
              Admin Remark
            </label>

            <textarea
              id="admin-remark"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Write the reason or instructions for this action..."
              maxLength={500}
              rows={5}
            />

            <div className="remark-character-count">
              {remark.length}/500 characters
            </div>

            {error && (
              <div className="reports-error">{error}</div>
            )}

            <div className="remark-modal-actions">
              <button
                className="remark-cancel"
                onClick={closeModal}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                className="remark-submit"
                onClick={submitAction}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Action"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;
