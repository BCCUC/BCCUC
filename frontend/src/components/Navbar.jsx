
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import './Navbar.css'

function Navbar() {
  const { member, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const navLinks = [
    { label: 'Home', path: '/', end: true },
    { label: 'Players', path: '/players' },
    { label: 'Teams', path: '/teams' },
    { label: 'Rankings', path: '/rankings' },
    { label: 'Live Scores', path: '/live-scores' },
    { label: 'Tournaments', path: '/tournaments' },
  ]

  const closeMenu = () => setIsMenuOpen(false)

  const handleLogout = async () => {
    setIsSigningOut(true)
    setLogoutError('')

    try {
      await logout()
      setShowLogoutModal(false)
      setIsMenuOpen(false)
      navigate('/', { replace: true })
    } catch (error) {
      console.error('Sign out failed:', error)
      setLogoutError('Unable to sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  const closeLogoutModal = () => {
    if (isSigningOut) return

    setShowLogoutModal(false)
    setLogoutError('')
  }

  return (
    <>
      <header className="bcc-navbar">
        <div className="bcc-navbar-inner">

          {/* BRAND */}
          <Link
            to="/"
            className="bcc-brand"
            aria-label="BCCUC Home"
            onClick={closeMenu}
          >
            <img
              src="/bccuc-logo.png"
              alt="BCCUC Cricket Club"
              className="bcc-brand-logo"
            />
            <span className="bcc-brand-name">BCCUC</span>
          </Link>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            className={`bcc-menu-toggle ${isMenuOpen ? 'is-open' : ''}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="bcc-navigation"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          {/* NAVIGATION */}
          <nav
            id="bcc-navigation"
            className={`bcc-nav-links ${isMenuOpen ? 'is-open' : ''}`}
            aria-label="Main navigation"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `bcc-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* AUTHENTICATION */}
          <div className={`bcc-nav-auth ${isMenuOpen ? 'is-open' : ''}`}>
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="bcc-nav-cta"
                  onClick={closeMenu}
                >
                  My Workspace
                </Link>

                <button
                  type="button"
                  className="bcc-nav-logout"
                  onClick={() => {
                    closeMenu()
                    setShowLogoutModal(true)
                  }}
                  title={`Sign out ${member?.fullName || 'member'}`}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="bcc-nav-login"
                  onClick={closeMenu}
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  className="bcc-nav-cta"
                  onClick={closeMenu}
                >
                  Be a Member
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div
          className="bcc-logout-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeLogoutModal()
            }
          }}
        >
          <section
            className="bcc-logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bcc-logout-title"
            aria-describedby="bcc-logout-description"
          >
            <button
              type="button"
              className="bcc-logout-close"
              onClick={closeLogoutModal}
              disabled={isSigningOut}
              aria-label="Close confirmation"
            >
              ×
            </button>

            <div className="bcc-logout-icon">
              <span>↗</span>
            </div>

            <span className="bcc-logout-kicker">
              MEMBER SESSION
            </span>

            <h2 id="bcc-logout-title">
              Sign out of BCCUC?
            </h2>

            <p id="bcc-logout-description">
              Are you sure you want to end your member session?
              You will need to sign in again to access your workspace.
            </p>

            {logoutError && (
              <p className="bcc-logout-error" role="alert">
                {logoutError}
              </p>
            )}

            <div className="bcc-logout-actions">
              <button
                type="button"
                className="bcc-logout-cancel"
                onClick={closeLogoutModal}
                disabled={isSigningOut}
              >
                Cancel
              </button>

              <button
                type="button"
                className="bcc-logout-confirm"
                onClick={handleLogout}
                disabled={isSigningOut}
              >
                {isSigningOut ? 'Signing out...' : 'Yes, Sign Out'}
              </button>
            </div>

            <span className="bcc-logout-footer">
              BCCUC · MEMBER WORKSPACE
            </span>
          </section>
        </div>
      )}
    </>
  )
}

export default Navbar
