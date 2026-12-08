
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
    <div className="register-page">
      <Navbar />

      <main className="register-main">
        <div className="register-background-glow" />

        <div className="register-container">

          {/* LEFT INTRODUCTION PANEL */}

          <section className="register-intro">

            <span className="register-eyebrow">
              <span className="register-eyebrow-dot" />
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

            {/* MEMBERSHIP BENEFITS */}

            <div className="register-benefits">

              <div className="register-benefit">
                <span className="register-benefit-icon">🏏</span>
                <div>
                  <strong>Competition access</strong>
                  <small>
                    Be part of official BCCUC tournaments
                  </small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="register-benefit-icon">📊</span>
                <div>
                  <strong>Live score management</strong>
                  <small>
                    Approved members can update match scores
                  </small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="register-benefit-icon">🤝</span>
                <div>
                  <strong>Join the community</strong>
                  <small>
                    Become part of the BCCUC cricket network
                  </small>
                </div>
              </div>

            </div>

            {/* BRAND FOOTER */}

            <div className="register-intro-footer">
              <span>UNITY</span>
              <i />
              <span>SPORTSMANSHIP</span>
              <i />
              <span>CRICKET</span>
            </div>

          </section>

          {/* RIGHT REGISTRATION PANEL */}

          <section className="register-form-panel">

            {!submitted ? (

              <>

                <div className="register-form-heading">
                  <span className="register-form-kicker">
                    GET STARTED
                  </span>

                  <h2>Request membership</h2>

                  <p>
                    Enter your name to submit a membership request.
                  </p>
                </div>

                {/* REGISTRATION FORM */}

                <form
                  className="auth-form register-form"
                  onSubmit={handleSubmit}
                >

                  <div className="auth-field register-field">
                    <label htmlFor="registerName">
                      Full name
                    </label>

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

                  {/* ERROR MESSAGE */}

                  {error && (
                    <p className="register-error" role="alert">
                      {error}
                    </p>
                  )}

                  {/* SUBMIT BUTTON */}

                  <button
                    className="auth-submit register-submit"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Request'}
                    {!isSubmitting && <span>→</span>}
                  </button>

                  {/* LOGIN LINK */}

                  <p className="register-switch">
                    Already approved?{' '}
                    <Link to="/login">Sign in</Link>
                  </p>

                </form>

              </>

            ) : (

              /* SUCCESS SCREEN */

              <div className="auth-success register-success">

                <div className="auth-success-icon register-success-icon">
                  ✓
                </div>

                <span className="auth-form-kicker register-form-kicker">
                  REQUEST RECEIVED
                </span>

                <h2>
                  Thank you, {name.trim()}!
                </h2>

                <p>
                  Your membership request has been successfully submitted
                  to BCCUC. An administrator will review your application.
                  Once approved, you will receive your login name and
                  password.
                </p>

                {/* PENDING APPROVAL CARD */}

                <div className="register-pending-card">

                  <span>MEMBERSHIP STATUS</span>

                  <strong>
                    <i />
                    Pending Approval
                  </strong>

                  <small>{name.trim()}</small>

                </div>

                {/* LOGIN BUTTON */}

                <Link
                  to="/login"
                  className="auth-submit auth-submit-link register-submit-link"
                >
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