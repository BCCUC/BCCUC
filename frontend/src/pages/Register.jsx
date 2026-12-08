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
                  className="register-form"
                  onSubmit={handleSubmit}
                >

                  <div className="register-field">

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
                    className="register-submit"
                    type="submit"
                  >
                    Submit Request
                    <span>→</span>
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

              <div className="register-success">

                <div className="register-success-icon">
                  ✓
                </div>

                <span className="register-form-kicker">
                  REQUEST RECEIVED
                </span>

                <h2>
                  Thank you, {name.trim()}!
                </h2>

                <p>
                  Your membership request is ready for administrator
                  review. Once approved, the administrator will provide
                  you with a password to sign in.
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

                {/* PREVIEW NOTICE */}

                <p className="register-demo-note">
                  This is a frontend preview. Your request has not yet
                  been sent to the BCCUC server.
                </p>

                {/* LOGIN BUTTON */}

                <Link
                  to="/login"
                  className="register-submit register-submit-link"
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
