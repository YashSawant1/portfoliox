import {
  CheckCircle2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import Card from "../components/ui/Card";

import api from "../services/api";


function Profile() {
  const [profile, setProfile] =
    useState(null);

  const [form, setForm] =
    useState({
      first_name: "",
      last_name: "",
      phone: "",
      risk_profile:
        "MODERATE",
      profile_image_url:
        "",
    });

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  const loadProfile =
    async () => {
      try {
        const response =
          await api.get(
            "auth/profile/"
          );

        setProfile(
          response.data
        );

        setForm({
          first_name:
            response.data
              .first_name
            || "",

          last_name:
            response.data
              .last_name
            || "",

          phone:
            response.data
              .phone
            || "",

          risk_profile:
            response.data
              .risk_profile
            || "MODERATE",

          profile_image_url:
            response.data
              .profile_image_url
            || "",
        });
      } catch (err) {
        console.error(err);

        setError(
          "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };


  useEffect(() => {
    loadProfile();
  }, []);


  const updateField =
    (event) => {
      setForm({
        ...form,
        [event.target.name]:
          event.target.value,
      });
    };


  const saveProfile =
    async (event) => {
      event.preventDefault();

      setSaving(true);
      setMessage("");
      setError("");

      try {
        const response =
          await api.patch(
            "auth/profile/",
            form
          );

        setProfile(
          response.data
        );

        const existingUser =
          JSON.parse(
            localStorage.getItem(
              "user"
            )
            || "{}"
          );

        const updatedUser = {
          ...existingUser,
          ...response.data,
        };

        localStorage.setItem(
          "user",
          JSON.stringify(
            updatedUser
          )
        );

        setMessage(
          "Profile updated successfully."
        );
      } catch (err) {
        console.error(err);

        setError(
          "Unable to update profile."
        );
      } finally {
        setSaving(false);
      }
    };


  if (loading) {
    return (
      <div className="page-container">
        Loading profile...
      </div>
    );
  }


  const initials =
    (
      profile?.first_name?.[0]
      || profile?.email?.[0]
      || "U"
    ).toUpperCase();


  return (
    <div className="page-container">

      <section className="page-hero">
        <div>
          <span className="eyebrow">
            YOUR ACCOUNT
          </span>

          <h1>Profile</h1>

          <p>
            Manage your investor
            information and risk
            preferences.
          </p>
        </div>
      </section>


      <section className="profile-layout">

        <Card className="profile-overview-card">

          <div className="profile-avatar-large">
            {profile
              ?.profile_image_url
              ? (
                <img
                  src={
                    profile
                      .profile_image_url
                  }
                  alt=""
                />
              )
              : initials
            }
          </div>

          <h2>
            {profile?.full_name
              || "Investor"
            }
          </h2>

          <p>
            {profile?.email}
          </p>

          <div className="profile-meta">

            <div>
              <Mail size={17} />

              <span>
                Email verified
              </span>
            </div>

            <div>
              <ShieldCheck
                size={17}
              />

              <span>
                {
                  profile
                    ?.risk_profile
                }
                {" "}
                risk
              </span>
            </div>

            {profile?.phone && (
              <div>
                <Phone size={17} />

                <span>
                  {profile.phone}
                </span>
              </div>
            )}

          </div>

        </Card>


        <Card className="profile-form-card">

          <div className="card-heading">
            <div>
              <h2>
                Personal information
              </h2>

              <p>
                Keep your account
                information up to date.
              </p>
            </div>

            <div className="section-icon">
              <UserRound
                size={20}
              />
            </div>
          </div>


          <form
            className="profile-form"
            onSubmit={saveProfile}
          >

            <div className="form-two-column">

              <label className="field">
                <span className="field-label">
                  First name
                </span>

                <input
                  className="input"
                  name="first_name"
                  value={
                    form.first_name
                  }
                  onChange={
                    updateField
                  }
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
                  value={
                    form.last_name
                  }
                  onChange={
                    updateField
                  }
                />
              </label>

            </div>


            <label className="field">
              <span className="field-label">
                Email
              </span>

              <input
                className="input"
                value={
                  profile?.email
                  || ""
                }
                disabled
              />
            </label>


            <label className="field">
              <span className="field-label">
                Phone
              </span>

              <input
                className="input"
                name="phone"
                value={form.phone}
                onChange={
                  updateField
                }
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
                value={
                  form.risk_profile
                }
                onChange={
                  updateField
                }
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


            {message && (
              <div className="alert alert-success">
                <CheckCircle2
                  size={17}
                />

                {message}
              </div>
            )}

            {error && (
              <div className="alert alert-error">
                {error}
              </div>
            )}


            <button
              className="btn btn-primary profile-save-button"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : "Save changes"
              }
            </button>

          </form>

        </Card>

      </section>

    </div>
  );
}


export default Profile;