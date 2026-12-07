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
    <div className="auth-page login-page">
      <Navbar />

      <main className="auth-main login-main">
        <div className="auth-background-glow" />

        <div className="login-container">
          <div className="login-brand-mark">
            <img src="/bccuc-logo.png" alt="BCCUC" />
          </div>

          <span className="auth-form-kicker">WELCOME BACK</span>
          <h1>Member sign in</h1>
          <p className="login-description">
            Sign in using your name and the password provided by the
            BCCUC administrator.
          </p>

          <form className="auth-form login-form" onSubmit={handleSubmit}>
            <div className="auth-field">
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

            <div className="auth-field">
              <label htmlFor="loginPassword">Password</label>
              <input
                id="loginPassword"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />
            </div>

            {message && (
              <p className="login-message" role="status">
                {message}
              </p>
            )}

            <button className="auth-submit" type="submit">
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