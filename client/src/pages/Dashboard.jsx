
import { useState } from "react";
import "../css/dashboard.css";

const tagOptions = [
  "Teamwork",
  "Leadership",
  "Creativity",
  "Kindness",
  "Problem Solving",
  "Innovation"
];

const initialKudos = [
  {
    id: 1,
    giver_name: "Ananya Sharma",
    receiver_name: "Kumkum Thakur",
    message: "Amazing teamwork and dedication during our recent project. Your support made everything easier!",
    tags: ["Teamwork", "Leadership"],
    created_at: new Date().toISOString(),
    reactions: { clap: 5, fire: 2, bulb: 1, heart: 4 }
  },
  {
    id: 2,
    giver_name: "Rahul Verma",
    receiver_name: "Priya Singh",
    message: "Thank you for always helping everyone and bringing positive energy to our campus!",
    tags: ["Kindness", "Teamwork"],
    created_at: new Date().toISOString(),
    reactions: { clap: 3, fire: 1, bulb: 2, heart: 2 }
  },
  {
    id: 3,
    giver_name: "Priya Singh",
    receiver_name: "Aarav Mehta",
    message: "Your creative ideas and problem solving skills really helped our team complete the task.",
    tags: ["Creativity", "Problem Solving"],
    created_at: new Date().toISOString(),
    reactions: { clap: 4, fire: 3, bulb: 2, heart: 1 }
  }
];

const initialUsers = [
  { id: 1, name: "Kumkum Thakur", campus: "Sarjapur" },
  { id: 2, name: "Ananya Sharma", campus: "Sarjapur" },
  { id: 3, name: "Rahul Verma", campus: "Pune" },
  { id: 4, name: "Priya Singh", campus: "Raipur" },
  { id: 5, name: "Aarav Mehta", campus: "Dantewada" },
  { id: 6, name: "Karan Sharma", campus: "Jashpur" },
  { id: 7, name: "Kavita Patel", campus: "Kishanganj" }
];

function Dashboard() {
  const [user] = useState({
    id: 1,
    name: "Kumkum Thakur",
    role: "Member",
    campus: "Sarjapur",
    kudos_received: 12,
    kudos_given: 3
  });

  const [kudos, setKudos] = useState(initialKudos);

  const [leaderboard] = useState([
    { user_id: 2, name: "Ananya Sharma", campus: "Sarjapur", score: 15 },
    { user_id: 3, name: "Rahul Verma", campus: "Pune", score: 12 },
    { user_id: 4, name: "Priya Singh", campus: "Raipur", score: 9 },
    { user_id: 5, name: "Aarav Mehta", campus: "Dantewada", score: 7 }
  ]);

  const [users] = useState(initialUsers);
  const [remaining, setRemaining] = useState(2);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("All");
  const [receiver, setReceiver] = useState("");
  const [searchReceiver, setSearchReceiver] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [message, setMessage] = useState("");
  const [tags, setTags] = useState([]);

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const filteredUsers = users.filter((person) =>
    person.id !== user.id &&
    person.name.toLowerCase().includes(searchReceiver.trim().toLowerCase())
  );

  const toggleTag = (tag) => {
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : current.length < 3
          ? [...current, tag]
          : current
    );
  };

  const sendKudos = (e) => {
    e.preventDefault();

    if (!receiver) {
      alert("Please select a community member.");
      return;
    }

    if (message.trim().length < 10 || message.trim().length > 280) {
      alert("Message must contain 10–280 characters.");
      return;
    }

    if (tags.length < 1 || tags.length > 3) {
      alert("Please choose 1–3 tags.");
      return;
    }

    if (remaining <= 0) {
      alert("Your weekly Kudos budget is over!");
      return;
    }

    const selectedUser = users.find(
      (person) => String(person.id) === String(receiver)
    );

    if (!selectedUser) {
      alert("Please select a valid receiver.");
      return;
    }

    const newKudos = {
      id: Date.now(),
      giver_name: user.name,
      receiver_name: selectedUser.name,
      message: message.trim(),
      tags,
      created_at: new Date().toISOString(),
      reactions: { clap: 0, fire: 0, bulb: 0, heart: 0 }
    };

    setKudos((current) => [newKudos, ...current]);
    setRemaining((current) => current - 1);
    setShowForm(false);
    setReceiver("");
    setSearchReceiver("");
    setMessage("");
    setTags([]);
  };

  const reactToKudos = (id, reaction) => {
    setKudos((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              reactions: {
                ...item.reactions,
                [reaction]: (item.reactions?.[reaction] || 0) + 1
              }
            }
          : item
      )
    );
  };

  const filteredKudos =
    filter === "All"
      ? kudos
      : kudos.filter((item) => item.tags.includes(filter));

  const handleLogout = () => {
    window.location.href = "/login";
  };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">K</div>
          <span>Kudos<span className="brand-light">Wall</span></span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <button className="nav-item active">▦ <span>Dashboard</span></button>

          <button
            className="nav-item"
            onClick={() => document.getElementById("wall")?.scrollIntoView({ behavior: "smooth" })}
          >
            ♡ <span>Kudos Wall</span>
          </button>

          <button
            className="nav-item"
            onClick={() => document.getElementById("leaderboard")?.scrollIntoView({ behavior: "smooth" })}
          >
            ♜ <span>Leaderboard</span>
          </button>

          <button
            className="nav-item"
            onClick={() => alert("Notifications coming soon!")}
          >
            ♧ <span>Notifications</span>
          </button>

          <button
            className="nav-item"
            onClick={() => alert("Profile page coming soon!")}
          >
            ◉ <span>My Profile</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">✦</div>
            <strong>Spread positivity!</strong>
            <p>Recognize someone's great work today.</p>
            <button onClick={() => setShowForm(true)}>Give Kudos →</button>
          </div>

          <button className="nav-item logout" onClick={handleLogout}>
            ↪ <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <div className="topbar-date">YOUR CAMPUS COMMUNITY</div>
            <h2>Dashboard</h2>
          </div>

          <div className="topbar-user">
            <button
              className="notification-button"
              aria-label="Notifications"
              onClick={() => alert("Notifications coming soon!")}
            >
              ♧
            </button>

            <div className="avatar">{initials}</div>

            <div className="user-info">
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </div>
          </div>
        </header>

        <div className="preview-notice">
          You are viewing the dashboard in preview mode. Sample data is being displayed.
        </div>

        <section className="welcome-banner">
          <div>
            <span className="banner-label">A LITTLE APPRECIATION GOES A LONG WAY</span>
            <h1>Good things happen when we appreciate each other.</h1>
            <p>
              Celebrate your campus community. Recognize someone's effort and make their day!
            </p>
            <button onClick={() => setShowForm(true)}>＋ Give Kudos</button>
          </div>

          <div className="banner-decoration">
            <div className="banner-star">✦</div>
            <div className="banner-circle">♥</div>
            <span>YOU MAKE A DIFFERENCE</span>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">♡</div>
            <div>
              <span>Kudos received</span>
              <strong>{user.kudos_received}</strong>
              <small>This week</small>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">↗</div>
            <div>
              <span>Kudos given</span>
              <strong>{5 - remaining}</strong>
              <small>This week</small>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">✦</div>
            <div>
              <span>Weekly budget</span>
              <strong>{remaining}/5</strong>
              <small>Kudos remaining</small>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">♧</div>
            <div>
              <span>Community</span>
              <strong>{user.campus}</strong>
              <small>Your campus</small>
            </div>
          </div>
        </section>

        <div className="dashboard-content">
          <section className="wall-section" id="wall">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">COMMUNITY LOVE</span>
                <h2>Latest Kudos</h2>
                <p>Celebrate the amazing people around you.</p>
              </div>

              <button className="outline-button" onClick={() => setShowForm(true)}>
                ＋ Give Kudos
              </button>
            </div>

            <div className="filter-row">
              {["All", ...tagOptions].map((tag) => (
                <button
                  key={tag}
                  className={filter === tag ? "filter-chip selected" : "filter-chip"}
                  onClick={() => setFilter(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="kudos-list">
              {filteredKudos.length === 0 ? (
                <div className="empty-state">
                  <div>♡</div>
                  <h3>No kudos to show yet</h3>
                  <p>Be the first to appreciate someone in your community.</p>
                  <button onClick={() => setShowForm(true)}>Give the first Kudos</button>
                </div>
              ) : (
                filteredKudos.map((item) => (
                  <article className="kudos-card" key={item.id}>
                    <div className="kudos-card-top">
                      <div className="avatar small">
                        {item.giver_name.slice(0, 1).toUpperCase()}
                      </div>

                      <div className="kudos-person">
                        <strong>{item.giver_name}</strong>
                        <span>appreciated <b>{item.receiver_name}</b></span>
                      </div>

                      <time>{new Date(item.created_at).toLocaleDateString()}</time>
                    </div>

                    <p className="kudos-message">{item.message}</p>

                    <div className="kudos-tags">
                      {item.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>

                    <div className="reaction-row">
                      {[
                        ["clap", "👏"],
                        ["fire", "🔥"],
                        ["bulb", "💡"],
                        ["heart", "❤️"]
                      ].map(([reaction, emoji]) => (
                        <button
                          key={reaction}
                          onClick={() => reactToKudos(item.id, reaction)}
                        >
                          {emoji} {item.reactions[reaction] || 0}
                        </button>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <aside className="right-column">
            <section className="side-card budget-card">
              <div className="side-card-heading">
                <h3>Your weekly kudos</h3>
                <span>5 per week</span>
              </div>

              <div className="budget-number">
                {remaining}<small> / 5 remaining</small>
              </div>

              <div className="budget-track">
                <div style={{ width: `${remaining / 5 * 100}%` }} />
              </div>

              <p>Your weekly budget resets every Monday.</p>
            </section>

            <section className="side-card" id="leaderboard">
              <div className="side-card-heading">
                <h3>Top appreciators</h3>
                <span>This week</span>
              </div>

              <div className="leader-list">
                {leaderboard.map((person, index) => (
                  <div className="leader-person" key={person.user_id}>
                    <span className={`leader-rank rank-${index + 1}`}>
                      {index + 1}
                    </span>

                    <div className="avatar tiny">
                      {person.name.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="leader-name">
                      <strong>{person.name}</strong>
                      <span>{person.campus}</span>
                    </div>

                    <b>{person.score}</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="side-card positive-card">
              <div className="positive-icon">✦</div>
              <h3>Make someone's day</h3>
              <p>
                A few kind words can make a big difference. Take a moment to appreciate someone.
              </p>
              <button onClick={() => setShowForm(true)}>
                Send appreciation →
              </button>
            </section>
          </aside>
        </div>
      </main>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="kudos-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowForm(false)}>
              ×
            </button>

            <span className="section-eyebrow">SPREAD SOME POSITIVITY</span>
            <h2>Give someone Kudos</h2>
            <p>Recognize someone's effort and let them know it matters.</p>

            <form onSubmit={sendKudos}>
              <label>Who would you like to appreciate?</label>

              <div className="receiver-search">
                <input
                  type="text"
                  value={searchReceiver}
                  placeholder="Search by name..."
                  autoComplete="off"
                  onChange={(e) => {
                    setSearchReceiver(e.target.value);
                    setReceiver("");
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                />

                {showSuggestions && searchReceiver.trim() && (
                  <div className="receiver-suggestions">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((person) => (
                        <button
                          type="button"
                          key={person.id}
                          onClick={() => {
                            setReceiver(String(person.id));
                            setSearchReceiver(person.name);
                            setShowSuggestions(false);
                          }}
                        >
                          <span className="avatar tiny">
                            {person.name.charAt(0).toUpperCase()}
                          </span>

                          <span>
                            <strong>{person.name}</strong>
                            <small>{person.campus}</small>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p>No matching members found</p>
                    )}
                  </div>
                )}
              </div>

              {receiver && (
                <div className="selected-receiver">
                  Selected: {searchReceiver}
                  <button
                    type="button"
                    onClick={() => {
                      setReceiver("");
                      setSearchReceiver("");
                      setShowSuggestions(false);
                    }}
                  >
                    Change
                  </button>
                </div>
              )}

              <label>Your appreciation message</label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                minLength={10}
                maxLength={280}
                placeholder="Tell them what they did that made a difference..."
                required
              />

              <div className="character-count">
                {message.length}/280 characters (minimum 10)
              </div>

              <label>Choose 1–3 tags</label>

              <div className="modal-tags">
                {tagOptions.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    className={tags.includes(tag) ? "tag-option chosen" : "tag-option"}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <button
                className="submit-kudos"
                type="submit"
                disabled={remaining <= 0}
              >
                Send Kudos →
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
