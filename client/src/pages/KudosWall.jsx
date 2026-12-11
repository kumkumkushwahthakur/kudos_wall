import { useEffect, useState } from "react";
import "./kudosWall.css";

function KudosWall() {
  const [kudos, setKudos] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("All");
  const [campus, setCampus] = useState("All Campuses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
    <div className="kudos-page">

      {/* PAGE HEADER */}
      <div className="kudos-page-header">
        <div>
          <h1>Kudos Wall</h1>
          <p>
            A space to celebrate the amazing people and contributions
            across our community.
          </p>
        </div>
      </div>

      {/* HERO */}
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

      {/* ERROR */}
      {error && (
        <div className="kudos-error">
          <span>!</span>
          {error}
        </div>
      )}

      {/* FILTER CARD */}
      <section className="kudos-filter-card">

        <div className="kudos-filter-header">
          <div>
            <span className="kudos-section-label">
              EXPLORE
            </span>

            <h2>Find Appreciation</h2>

            <p>
              Search and filter kudos from your community.
            </p>
          </div>
        </div>

        <div className="kudos-filter-body">

          <div className="kudos-search-box">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search kudos or people..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="kudos-select-box">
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

        </div>

        <div className="kudos-tags-section">

          <span className="kudos-filter-label">
            FILTER BY TAG
          </span>

          <div className="kudos-tag-list">

            {["All", ...availableTags.map(item => item.name)].map(
              item => (
                <button
                  key={item}
                  className={
                    tag === item
                      ? "kudos-tag active"
                      : "kudos-tag"
                  }
                  onClick={() => setTag(item)}
                >
                  {item}
                </button>
              )
            )}

          </div>
        </div>

      </section>

      {/* WALL */}
      <section className="kudos-wall-card">

        <div className="kudos-card-header">
          <div>
            <span className="kudos-section-label">
              COMMUNITY
            </span>

            <h2>Recent Appreciation</h2>

            <p>
              The latest kudos shared by community members.
            </p>
          </div>

          <div className="kudos-count">
            {filteredKudos.length} kudos
          </div>
        </div>

        {loading ? (

          <div className="kudos-loading">
            <div className="kudos-loader"></div>

            <p>Loading kudos...</p>
          </div>

        ) : filteredKudos.length > 0 ? (

          <div className="kudos-list">

            {filteredKudos.map(item => (

              <div
                className="kudos-item"
                key={item.id}
              >

                <div className="kudos-avatar">
                  {item.giver_name.charAt(0).toUpperCase()}
                </div>

                <div className="kudos-item-body">

                  <div className="kudos-title">
                    <strong>{item.giver_name}</strong>

                    <span>appreciated</span>

                    <strong>{item.receiver_name}</strong>
                  </div>

                  <p className="kudos-message">
                    {item.message}
                  </p>

                  <div className="kudos-meta">

                    <span>
                      {item.giver_campus}
                    </span>

                    <span className="kudos-arrow">
                      →
                    </span>

                    <span>
                      {item.receiver_campus}
                    </span>

                  </div>

                  <div className="kudos-item-tags">

                    {item.tags.map(itemTag => (
                      <span key={itemTag.id}>
                        {itemTag.name}
                      </span>
                    ))}

                  </div>

                  <div className="kudos-footer">

                    <small>
                      {new Date(
                        item.created_at
                      ).toLocaleString("en-IN")}
                    </small>

                    {canWithdraw(item) && (
                      <button
                        className="kudos-withdraw"
                        onClick={() =>
                          withdrawKudos(item.id)
                        }
                      >
                        Withdraw
                      </button>
                    )}

                  </div>

                </div>

                <div className="kudos-heart">
                  ♡
                </div>

              </div>

            ))}

          </div>

        ) : (

          <div className="kudos-empty">

            <div className="kudos-empty-icon">
              ♡
            </div>

            <h3>No kudos found</h3>

            <p>
              Try another search or filter, or be the first
              to appreciate someone!
            </p>

          </div>

        )}

      </section>

      {/* BOTTOM CTA */}
      <section className="kudos-cta">

        <div className="kudos-cta-icon">
          ✦
        </div>

        <div className="kudos-cta-content">
          <h2>
            Appreciation makes a community stronger.
          </h2>

          <p>
            Take a moment to recognize someone's contribution.
          </p>
        </div>

        <a href="/kudos">
          Give Kudos
          <span>→</span>
        </a>

      </section>

    </div>
  );
}

export default KudosWall;
