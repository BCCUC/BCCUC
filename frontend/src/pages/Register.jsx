import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { apiRequest } from '../services/api'
import './Register.css'

function Register() {
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    const fullName = name.trim()

    if (fullName.length < 2 || fullName.length > 150) {
      setError('Please enter a name between 2 and 150 characters.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName }),
      })

      setName(fullName)
      setSubmitted(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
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
                      minLength={2}
                      maxLength={150}
                      required
                    />
                  </div>

                  {error && (
                    <p className="auth-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    className="auth-submit"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Request'}
                    {!isSubmitting && <span>→</span>}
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
                <h2>Thank you, {name}!</h2>

                <p>
                  Your membership request has been successfully submitted
                  to BCCUC. An administrator will review your application.
                  Once approved, you will receive your login name and
                  password.
                </p>

                <div className="auth-pending-card">
                  <span>MEMBERSHIP STATUS</span>
                  <strong>
                    <i />
                    Pending Approval
                  </strong>
                  <small>{name}</small>
                </div>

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