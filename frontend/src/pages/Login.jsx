import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useAuth } from '../context/useAuth'
import './Login.css'

function Login() {
  const [form, setForm] = useState({
    loginName: '',
    password: '',
  })

  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))

    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setIsSubmitting(true)

    try {
      await login(form.loginName.trim(), form.password)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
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
            Sign in using your login name and the password provided by the
            BCCUC administrator.
          </p>

          <form className="auth-form login-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="loginName">Login name</label>
              <input
                id="loginName"
                name="loginName"
                type="text"
                placeholder="Enter your assigned login name"
                value={form.loginName}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="loginPassword">Password</label>

              <div style={{ position: 'relative' }}>
                <input
                  id="loginPassword"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                  style={{ paddingRight: '85px' }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: '#52617a',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '6px',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {message && (
              <p className="login-message" role="alert">
                {message}
              </p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
              {!isSubmitting && <span>→</span>}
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