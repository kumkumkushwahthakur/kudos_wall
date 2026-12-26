
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../css/auth.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setMessage("");

    if (!email || !password) {
      setMessage("Please fill all fields!");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://kudos-wall.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          typeof data.detail === "string"
            ? data.detail
            : "Login failed. Please try again."
        );
        return;
      }

      localStorage.setItem("token", data.access_token);
      navigate("/home");
    } catch (error) {
      setMessage("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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
            WELCOME BACK TO KUDOS WALL
          </span>

          <h1>Welcome back!</h1>

          <p>
            Login to your account and keep spreading positivity.
          </p>
        </div>

        <form onSubmit={handleLogin}>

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
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login →"}
          </button>

        </form>

        {message && (
          <div className="auth-message">
            {message}
          </div>
        )}

        <div className="auth-footer">
          Don't have an account?
          <Link to="/signup"> Sign up</Link>
        </div>

      </div>
    </div>
  );
}

export default Login;
