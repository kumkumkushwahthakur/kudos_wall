
import { useEffect, useState } from "react";

function GiveKudosModal({ onClose, onSubmit }) {
  const [search, setSearch] = useState("");
  const [receiver, setReceiver] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [message, setMessage] = useState("");
  const [availableTags, setAvailableTags] = useState([]);
  const [tags, setTags] = useState([]);
  const [loadingTags, setLoadingTags] = useState(true);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    async function fetchTags() {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/tags/", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load recognition tags.");
        }

        const data = await response.json();
        setAvailableTags(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingTags(false);
      }
    }

    fetchTags();
  }, [token]);

  useEffect(() => {
    if (!search.trim()) {
      setUsers([]);
      return;
    }

    const controller = new AbortController();

    async function searchUsers() {
      setLoadingUsers(true);

      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/users/search?search=${encodeURIComponent(search.trim())}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Unable to search members.");
        }

        const data = await response.json();
        setUsers(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingUsers(false);
        }
      }
    }

    const delay = setTimeout(searchUsers, 250);

    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [search, token]);

  function handleTagChange(tag) {
    setError("");

    if (tags.some(item => item.id === tag.id)) {
      setTags(tags.filter(item => item.id !== tag.id));
      return;
    }

    if (tags.length >= 3) {
      setError("You can select a maximum of 3 tags.");
      return;
    }

    setTags([...tags, tag]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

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

    setSubmitting(true);

    try {
      await onSubmit({
        receiver_id: receiver.id,
        message: message.trim(),
        tag_ids: tags.map(tag => tag.id),
      });
    } catch (err) {
      setError(err.message || "Unable to send kudos.");
    } finally {
      setSubmitting(false);
    }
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
            autoComplete="off"
          />

          {!receiver && search.trim() !== "" && (
            <div className="receiver-list">
              {loadingUsers ? (
                <p className="no-results">Searching members...</p>
              ) : users.length > 0 ? (
                users.map(user => (
                  <button
                    type="button"
                    key={user.id}
                    onClick={() => {
                      setReceiver(user);
                      setSearch("");
                      setUsers([]);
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
                <p className="no-results">No members found.</p>
              )}
            </div>
          )}

          {receiver && (
            <div className="selected-person">
              <span>Selected: {receiver.name}</span>
              <button
                type="button"
                onClick={() => {
                  setReceiver(null);
                  setSearch("");
                }}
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
            {loadingTags ? (
              <p>Loading tags...</p>
            ) : availableTags.length > 0 ? (
              availableTags.map(tag => (
                <button
                  type="button"
                  key={tag.id}
                  className={
                    tags.some(item => item.id === tag.id)
                      ? "tag-option selected"
                      : "tag-option"
                  }
                  onClick={() => handleTagChange(tag)}
                >
                  {tags.some(item => item.id === tag.id) ? "✓ " : "+ "}
                  {tag.name}
                </button>
              ))
            ) : (
              <p className="no-results">No active tags available.</p>
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          <button
            className="primary-btn modal-submit"
            type="submit"
            disabled={submitting || loadingTags}
          >
            {submitting ? "Sending..." : "Send Kudos ♡"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default GiveKudosModal;
