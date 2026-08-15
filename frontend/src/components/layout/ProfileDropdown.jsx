import {
  ChevronDown,
  LogOut,
  UserRound,
} from "lucide-react";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  getStoredUser,
  logoutUser,
} from "../../services/auth";


function ProfileDropdown() {
  const [open, setOpen] =
    useState(false);

  const containerRef =
    useRef(null);

  const navigate =
    useNavigate();

  const user =
    getStoredUser();

  const initials =
    (
      user?.first_name?.[0]
      || user?.email?.[0]
      || "U"
    ).toUpperCase();


  useEffect(() => {
    const handleClickOutside =
      (event) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(
            event.target
          )
        ) {
          setOpen(false);
        }
      };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);


  const handleLogout =
    async () => {
      await logoutUser();

      navigate("/login");
    };


  return (
    <div
      className="profile-dropdown-container"
      ref={containerRef}
    >
      <button
        className="profile-trigger"
        onClick={() =>
          setOpen(!open)
        }
      >
        <div className="avatar">
          {initials}
        </div>

        <div className="profile-trigger-text">
          <strong>
            {user?.first_name || "Investor"}
          </strong>

          <span>
            {user?.email || ""}
          </span>
        </div>

        <ChevronDown
          size={17}
          className={
            open
              ? "chevron-open"
              : ""
          }
        />
      </button>


      {open && (
        <div className="profile-dropdown-menu">

          <div className="dropdown-user-info">
            <div className="avatar avatar-large">
              {initials}
            </div>

            <div>
              <strong>
                {user?.full_name
                  || user?.first_name
                  || "Investor"}
              </strong>

              <span>
                {user?.email}
              </span>
            </div>
          </div>

          <div className="dropdown-divider" />

          <button
            onClick={() => {
              setOpen(false);
              navigate("/profile");
            }}
          >
            <UserRound size={17} />
            Profile
          </button>

          <button
            className="logout-menu-item"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Sign out
          </button>

        </div>
      )}
    </div>
  );
}

export default ProfileDropdown;