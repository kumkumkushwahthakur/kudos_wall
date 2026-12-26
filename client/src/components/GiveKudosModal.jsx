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
    const fetchTags = async () => {
      try {
        setLoadingTags(true);
        setError("");

        if (!token) {
          throw new Error("Please login again.");
        }

        const response = await fetch(
          "https://kudos-wall.onrender.com/api/tags/",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load recognition tags."
          );
        }

       
        const tagList = Array.isArray(data)
          ? data
          : Array.isArray(data.tags)
          ? data.tags
          : [];

        setAvailableTags(tagList);
      } catch (err) {
        console.error("Tags error:", err);
        setError(err.message || "Unable to load tags.");
        setAvailableTags([]);
      } finally {
        setLoadingTags(false);
      }
    };

    fetchTags();
  }, [token]);

 
  useEffect(() => {
    if (!search.trim()) {
      setUsers([]);
      setLoadingUsers(false);
      return;
    }

    const controller = new AbortController();

    const searchUsers = async () => {
      try {
        setLoadingUsers(true);
        setError("");

        if (!token) {
          throw new Error("Please login again.");
        }

        const url =
          `https://kudos-wall.onrender.com/api/users/search?search=` +
          encodeURIComponent(search.trim());

        const response = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to search members."
          );
        }

      
        const userList = Array.isArray(data)
          ? data
          : Array.isArray(data.users)
          ? data.users
          : [];

        setUsers(userList);
      } catch (err) {
        if (err.name === "AbortError") {
          return;
        }

        console.error("User search error:", err);
        setError(err.message || "Unable to search members.");
        setUsers([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoadingUsers(false);
        }
      }
    };

    const delay = setTimeout(searchUsers, 300);

    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [search, token]);

 
  function handleTagChange(tag) {
    setError("");

    const alreadySelected = tags.some(
      (item) => item.id === tag.id
    );

    if (alreadySelected) {
      setTags(
        tags.filter((item) => item.id !== tag.id)
      );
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

    const trimmedMessage = message.trim();

    if (
      trimmedMessage.length < 10 ||
      trimmedMessage.length > 280
    ) {
      setError("Message must contain 10 to 280 characters.");
      return;
    }

    if (tags.length < 1 || tags.length > 3) {
      setError("Please select 1 to 3 tags.");
      return;
    }

    try {
      setSubmitting(true);

      await onSubmit({
        receiver_id: receiver.id,
        message: trimmedMessage,
        tag_ids: tags.map((tag) => tag.id),
      });
    } catch (err) {
      console.error("Submit kudos error:", err);

      setError(
        err.message || "Unable to send kudos."
      );
    } finally {
      setSubmitting(false);
    }
  }

  
  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <div
        className="kudos-modal"
        onClick={(e) => e.stopPropagation()}
      >
     
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
        >
          ×
        </button>

        <div className="modal-icon">♡</div>

    
        <h2>Give Kudos</h2>

        <p className="modal-subtitle">
          Celebrate someone's amazing contribution!
        </p>

        <form onSubmit={handleSubmit}>
     
          <label>
            Who would you like to appreciate?
          </label>

          <input
            type="text"
            value={receiver ? receiver.name : search}
            onChange={(e) => {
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
                <p className="no-results">
                  Searching members...
                </p>
              ) : users.length > 0 ? (
                users.map((user) => (
                  <button
                    type="button"
                    key={user.id}
                    onClick={() => {
                      setReceiver(user);
                      setSearch("");
                      setUsers([]);
                      setError("");
                    }}
                  >
                    <span className="avatar">
                      {user.name
                        ? user.name
                            .charAt(0)
                            .toUpperCase()
                        : "?"}
                    </span>

                    <span className="receiver-info">
                      <strong>
                        {user.name}
                      </strong>

                      <small>
                        {user.campus || ""}
                      </small>
                    </span>
                  </button>
                ))
              ) : (
                <p className="no-results">
                  No members found.
                </p>
              )}
            </div>
          )}

       
          {receiver && (
            <div className="selected-person">
              <span>
                Selected: {receiver.name}
              </span>

              <button
                type="button"
                onClick={() => {
                  setReceiver(null);
                  setSearch("");
                  setError("");
                }}
              >
                Change
              </button>
            </div>
          )}

       
          <label>
            Recognition message
          </label>

          <textarea
            value={message}
            onChange={(e) => {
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

       
          <label>
            Choose recognition tags
          </label>

          <p className="field-hint">
            Select between 1 and 3 tags.
          </p>

          <div className="tag-options">
            {loadingTags ? (
              <p>Loading tags...</p>
            ) : availableTags.length > 0 ? (
              availableTags.map((tag) => {
                const selected = tags.some(
                  (item) => item.id === tag.id
                );

                return (
                  <button
                    type="button"
                    key={tag.id}
                    className={
                      selected
                        ? "tag-option selected"
                        : "tag-option"
                    }
                    onClick={() =>
                      handleTagChange(tag)
                    }
                  >
                    {selected ? "✓ " : "+ "}
                    {tag.name}
                  </button>
                );
              })
            ) : (
              <p className="no-results">
                No active tags available.
              </p>
            )}
          </div>

       
          {error && (
            <p className="form-error">
              {error}
            </p>
          )}

       
          <button
            className="primary-btn modal-submit"
            type="submit"
            disabled={
              submitting ||
              loadingTags ||
              !token
            }
          >
            {submitting
              ? "Sending..."
              : "Send Kudos ♡"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default GiveKudosModal;

