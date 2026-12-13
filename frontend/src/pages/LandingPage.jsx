
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './LandingPage.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

/* =====================================
   HOMEPAGE CONTENT
===================================== */

const HOME_CONTENT = {
  heroes: {
    eyebrow: 'MORE THAN A GAME',
    title: 'The heroes make the moments.',
    description:
      'Celebrate the players, performances and unforgettable moments that make our cricket community special.',
  },

  tournament: {
    eyebrow: 'CURRENT TOURNAMENT',
    title: 'The competition is on.',
    name: 'UCPL — Upcoming Season',
    description:
      'Follow the tournament journey, keep up with every match and catch all the action as it unfolds.',
    status: 'Tournament updates',
    buttonText: 'View live scores',
    buttonLink: '/live-scores',
  },

  membership: {
    title: 'Be part of the game.',
    description:
      'Join the BCCUC community, create your account and become part of the action. New registrations are activated after administrator approval.',
    signInText: 'Sign in',
    signInLink: '/login',
    joinText: 'Become a member',
    joinLink: '/register',
  },
}

/* =====================================
   INSTAGRAM LINK
   CHANGE THIS TO YOUR INSTAGRAM URL
===================================== */

const INSTAGRAM_LINK = 'https://www.instagram.com/unity_complex_premiere_league/'

/* =====================================
   POSTER SLIDES
===================================== */

const POSTERS = [
  {
    image: '/poster1.png',
    title: 'UCPL SEASON 2',
    subtitle: 'THE LEAGUE RETURNS',
    position: 'center',
  },
  {
    image: '/poster2.png',
    title: 'Website for',
    subtitle: 'cricket made easy',
    position: 'center',
  },
  {
    image: '/poster3.png',
    title: 'RISE TO GLORY',
    subtitle: 'just a matter of time',
    position: 'center',
  },
]

/* =====================================
   TEAM DATA
===================================== */

const TEAMS = [
  { name: 'Team One', short: 'T1', logo: '', color: '#b3262d' },
  { name: 'Team Two', short: 'T2', logo: '', color: '#1e4775' },
  { name: 'Team Three', short: 'T3', logo: '', color: '#24734d' },
  { name: 'Team Four', short: 'T4', logo: '', color: '#69439a' },
  { name: 'Team Five', short: 'T5', logo: '', color: '#bd7626' },
  { name: 'Team Six', short: 'T6', logo: '', color: '#267c89' },
  { name: 'Team Seven', short: 'T7', logo: '', color: '#39465d' },
  { name: 'Team Eight', short: 'T8', logo: '', color: '#9b3d68' },
]

/* =====================================
   INSTAGRAM ICON
===================================== */

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="30"
      height="30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

/* =====================================
   AUTOMATIC POSTER CAROUSEL
===================================== */

function PosterCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (reduceMotion) return

    const timer = setInterval(() => {
      setCurrentSlide((previous) => (previous + 1) % POSTERS.length)
    }, 9000)

    return () => clearInterval(timer)
  }, [])

  return (
    <section
      className="lp-poster-section lp-reveal"
      id="home"
      aria-label="Featured cricket posters"
    >
      <div className="lp-poster">
        <div
          className="lp-poster-track"
          style={{
            transform: `translateX(-${currentSlide * 100}%)`,
          }}
        >
          {POSTERS.map((poster, index) => (
            <div className="lp-poster-slide" key={poster.image}>
              <img
                className="lp-poster-image"
                src={poster.image}
                alt={poster.title}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                style={{ objectPosition: poster.position }}
              />

              <div className="lp-poster-overlay" />

              <div className="lp-poster-caption">
                <span className="lp-poster-caption-line" />

                <div>
                  <h2>{poster.title}</h2>
                  <p>{poster.subtitle}</p>
                </div>
              </div>

              <span className="lp-poster-number">
                0{index + 1} / 0{POSTERS.length}
              </span>
            </div>
          ))}
        </div>

        <div className="lp-poster-dots">
          {POSTERS.map((poster, index) => (
            <button
              type="button"
              key={poster.image}
              className={`lp-poster-dot ${
                currentSlide === index ? 'active' : ''
              }`}
              onClick={() => setCurrentSlide(index)}
              aria-label={`Show poster ${index + 1}`}
              aria-current={currentSlide === index ? 'true' : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

/* =====================================
   INSTAGRAM FOLLOW STRIP
===================================== */

function InstagramStrip() {
  return (
    <section className="lp-instagram-section">
      <a
        href={"https://www.instagram.com/unity_complex_premiere_league/"}
        target="_blank"
        rel="noopener noreferrer"
        className="lp-instagram-strip"
        aria-label="Follow BCCUC on Instagram"
      >
        <div className="lp-instagram-icon">
          <InstagramIcon />
        </div>

        <div className="lp-instagram-content">
          <span className="lp-instagram-eyebrow">
            STAY CONNECTED
          </span>

          <h3>FOLLOW US ON INSTAGRAM</h3>

          <p>
            Match updates, team reveals and exclusive moments.
          </p>
        </div>

        <div className="lp-instagram-action">
          FOLLOW NOW
          <span>↗</span>
        </div>
      </a>
    </section>
  )
}

/* =====================================
   ANIMATED CRICKET ILLUSTRATION
===================================== */

function CricketAnimation() {
  return (
    <div className="lp-hero-visual" aria-label="Cricket field animation">
      <div className="lp-visual-glow" />

      <svg
        className="lp-cricket-field"
        viewBox="0 0 400 420"
        role="img"
        aria-label="Cricket ground illustration"
      >
        <defs>
          <linearGradient id="lpGrass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#347b50" />
            <stop offset="100%" stopColor="#174a35" />
          </linearGradient>

          <linearGradient id="lpPitch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e4c994" />
            <stop offset="100%" stopColor="#b9945c" />
          </linearGradient>
        </defs>

        <rect
          x="8"
          y="8"
          width="384"
          height="404"
          rx="28"
          fill="url(#lpGrass)"
        />

        <path
          d="M35 210 C35 95 112 28 200 28 S365 95 365 210 S288 392 200 392 S35 325 35 210Z"
          fill="none"
          stroke="#fff"
          strokeOpacity=".45"
          strokeWidth="2"
          strokeDasharray="5 9"
        />

        <path
          d="M166 45 H234 L251 375 H149Z"
          fill="url(#lpPitch)"
        />

        <path
          d="M155 85 H245 M145 335 H255"
          stroke="#fff"
          strokeWidth="3"
        />

        <path
          d="M184 72 V97 M200 72 V97 M216 72 V97 M184 323 V348 M200 323 V348 M216 323 V348"
          stroke="#17243a"
          strokeWidth="4"
          strokeLinecap="round"
        />

        <path
          d="M200 95 Q275 170 315 300"
          fill="none"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth="3"
          strokeDasharray="6 10"
        />

        <path
          d="M200 95 Q275 170 315 300"
          fill="none"
          stroke="#e64a50"
          strokeWidth="3"
          strokeDasharray="3 11"
        />

        <circle className="lp-flying-ball" r="10" />
      </svg>

      <span className="lp-floating-tag lp-floating-tag-top">
        BOUNDARY <b>6</b>
      </span>

      <span className="lp-floating-tag lp-floating-tag-bottom">
        GAME ON <b>●</b>
      </span>
    </div>
  )
}

/* =====================================
   TEAM CARD
===================================== */

function TeamCard({ team, index }) {
  return (
    <article
      className="lp-team-card lp-reveal"
      style={{
        '--team-color': team.color,
        '--reveal-delay': `${index * 70}ms`,
      }}
    >
      <div className="lp-team-mark">
        {team.logo ? (
          <img
            src={team.logo}
            alt={`${team.name} logo`}
            loading="lazy"
          />
        ) : (
          <span>{team.short}</span>
        )}
      </div>

      <div className="lp-team-info">
        <span className="lp-team-number">
          TEAM {String(index + 1).padStart(2, '0')}
        </span>

        <h3>{team.name}</h3>
        <p>Team details coming soon</p>
      </div>

      <span className="lp-team-arrow">↗</span>
    </article>
  )
}

/* =====================================
   MAIN LANDING PAGE
===================================== */

function LandingPage() {
  const { heroes, tournament, membership } = HOME_CONTENT
  const pageRef = useRef(null)

  useEffect(() => {
    const page = pageRef.current

    if (!page) return

    const elements = page.querySelectorAll('.lp-reveal')

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element) => {
        element.classList.add('is-visible')
      })

      return
    }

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
        rootMargin: '0px 0px -35px 0px',
      }
    )

    elements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [])

  return (
    <div className="lp" ref={pageRef}>
      <Navbar />

      <main className="lp-main">

        {/* 01 — POSTER CAROUSEL */}
        <PosterCarousel />

        {/* 02 — INSTAGRAM FOLLOW STRIP */}
        <InstagramStrip />

        {/* 03 — HEROES */}
        <section className="lp-heroes-section" id="heroes">
          <div className="lp-section-container lp-heroes-grid">
            <div className="lp-heroes-copy lp-reveal">
              <span className="lp-eyebrow">
                <span className="lp-eyebrow-line" />
                {heroes.eyebrow}
              </span>

              <h2>{heroes.title}</h2>
              <p>{heroes.description}</p>

              <Link to="/player-stats" className="lp-text-link">
                Discover player statistics
                <span>↗</span>
              </Link>
            </div>

            <div className="lp-reveal lp-reveal-right">
              <CricketAnimation />
            </div>
          </div>
        </section>

        {/* 04 — TOURNAMENT */}
        <section className="lp-tournament-section" id="tournament">
          <div className="lp-section-container lp-tournament-grid">
            <div className="lp-tournament-copy lp-reveal">
              <span className="lp-eyebrow lp-eyebrow-light">
                <span className="lp-eyebrow-line" />
                {tournament.eyebrow}
              </span>

              <span className="lp-tournament-status">
                <i />
                {tournament.status}
              </span>

              <h2>{tournament.title}</h2>
              <h3>{tournament.name}</h3>
              <p>{tournament.description}</p>

              <Link
                to={tournament.buttonLink}
                className="lp-button lp-button-red"
              >
                {tournament.buttonText}
                <span>↗</span>
              </Link>
            </div>

            <div className="lp-tournament-art lp-reveal lp-reveal-right">
              <div className="lp-tournament-orbit lp-orbit-one" />
              <div className="lp-tournament-orbit lp-orbit-two" />

              <div className="lp-tournament-monogram">
                UCPL
              </div>

              <span className="lp-tournament-season">
                THE NEXT CHAPTER
              </span>
            </div>
          </div>
        </section>

        {/* 05 — TEAMS */}
        <section className="lp-teams-section" id="teams">
          <div className="lp-section-container">
            <div className="lp-section-heading lp-reveal">
              <div>
                <span className="lp-eyebrow">
                  <span className="lp-eyebrow-line" />
                  THE LINE-UP
                </span>

                <h2>Eight teams. One community.</h2>
              </div>

              <p>
                Meet the teams that bring the competition to life.
                Team names and logos can be added here.
              </p>
            </div>

            <div className="lp-teams-grid">
              {TEAMS.map((team, index) => (
                <TeamCard
                  key={team.short}
                  team={team}
                  index={index}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 06 — MEMBERSHIP */}
        <section className="lp-membership-section" id="membership">
          <div className="lp-section-container lp-membership-inner">
            <div className="lp-membership-copy lp-reveal">
              <span className="lp-eyebrow lp-eyebrow-light">
                YOUR CLUB. YOUR GAME.
              </span>

              <h2>{membership.title}</h2>
              <p>{membership.description}</p>
            </div>

            <div className="lp-membership-actions lp-reveal lp-reveal-right">
              <Link
                to={membership.signInLink}
                className="lp-button lp-button-white"
              >
                {membership.signInText}
                <span>→</span>
              </Link>

              <Link
                to={membership.joinLink}
                className="lp-button lp-button-outline"
              >
                {membership.joinText}
                <span>↗</span>
              </Link>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}

export default LandingPage
