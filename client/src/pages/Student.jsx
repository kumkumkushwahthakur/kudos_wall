import { useEffect, useState } from "react";
import "./student.css";

function People() {
  const [search, setSearch] = useState("");
  const [campus, setCampus] = useState("All Campuses");
  const [role, setRole] = useState("All Roles");

  const [people, setPeople] = useState([]);
  const [campusStats, setCampusStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchCampusStats();
  }, []);

  useEffect(() => {
    fetchPeople();
  }, [search, campus]);

  const fetchCampusStats = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/users/campus-stats",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch campus stats");
      }

      const data = await response.json();

      setCampusStats(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Campus stats error:", error);
    }
  };

  const fetchPeople = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (search.trim()) {
        params.append("search", search.trim());
      }

      if (campus !== "All Campuses") {
        params.append("campus", campus);
      }

      const response = await fetch(
        `http://127.0.0.1:8000/api/users/search?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch people");
      }

      const data = await response.json();

      setPeople(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("People error:", error);

      setPeople([]);

      setError(
        "Unable to load community members. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getRoleName = (personRole) => {
    const roles = {
      member: "Student",
      campus_admin: "Campus Admin",
      org_admin: "Org Admin",
    };

    return roles[personRole] || personRole || "Member";
  };

  const getInitials = (name) => {
    return (name || "U")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) =>
        part.charAt(0).toUpperCase()
      )
      .join("");
  };

  const filteredPeople = people.filter((person) => {
    if (role === "All Roles") {
      return true;
    }

    if (role === "Member") {
      return person.role === "member";
    }

    if (role === "Campus Admin") {
      return person.role === "campus_admin";
    }

    if (role === "Org Admin") {
      return person.role === "org_admin";
    }

    return true;
  });

  const totalMembers = campusStats.reduce(
    (total, item) =>
      total + Number(item.count || 0),
    0
  );

  const totalCampuses = campusStats.length;

  return (
    <div className="people-page">

      {/* ========================================
          WELCOME SECTION
      ======================================== */}

      <section className="people-hero">

        <div className="hero-content">

          <span className="hero-tag">
            ✨ OUR COMMUNITY
          </span>

          <h1>
            Discover Your <span>Community.</span>
          </h1>

          <p>
            Connect with amazing people, explore campuses
            and celebrate every contribution.
          </p>

          <div className="hero-bottom">

            <div className="hero-avatars">
              <span>👩</span>
              <span>👨</span>
              <span>👩</span>
              <span>👨</span>
            </div>

            <span>
              One community. Countless contributions.
            </span>

          </div>

        </div>


        <div className="hero-decoration">

          <div className="hero-circle circle-one"></div>

          <div className="hero-circle circle-two"></div>

          <div className="hero-emoji">
            🤝
          </div>

          <div className="hero-floating-card">

            <span>💜</span>

            <div>
              <strong>
                Spread positivity
              </strong>

              <small>
                Celebrate every contribution
              </small>
            </div>

          </div>

        </div>

      </section>


      {/* ========================================
          STATISTICS
      ======================================== */}

      <section className="people-overview">

        <div className="overview-card">

          <div className="overview-icon purple-icon">
            👥
          </div>

          <div>

            <p>Total Members</p>

            <h2>
              {totalMembers}
            </h2>

            <span>
              Across all campuses
            </span>

          </div>

        </div>


        <div className="overview-card">

          <div className="overview-icon blue-icon">
            🏫
          </div>

          <div>

            <p>Campuses</p>

            <h2>
              {totalCampuses}
            </h2>

            <span>
              Growing together
            </span>

          </div>

        </div>


        <div className="overview-card">

          <div className="overview-icon orange-icon">
            ⭐
          </div>

          <div>

            <p>Members Found</p>

            <h2>
              {filteredPeople.length}
            </h2>

            <span>
              Based on your filters
            </span>

          </div>

        </div>

      </section>


      {/* ========================================
          CAMPUS SECTION
      ======================================== */}

      <section className="campus-section">

        <div className="people-section-heading">

          <div>

            <span className="section-label">
              EXPLORE
            </span>

            <h2>
              Our Campuses
            </h2>

            <p>
              Discover the people in each campus.
            </p>

          </div>


          <button
            className="view-all-btn"
            onClick={() =>
              setCampus("All Campuses")
            }
          >
            View all campuses →
          </button>

        </div>


        <div className="campus-stats">

          {/* ALL CAMPUSES */}

          <button
            className={`campus-stat-card ${
              campus === "All Campuses"
                ? "selected"
                : ""
            }`}
            onClick={() =>
              setCampus("All Campuses")
            }
          >

            <div className="campus-card-top">

              <span className="campus-card-icon">
                🌎
              </span>

              <span className="campus-arrow">
                ↗
              </span>

            </div>

            <h3>
              All Campuses
            </h3>

            <p>
              {totalMembers} members
            </p>

          </button>


          {/* INDIVIDUAL CAMPUSES */}

          {campusStats.map((item, index) => (

            <button
              className={`campus-stat-card campus-color-${
                index % 4
              } ${
                campus === item.campus
                  ? "selected"
                  : ""
              }`}
              key={item.campus}
              onClick={() =>
                setCampus(item.campus)
              }
            >

              <div className="campus-card-top">

                <span className="campus-card-icon">
                  🏛️
                </span>

                <span className="campus-arrow">
                  ↗
                </span>

              </div>

              <h3>
                {item.campus}
              </h3>

              <p>
                {item.count} members
              </p>

            </button>

          ))}

        </div>

      </section>


      {/* ========================================
          COMMUNITY MEMBERS
      ======================================== */}

      <section className="people-section">

        <div className="people-section-heading">

          <div>

            <span className="section-label">
              CONNECT & CELEBRATE
            </span>

            <h2>
              Meet Our People
            </h2>

            <p>
              Find and connect with your community members.
            </p>

          </div>


          <span className="member-count-badge">
            {filteredPeople.length} Members
          </span>

        </div>


        {/* ========================================
            SEARCH AND FILTERS
        ======================================== */}

        <div className="people-toolbar">

          <div className="people-search">

            <span>
              ⌕
            </span>

            <input
              type="text"
              placeholder="Search by member name..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />

            {search && (
              <button
                onClick={() =>
                  setSearch("")
                }
                aria-label="Clear search"
              >
                ×
              </button>
            )}

          </div>


          <select
            value={campus}
            onChange={(e) =>
              setCampus(e.target.value)
            }
          >

            <option value="All Campuses">
              All Campuses
            </option>

            {campusStats.map((item) => (

              <option
                key={item.campus}
                value={item.campus}
              >
                {item.campus}
              </option>

            ))}

          </select>


          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value)
            }
          >

            <option value="All Roles">
              All Roles
            </option>

            <option value="Member">
              Students
            </option>

            <option value="Campus Admin">
              Campus Admins
            </option>

            <option value="Org Admin">
              Org Admins
            </option>

          </select>

        </div>


        {/* ========================================
            MEMBER GRID
        ======================================== */}

        {loading ? (

          <div className="people-message">

            <div className="loading-spinner"></div>

            <h3>
              Discovering your community...
            </h3>

            <p>
              Please wait while we find the members.
            </p>

          </div>

        ) : error ? (

          <div className="people-message">

            <div className="message-icon">
              ⚠️
            </div>

            <h3>
              Something went wrong
            </h3>

            <p>
              {error}
            </p>

            <button
              onClick={fetchPeople}
            >
              Try again
            </button>

          </div>

        ) : filteredPeople.length === 0 ? (

          <div className="people-message">

            <div className="message-icon">
              🔎
            </div>

            <h3>
              No members found
            </h3>

            <p>
              We couldn't find anyone matching
              your search. Try changing your filters.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setCampus("All Campuses");
                setRole("All Roles");
              }}
            >
              Clear all filters
            </button>

          </div>

        ) : (

          <div className="people-grid">

            {filteredPeople.map((person) => (

              <article
                className="person-card"
                key={person.id || person._id}
              >

                <div className="person-card-top">

                  <div className="person-avatar">
                    {getInitials(person.name)}
                  </div>

                  <span className="person-status">
                    ● Community Member
                  </span>

                </div>


                <div className="person-info">

                  <h3>
                    {person.name ||
                      "Unknown Member"}
                  </h3>

                  <span
                    className={`person-role role-${person.role}`}
                  >
                    {getRoleName(person.role)}
                  </span>

                  <p className="person-campus">

                    <span>
                      📍
                    </span>

                    {person.campus ||
                      "Campus not specified"}

                  </p>

                </div>


                <div className="person-card-divider"></div>


                <div className="person-card-footer">

                  <div className="kudos-info">

                    <span>
                      💜
                    </span>

                    <div>

                      <strong>
                        {person.kudos_received ?? 0}
                      </strong>

                      <small>
                        Kudos received
                      </small>

                    </div>

                  </div>


                  <span className="person-card-arrow">
                    ↗
                  </span>

                </div>

              </article>

            ))}

          </div>

        )}


        {/* ========================================
            BOTTOM FOOTER CTA
        ======================================== */}

        <section className="people-footer-cta">

          <div className="people-footer-icon">
            ✦
          </div>


          <div className="people-footer-content">

            <h2>
              Appreciation makes a community stronger.
            </h2>

            <p>
              Take a moment to recognize someone's contribution.
            </p>

          </div>


          <a
            href="/kudos"
            className="people-footer-button"
          >
            Give Kudos
            <span>
              →
            </span>
          </a>

        </section>

      </section>

    </div>
  );
}

export default People;
