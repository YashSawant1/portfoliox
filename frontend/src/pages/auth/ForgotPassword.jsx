import {
  ArrowLeft,
  Mail,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import api from "../../services/api";


function ForgotPassword() {
  const [email, setEmail] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  const handleSubmit =
    async (event) => {
      event.preventDefault();

      setLoading(true);
      setMessage("");
      setError("");

      try {
        const response =
          await api.post(
            "auth/forgot-password/",
            {
              email,
            }
          );

        setMessage(
          response.data.detail
        );

      } catch {
        setError(
          "Unable to process request."
        );

      } finally {
        setLoading(false);
      }
    };


  return (
    <div className="simple-auth-page">

      <div className="simple-auth-card">

        <div className="auth-icon">
          <Mail size={24} />
        </div>

        <h1>Forgot password?</h1>

        <p>
          Enter your email and we'll
          send you a secure password
          reset link.
        </p>


        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <label className="field">
            <span className="field-label">
              Email
            </span>

            <input
              className="input"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value
                )
              }
              placeholder="you@example.com"
              required
            />
          </label>


          {message && (
            <div className="alert alert-success">
              {message}
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}


          <button
            className="btn btn-primary auth-submit"
            disabled={loading}
          >
            {loading
              ? "Sending..."
              : "Send reset link"
            }
          </button>

        </form>


        <Link
          className="back-link"
          to="/login"
        >
          <ArrowLeft size={16} />
          Back to sign in
        </Link>

      </div>

    </div>
  );
}

export default ForgotPassword;