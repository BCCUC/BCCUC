import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './Register.css'

function Register() {
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!name.trim()) {
      setError('Please enter your name.')
      return
    }

    setSubmitted(true)
    setError('')
  }

  return (
    <div className="auth-page">
      <Navbar />

      <main className="auth-main">
        <div className="auth-background-glow" />

        <div className="auth-container register-container">
          <section className="auth-intro">
            <span className="auth-eyebrow">
              <span className="auth-eyebrow-dot" />
              BCCUC MEMBERSHIP
            </span>

            <h1>
              Be part of
              <br />
              <span>the game.</span>
            </h1>

            <p>
              Join the BCCUC cricket community and become part of the
              competitions, teams and moments that bring us together.
            </p>

            <div className="auth-benefits">
              <div className="auth-benefit">
                <span className="auth-benefit-icon">🏏</span>
                <div>
                  <strong>Competition access</strong>
                  <small>Be part of official BCCUC tournaments</small>
                </div>
              </div>

              <div className="auth-benefit">
                <span className="auth-benefit-icon">📊</span>
                <div>
                  <strong>Live score management</strong>
                  <small>Approved members can update match scores</small>
                </div>
              </div>

              <div className="auth-benefit">
                <span className="auth-benefit-icon">🤝</span>
                <div>
                  <strong>Join the community</strong>
                  <small>Become part of the BCCUC cricket network</small>
                </div>
              </div>
            </div>

            <div className="auth-intro-footer">
              <span>UNITY</span>
              <i />
              <span>SPORTSMANSHIP</span>
              <i />
              <span>CRICKET</span>
            </div>
          </section>

          <section className="auth-form-panel">
            {!submitted ? (
              <>
                <div className="auth-form-heading">
                  <span className="auth-form-kicker">GET STARTED</span>
                  <h2>Request membership</h2>
                  <p>
                    Enter your name to submit a membership request.
                  </p>
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                  <div className="auth-field">
                    <label htmlFor="registerName">Full name</label>
                    <input
                      id="registerName"
                      name="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value)
                        setError('')
                      }}
                      autoComplete="name"
                      required
                    />
                  </div>

                  {error && (
                    <p className="auth-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button className="auth-submit" type="submit">
                    Submit Request
                    <span>→</span>
                  </button>

                  <p className="auth-switch">
                    Already approved? <Link to="/login">Sign in</Link>
                  </p>
                </form>
              </>
            ) : (
              <div className="auth-success">
                <div className="auth-success-icon">✓</div>
                <span className="auth-form-kicker">REQUEST RECEIVED</span>
                <h2>Thank you, {name.trim()}!</h2>
                <p>
                  Your membership request is ready for administrator
                  review. Once approved, the administrator will provide
                  you with a password to sign in.
                </p>

                <div className="auth-pending-card">
                  <span>MEMBERSHIP STATUS</span>
                  <strong>
                    <i />
                    Pending Approval
                  </strong>
                  <small>{name.trim()}</small>
                </div>

                <p className="auth-demo-note">
                  This is a frontend preview. Your request has not yet
                  been sent to the BCCUC server.
                </p>

                <Link to="/login" className="auth-submit auth-submit-link">
                  Go to Login
                  <span>→</span>
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Register