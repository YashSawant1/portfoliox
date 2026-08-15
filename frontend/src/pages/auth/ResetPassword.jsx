import {
  CheckCircle2,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import api from "../../services/api";


function ResetPassword() {
  const {
    uid,
    token,
  } = useParams();

  const navigate =
    useNavigate();

  const [form, setForm] =
    useState({
      password: "",
      password_confirm: "",
    });

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);


  const handleSubmit =
    async (event) => {
      event.preventDefault();

      setLoading(true);
      setError("");

      try {
        await api.post(
          "auth/reset-password/",
          {
            uid,
            token,
            ...form,
          }
        );

        setSuccess(true);

        setTimeout(
          () => navigate("/login"),
          1500
        );

      } catch (err) {
        const data =
          err.response?.data;

        setError(
          data?.token?.[0]
          || data?.password?.[0]
          || data?.password_confirm?.[0]
          || "Unable to reset password."
        );

      } finally {
        setLoading(false);
      }
    };


  if (success) {
    return (
      <div className="simple-auth-page">
        <div className="simple-auth-card success-card">

          <CheckCircle2
            size={40}
            className="positive"
          />

          <h1>Password updated</h1>

          <p>
            Your password has been
            changed successfully.
          </p>

        </div>
      </div>
    );
  }


  return (
    <div className="simple-auth-page">
      <div className="simple-auth-card">

        <h1>Create new password</h1>

        <p>
          Choose a strong new password
          for your PortfolioX account.
        </p>


        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <label className="field">
            <span className="field-label">
              New password
            </span>

            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm({
                  ...form,
                  password:
                    event.target.value,
                })
              }
              required
            />
          </label>


          <label className="field">
            <span className="field-label">
              Confirm password
            </span>

            <input
              className="input"
              type="password"
              value={
                form.password_confirm
              }
              onChange={(event) =>
                setForm({
                  ...form,
                  password_confirm:
                    event.target.value,
                })
              }
              required
            />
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
              ? "Updating..."
              : "Update password"
            }
          </button>

        </form>

      </div>
    </div>
  );
}

export default ResetPassword;