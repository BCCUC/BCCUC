
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './Login.css'

function Login() {
  const [form, setForm] = useState({
    name: '',
    password: '',
  })

  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setMessage('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    setMessage(
      'Login is not connected yet. Once backend authentication is implemented, approved members will be able to sign in using their name and administrator-provided password.'
    )
  }

  return (
    <div className="login-page">
      <Navbar />

      <main className="login-main">
        <div className="login-background-glow" />

        <div className="login-container">

          <div className="login-brand-mark">
            <img src="/bccuc-logo.png" alt="BCCUC" />
          </div>

          <span className="login-kicker">WELCOME BACK</span>

          <h1>Member sign in</h1>

          <p className="login-description">
            Sign in using your name and the password provided by the
            BCCUC administrator.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>

            {/* NAME FIELD */}
            <div className="login-field">
              <label htmlFor="loginName">Your name</label>

              <input
                id="loginName"
                name="name"
                type="text"
                placeholder="Enter your registered name"
                value={form.name}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>

            {/* PASSWORD FIELD */}
            <div className="login-field">
              <label htmlFor="loginPassword">Password</label>

              <div className="login-password-wrapper">
                <input
                  id="loginPassword"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((current) => !current)
                  }
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 7 9 7a15 15 0 01-3.1 3.8" />
                      <path d="M6.2 6.2C4.2 7.6 3 10 3 12c0 0 4 7 9 7 1.2 0 2.3-.3 3.3-.8" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* MESSAGE */}
            {message && (
              <p className="login-message" role="status">
                {message}
              </p>
            )}

            {/* SIGN IN */}
            <button className="login-submit" type="submit">
              Sign In
              <span>→</span>
            </button>

          </form>

          <div className="login-divider">
            <span />
            <small>NOT A MEMBER YET?</small>
            <span />
          </div>

          <Link to="/register" className="login-register-link">
            Request Membership
            <span>→</span>
          </Link>

          <p className="login-public-note">
            Player statistics and live scores are available to everyone
            without signing in.
          </p>

          <Link to="/" className="login-home-link">
            ← Back to homepage
          </Link>

        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Login
