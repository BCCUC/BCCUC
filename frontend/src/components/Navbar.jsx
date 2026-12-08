
import { Link, NavLink } from 'react-router-dom'
import './Navbar.css'

function Navbar() {
  const navLinks = [
    { label: 'Home', path: '/', end: true },
    { label: 'Players', path: '/players' },
    { label: 'Rankings', path: '/rankings' },
    { label: 'Live Scores', path: '/live-scores' },
    { label: 'Tournaments', path: '/tournaments' },
  ]

  return (
    <header className="bcc-navbar">
      <div className="bcc-navbar-inner">

        <Link to="/" className="bcc-brand" aria-label="BCCUC Home">
          <img
            src="/bccuc-logo.png"
            alt="BCCUC Cricket Club"
            className="bcc-brand-logo"
          />
          <span className="bcc-brand-name">BCCUC</span>
        </Link>

        <nav className="bcc-nav-links" aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `bcc-nav-link ${isActive ? 'is-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <Link to="/register" className="bcc-nav-cta">
          Be a Member
        </Link>

      </div>
    </header>
  )
}

export default Navbar
