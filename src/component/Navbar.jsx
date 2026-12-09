import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import "./Navbar.css";

function Navbar() {

  const [scrolled, setScrolled] = useState(false);

  const location = useLocation();

  useEffect(() => {

    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    window.addEventListener("scroll", handleScroll);

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };

  }, [location.pathname]);

  const homeLinks = [
    { name: "Home", id: "home" },
    { name: "Services", id: "services" },
    { name: "Builders", id: "builders" },
    { name: "How It Works", id: "how-it-works" },
    { name: "Testimonials", id: "testimonials" },
    { name: "Contact", id: "contact" }
  ];

  return (

    <nav className={scrolled ? "navbar scrolled" : "navbar"}>

      <Link to="/" className="logo">
        BUILD-KNOT
      </Link>


      {location.pathname === "/" && (

        <ul className="nav-links">

          {homeLinks.map((item) => (

            <li key={item.id}>

              <a href={`#${item.id}`}>
                {item.name}
              </a>

            </li>

          ))}

        </ul>

      )}


      <div className="nav-actions">

        <Link to="/signin" className="signin-link">
          Sign In
        </Link>

        <Link to="/planner" className="nav-start-btn">
          Start Planning
        </Link>

      </div>

    </nav>

  );

}

export default Navbar;