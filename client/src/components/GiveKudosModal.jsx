
import { useState } from "react";

const availableTags = [
  "Teamwork",
  "Ownership",
  "Innovation",
  "Leadership",
  "Support",
  "Excellence",
  "Creativity",
  "Problem Solving"
];

function GiveKudosModal({ onClose, onSubmit, receiverOptions = [] }) {
  const [search, setSearch] = useState("");
  const [receiver, setReceiver] = useState(null);
  const [message, setMessage] = useState("");
  const [tags, setTags] = useState([]);
  const [error, setError] = useState("");

  const filteredUsers = receiverOptions.filter(user =>
    user.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  function handleTagChange(tag) {
    setError("");

    if (tags.includes(tag)) {
      setTags(tags.filter(item => item !== tag));
      return;
    }

    if (tags.length >= 3) {
      setError("You can select a maximum of 3 tags.");
      return;
    }

    setTags([...tags, tag]);
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!receiver) {
      setError("Please select a person to appreciate.");
      return;
    }

    if (message.trim().length < 10 || message.trim().length > 280) {
      setError("Message must contain 10 to 280 characters.");
      return;
    }

    if (tags.length < 1 || tags.length > 3) {
      setError("Please select 1 to 3 tags.");
      return;
    }

    onSubmit({
      receiver_id: receiver.id,
      message: message.trim(),
      tags
    });
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="kudos-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>

        <div className="modal-icon">♡</div>

        <h2>Give Kudos</h2>
        <p className="modal-subtitle">
          Celebrate someone's amazing contribution!
        </p>

        <form onSubmit={handleSubmit}>
          <label>Who would you like to appreciate?</label>

          <input
            value={receiver ? receiver.name : search}
            onChange={e => {
              setSearch(e.target.value);
              setReceiver(null);
              setError("");
            }}
            placeholder="Search by name..."
          />

          {!receiver && search.trim() !== "" && (
            <div className="receiver-list">
              {filteredUsers.length > 0 ? (
                filteredUsers.map(user => (
                  <button
                    type="button"
                    key={user.id}
                    onClick={() => {
                      setReceiver(user);
                      setSearch("");
                    }}
                  >
                    <span className="avatar">
                      {user.name.charAt(0).toUpperCase()}
                    </span>

                    <span className="receiver-info">
                      <strong>{user.name}</strong>
                      <small>{user.campus}</small>
                    </span>
                  </button>
                ))
              ) : (
                <p className="no-results">
                  Member suggestions will appear when connected to the backend.
                </p>
              )}
            </div>
          )}

          {receiver && (
            <div className="selected-person">
              <span>Selected: {receiver.name}</span>
              <button
                type="button"
                onClick={() => setReceiver(null)}
              >
                Change
              </button>
            </div>
          )}

          <label>Recognition message</label>

          <textarea
            value={message}
            onChange={e => {
              setMessage(e.target.value);
              setError("");
            }}
            placeholder="Tell them what made their contribution special..."
            minLength={10}
            maxLength={280}
          />

          <small className="character-count">
            {message.length}/280 characters
          </small>

          <label>Choose recognition tags</label>
          <p className="field-hint">Select between 1 and 3 tags.</p>

          <div className="tag-options">
            {availableTags.map(tag => (
              <button
                type="button"
                key={tag}
                className={tags.includes(tag) ? "tag-option selected" : "tag-option"}
                onClick={() => handleTagChange(tag)}
              >
                {tags.includes(tag) ? "✓ " : "+ "}
                {tag}
              </button>
            ))}
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="primary-btn modal-submit" type="submit">
            Send Kudos ♡
          </button>
        </form>
      </div>
    </div>
  );
}

export default GiveKudosModal;
