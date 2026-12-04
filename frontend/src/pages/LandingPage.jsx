
import { useEffect } from 'react'
import './LandingPage.css'

const features = [
  {
    number: '01',
    title: 'Player Statistics',
    description:
      'Explore player profiles, batting records, bowling figures and career performances.',
    icon: '🏏',
    link: '#statistics',
  },
  {
    number: '02',
    title: 'Live Score Updates',
    description:
      'Follow every run, wicket, over and match update in real time.',
    icon: '📊',
    link: '#live',
  },
  {
    number: '03',
    title: 'Tournament Management',
    description:
      'Stay updated with tournaments, teams, fixtures and match results.',
    icon: '🏆',
    link: '#tournaments',
  },
]

function LandingPage() {
  useEffect(() => {
    const elements = document.querySelectorAll('.scroll-reveal')

    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => {
        element.classList.add('is-visible')
      })
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    )

    elements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [])

  return (
    <div className="landing-page">

      {/* NAVBAR */}
      <header className="landing-navbar">

        <a href="#home" className="landing-brand">
          <span className="landing-brand-icon">B</span>
          <span>
            BCCUC<span className="landing-brand-dot">.</span>
          </span>
        </a>

        <nav className="landing-nav-links">
          <a href="#home">Home</a>
          <a href="#statistics">Player Stats</a>
          <a href="#live">Live Scores</a>
          <a href="#tournaments">Tournaments</a>
        </nav>

        <a href="/register" className="landing-nav-button">
          Be a Member <span>↗</span>
        </a>

      </header>

      <main>

        {/* HERO SECTION */}
        <section className="landing-hero" id="home">

          <div className="landing-hero-content">

            <div className="landing-eyebrow">
              <span className="landing-eyebrow-line" />
              THE HOME OF CRICKET
            </div>

            <h1>
              Every Run.
              <br />
              Every <span>Moment.</span>
              <br />
              Every Victory.
            </h1>

            <p>
              Your cricket community, connected.
              Track player performances, follow live matches
              and experience tournaments like never before.
            </p>

            <div className="landing-hero-actions">

              <a href="#live" className="landing-primary-button">
                Explore Live Scores <span>→</span>
              </a>

              <a href="#statistics" className="landing-secondary-button">
                Player Statistics
              </a>

            </div>

            <div className="landing-hero-note">
              <span className="landing-note-dot" />
              ONE PLATFORM. EVERY CRICKET MOMENT.
            </div>

          </div>

          <div className="landing-hero-visual">

            <div className="landing-hero-image-overlay" />

            <div className="landing-hero-card">

              <span className="landing-hero-card-label">
                YOUR GAME. YOUR RECORD.
              </span>

              <h3>
                Built for
                <br />
                the love of cricket.
              </h3>

              <span className="landing-hero-card-icon">🏏</span>

            </div>

            <span className="landing-hero-index">
              BCCUC / 001
            </span>

          </div>

          <div className="landing-hero-bottom">
            <span>SCROLL TO EXPLORE</span>
            <span>↓</span>
          </div>

        </section>

        {/* FEATURES SECTION */}
        <section className="landing-overview" id="statistics">

          <div className="landing-section-heading scroll-reveal">

            <div>
              <span className="landing-section-label">
                THE PLATFORM
              </span>

              <h2>
                Cricket, <span>simplified.</span>
              </h2>
            </div>

            <p>
              Everything you need to follow the game,
              all in one place.
            </p>

          </div>

          <div className="landing-feature-grid">

            {features.map((feature, index) => (

              <a
                href={feature.link}
                className={`landing-feature-card scroll-reveal delay-${index + 1}`}
                key={feature.number}
              >

                <div className="landing-feature-top">

                  <span>{feature.number}</span>

                  <span className="landing-feature-icon">
                    {feature.icon}
                  </span>

                </div>

                <h3>{feature.title}</h3>

                <p>{feature.description}</p>

                <span className="landing-feature-arrow">↗</span>

              </a>

            ))}

          </div>

        </section>

        {/* LIVE SCORES SECTION */}
        <section className="landing-live-section" id="live">

          <div className="landing-section-heading scroll-reveal">

            <div>
              <span className="landing-section-label">
                MATCH CENTRE
              </span>

              <h2>
                Follow the <span>action.</span>
              </h2>
            </div>

            <span className="landing-live-status">
              <span className="landing-note-dot" />
              LIVE SCORE CENTRE
            </span>

          </div>

          <div className="landing-empty-match scroll-reveal">

            <div className="landing-empty-icon">🏏</div>

            <h3>No live matches right now</h3>

            <p>
              When a tournament match begins, its live score
              and ball-by-ball updates will appear here.
            </p>

            <span className="landing-coming-soon">
              LIVE UPDATES COMING SOON
            </span>

          </div>

          <div className="landing-view-all">
            <a href="/live-scores">
              View All Matches <span>→</span>
            </a>
          </div>

        </section>

        {/* TOURNAMENT SECTION */}
        <section className="landing-tournament-section" id="tournaments">

          <div className="landing-tournament-content scroll-reveal">

            <span className="landing-section-label">
              BE PART OF THE GAME
            </span>

            <h2>
              More than a game.
              <br />
              It's a <span>community.</span>
            </h2>

            <p>
              Join BCCUC and become part of the cricket community.
              Access member features and participate in tournament
              score management.
            </p>

            <a href="/register" className="landing-primary-button">
              Become a Member <span>→</span>
            </a>

          </div>

          <div className="landing-tournament-decoration scroll-reveal">

            <span>🏆</span>

            <div>PLAY. PERFORM. PROGRESS.</div>

          </div>

        </section>

        {/* MEMBERSHIP SECTION */}
        <section className="landing-membership-section scroll-reveal" id="membership">

          <span className="landing-section-label">
            JOIN THE COMMUNITY
          </span>

          <h2>
            Ready to be a <span>member?</span>
          </h2>

          <p>
            Register your account and get access to the BCCUC
            member platform. Accounts are activated after
            administrator approval.
          </p>

          <a href="/register" className="landing-primary-button">
            Member Registration <span>→</span>
          </a>

          <div className="landing-login-link">
            Already a member? <a href="/login">Login here</a>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="landing-footer">

        <a href="#home" className="landing-brand">
          <span className="landing-brand-icon">B</span>
          <span>
            BCCUC<span className="landing-brand-dot">.</span>
          </span>
        </a>

        <p>Cricket. Statistics. Competition.</p>

        <span>
          © {new Date().getFullYear()} BCCUC. All rights reserved.
        </span>

      </footer>

    </div>
  )
}

export default LandingPage
