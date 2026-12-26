
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../css/auth.css";

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [campus, setCampus] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setMessage("");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://kudos-wall.onrender.com/api/auth/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name,
            email,
            campus,
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          typeof data.detail === "string"
            ? data.detail
            : "Signup failed. Please try again."
        );
        return;
      }

      navigate("/login");
    } catch (error) {
      setMessage("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">

      <div className="auth-visual">
        <img
          src="/kudos-illustration.png"
          alt="Kudos Wall community"
        />
      </div>

      <div className="auth-card">

        <div className="auth-heading">
          <span className="auth-eyebrow">
            WELCOME TO KUDOS WALL
          </span>

          <h1>Create your account</h1>

          <p>
            Join your campus community and spread positivity.
          </p>
        </div>

        <form onSubmit={handleSignup}>

          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="campus">Campus</label>

            <select
              id="campus"
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              required
            >
              <option value="" disabled>
                Select your campus
              </option>

              <option value="Sarjapur">Sarjapur</option>
              <option value="Pune">Pune</option>
              <option value="Dantewada">Dantewada</option>
              <option value="Jashpur">Jashpur</option>
              <option value="Raipur">Raipur</option>
              <option value="Kishanganj">Kishanganj</option>
              <option value="Himachal Pradesh">Himachal Pradesh</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account →"}
          </button>

        </form>

        {message && (
          <div className="auth-message">
            {message}
          </div>
        )}

        <div className="auth-footer">
          Already have an account?
          <Link to="/login"> Login</Link>
        </div>

      </div>
    </div>
  );
}

export default Signup;
