import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  registerUser,
} from "../../services/auth";


function Register() {
  const navigate =
    useNavigate();

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [form, setForm] =
    useState({
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      risk_profile: "MODERATE",
      password: "",
      password_confirm: "",
    });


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
        await registerUser(form);

        navigate(
          "/login",
          {
            state: {
              accountCreated: true,
            },
          }
        );

      } catch (err) {
        const data =
          err.response?.data;

        if (data?.email) {
          setError(
            Array.isArray(data.email)
              ? data.email[0]
              : data.email
          );
        } else if (
          data?.password_confirm
        ) {
          setError(
            data.password_confirm[0]
              || data.password_confirm
          );
        } else if (
          data?.password
        ) {
          setError(
            Array.isArray(
              data.password
            )
              ? data.password[0]
              : data.password
          );
        } else {
          setError(
            "Unable to create account."
          );
        }

      } finally {
        setLoading(false);
      }
    };


  return (
    <div className="auth-page">

      <section className="auth-showcase">
        <div className="auth-showcase-inner">

          <div className="auth-brand">
            <div className="brand-mark">
              P
            </div>

            <span>PortfolioX</span>
          </div>

          <div className="auth-showcase-content">
            <span className="eyebrow">
              START INVESTING SMARTER
            </span>

            <h1>
              Build your portfolio.
              <br />
              Understand every move.
            </h1>

            <div className="feature-list">
              <div>
                <Check size={18} />
                Paper-trade equities
              </div>

              <div>
                <Check size={18} />
                Track weighted average cost
              </div>

              <div>
                <Check size={18} />
                Monitor P&amp;L automatically
              </div>

              <div>
                <Check size={18} />
                Analyse portfolio allocation
              </div>
            </div>
          </div>

        </div>
      </section>


      <section className="auth-form-section">
        <div className="auth-form-container register-container">

          <div className="auth-heading">
            <h2>Create your account</h2>

            <p>
              Set up your investor profile
              in a few seconds.
            </p>
          </div>


          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >
            <div className="form-two-column">

              <label className="field">
                <span className="field-label">
                  First name
                </span>

                <input
                  className="input"
                  name="first_name"
                  value={form.first_name}
                  onChange={updateField}
                  placeholder="Yash"
                  required
                />
              </label>


              <label className="field">
                <span className="field-label">
                  Last name
                </span>

                <input
                  className="input"
                  name="last_name"
                  value={form.last_name}
                  onChange={updateField}
                  placeholder="Sawant"
                />
              </label>

            </div>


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
              <span className="field-label">
                Mobile number
              </span>

              <input
                className="input"
                name="phone"
                value={form.phone}
                onChange={updateField}
                placeholder="+91 98765 43210"
              />
            </label>


            <label className="field">
              <span className="field-label">
                Risk profile
              </span>

              <select
                className="input"
                name="risk_profile"
                value={form.risk_profile}
                onChange={updateField}
              >
                <option value="CONSERVATIVE">
                  Conservative
                </option>

                <option value="MODERATE">
                  Moderate
                </option>

                <option value="AGGRESSIVE">
                  Aggressive
                </option>
              </select>
            </label>


            <div className="form-two-column">

              <label className="field">
                <span className="field-label">
                  Password
                </span>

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


              <label className="field">
                <span className="field-label">
                  Confirm password
                </span>

                <input
                  className="input"
                  type="password"
                  name="password_confirm"
                  value={
                    form.password_confirm
                  }
                  onChange={updateField}
                  required
                />
              </label>

            </div>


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
                ? "Creating account..."
                : (
                  <>
                    Create account
                    <ArrowRight size={18} />
                  </>
                )
              }
            </button>

          </form>


          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">
              Sign in
            </Link>
          </p>

        </div>
      </section>

    </div>
  );
}

export default Register;