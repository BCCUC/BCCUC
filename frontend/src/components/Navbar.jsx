import { Link, NavLink } from 'react-router-dom'
import './Navbar.css'

const navigationItems = [
  { label: 'Home', to: '/', end: true },
  { label: 'Player stats', to: '/player-stats' },
  { label: 'Live scores', to: '/live-scores' },
  { label: 'Tournaments', to: '/tournaments' },
]

function Navbar() {
  return (
    <header className="bcc-navbar">
      <Link to="/" className="bcc-brand" aria-label="BCCUC home">
        <span className="bcc-brand-mark" aria-hidden="true" />
        <span>BCCUC</span>
      </Link>

      <nav className="bcc-nav-links" aria-label="Main navigation">
        {navigationItems.map(({ label, to, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              isActive ? 'is-active' : undefined
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <Link
        to="/register"
        className="bcc-button bcc-button--red bcc-button--small"
      >
        Become a member
      </Link>
    </header>
  )
}

export default Navbar