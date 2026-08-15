import {
  ArrowRight,
  Eye,
  EyeOff,
  LineChart,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  GoogleLogin,
} from "@react-oauth/google";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  loginUser,
} from "../../services/auth";

import api from "../../services/api";


function Login() {
  const navigate = useNavigate();

  const [form, setForm] =
    useState({
      email: "",
      password: "",
    });

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  const updateField = (event) => {
    setForm({
      ...form,
      [event.target.name]:
        event.target.value,
    });
  };


  const handleSubmit =
    async (event) => {
      event.preventDefault();

      setLoading(true);
      setError("");

      try {
        await loginUser(form);

        navigate("/");
      } catch (err) {
        setError(
          err.response?.data?.detail
            || "Invalid email or password."
        );
      } finally {
        setLoading(false);
      }
    };


  const handleGoogleSuccess =
    async (credentialResponse) => {
      try {
        setError("");

        const response =
          await api.post(
            "auth/google/",
            {
              credential:
                credentialResponse
                .credential,
            }
          );

        localStorage.setItem(
          "access_token",
          response.data.access
        );

        localStorage.setItem(
          "refresh_token",
          response.data.refresh
        );

        localStorage.setItem(
          "user",
          JSON.stringify(
            response.data.user
          )
        );

        navigate("/");
      } catch (err) {
        setError(
          err.response?.data?.detail
            || "Google sign-in failed."
        );
      }
    };


  return (
    <div className="auth-page">

      <section className="auth-showcase">
        <div className="auth-showcase-inner">

          <Link
            to="/"
            className="auth-brand"
          >
            <div className="brand-mark">
              P
            </div>

            <span>PortfolioX</span>
          </Link>

          <div className="auth-showcase-content">
            <span className="eyebrow">
              SMARTER INVESTING
            </span>

            <h1>
              Your investments.
              <br />
              One clear view.
            </h1>

            <p>
              Track holdings, analyse
              performance and practise
              investing with a modern
              paper-trading experience.
            </p>

            <div className="auth-preview-card">
              <div>
                <span>
                  Portfolio value
                </span>

                <strong>
                  ₹4,82,450
                </strong>

                <small className="positive">
                  +7.21% overall
                </small>
              </div>

              <LineChart
                size={54}
                strokeWidth={1.5}
              />
            </div>
          </div>

        </div>
      </section>


      <section className="auth-form-section">
        <div className="auth-form-container">

          <div className="mobile-auth-brand">
            <div className="brand-mark">
              P
            </div>

            PortfolioX
          </div>

          <div className="auth-heading">
            <h2>Welcome back</h2>

            <p>
              Sign in to continue to
              your portfolio.
            </p>
          </div>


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
                name="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                required
              />
            </label>


            <label className="field">
              <div className="field-label-row">
                <span className="field-label">
                  Password
                </span>

                <Link
                  to="/forgot-password"
                  className="text-link"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="password-input">
                <input
                  className="input"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  name="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Enter password"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </label>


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
                ? "Signing in..."
                : (
                  <>
                    Sign in
                    <ArrowRight size={18} />
                  </>
                )
              }
            </button>
          </form>


          <div className="auth-divider">
            <span>or</span>
          </div>


          <div className="google-auth-wrapper">
            <GoogleLogin
              onSuccess={
                handleGoogleSuccess
              }
              onError={() =>
                setError(
                  "Google sign-in failed."
                )
              }
              width="360"
            />
          </div>


          <p className="auth-switch">
            New to PortfolioX?{" "}
            <Link to="/register">
              Create account
            </Link>
          </p>

        </div>
      </section>

    </div>
  );
}

export default Login;