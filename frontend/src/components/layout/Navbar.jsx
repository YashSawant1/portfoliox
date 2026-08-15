import {
  BarChart3,
  BriefcaseBusiness,
  ClipboardList,
  LineChart,
} from "lucide-react";

import {
  NavLink,
} from "react-router-dom";

import ProfileDropdown from "./ProfileDropdown";


function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-content">

        <NavLink
          className="brand"
          to="/"
        >
          <div className="brand-mark">
            P
          </div>

          <span>PortfolioX</span>
        </NavLink>


        <nav className="main-nav">

          <NavLink to="/">
            <BarChart3 size={18} />
            Dashboard
          </NavLink>

          <NavLink to="/markets">
            <LineChart size={18} />
            Markets
          </NavLink>

          <NavLink to="/portfolio">
            <BriefcaseBusiness size={18} />
            Portfolio
          </NavLink>

          <NavLink to="/orders">
            <ClipboardList size={18} />
            Orders
          </NavLink>

        </nav>


        <div className="navbar-profile">
          <ProfileDropdown />
        </div>

      </div>
    </header>
  );
}

export default Navbar;