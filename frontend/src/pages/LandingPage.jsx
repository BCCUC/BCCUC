import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './LandingPage.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const INSTAGRAM_LINK = 'https://www.instagram.com/unity_complex_premier_league/'

// Add your extra poster here later, e.g. '/poster4.png'.
// While this is empty, the section is simply not shown to visitors.
const FEATURED_POSTER = ''

const SLIDE_DURATION_MS = 8000
const SWIPE_THRESHOLD_PX = 50

const POSTERS = [
  {
    image: '/poster1.png',
    title: 'UCPL Season 2',
    subtitle: 'The league returns',
  },
  {
    image: '/poster2.png',
    title: 'BCCUC',
    subtitle: 'Cricket. Community. Unity.',
  },
  {
    image: '/poster3.png',
    title: 'Rise to glory',
    subtitle: 'Just a matter of time',
  },
]

const HIGHLIGHTS = [
  {
    title: 'Every performance has a story.',
    description:
      'Browse player profiles and statistics.',
    link: '/player-stats',
    linkText: 'Explore player stats',
    image: '/poster2.png',
  },
  {
    title: 'Records are made to be challenged.',
    description:
      'Top run scorers, wicket takers and teams.',
    link: '/rankings',
    linkText: 'View rankings',
    image: '/poster3.png',
  },
  {
    title: 'Stay close to every match.',
    description:
      'Follow scores and updates as they happen.',
    link: '/live-scores',
    linkText: 'Open match centre',
    image: '/poster1.png',
  },
]

/* ---------- Small icons ---------- */

function BallIcon({ size = 24 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7.5 3.5c3 3.2 3 13.8 0 17" strokeDasharray="1.6 2.2" />
      <path d="M16.5 3.5c-3 3.2-3 13.8 0 17" strokeDasharray="1.6 2.2" />
    </svg>
  )
}

function Chevron({ direction }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  )
}

/* ---------- Match centre bar ---------- */

function MatchBar() {
  return (
    <section className="lp-matchbar" aria-label="Match centre">
      <Link to="/live-scores" className="lp-matchbar-link">
        <span className="lp-matchbar-icon">
          <BallIcon size={22} />
        </span>
        <span className="lp-matchbar-text">
          <strong>Match centre</strong>
        </span>
        <span className="lp-matchbar-cta">
          Live scores <span aria-hidden="true">↗</span>
        </span>
      </Link>
    </section>
  )
}

/* ---------- Hero carousel ---------- */

function Hero() {
  const [current, setCurrent] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const touchStartX = useRef(null)

  const total = POSTERS.length
  const autoplay = !reduceMotion
  const paused = hovered || userPaused

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReduceMotion(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const goNext = () => setCurrent((value) => (value + 1) % total)
  const goPrev = () => setCurrent((value) => (value - 1 + total) % total)

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') goPrev()
    if (event.key === 'ArrowRight') goNext()
  }

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX
  }

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return
    const delta = event.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return
    if (delta < 0) goNext()
    else goPrev()
  }

  return (
    <section
      className={`lp-hero ${paused ? 'is-paused' : ''}`}
      id="home"
      aria-roledescription="carousel"
      aria-label="Featured posters"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <h1 className="lp-sr-only">BCCUC — Unity Complex Premier League</h1>

      <div className="lp-hero-stage">
        <div
          className="lp-hero-track"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {POSTERS.map((poster, index) => {
            const isActive = index === current
            return (
              <div
                className="lp-hero-slide"
                key={poster.image}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${total}`}
                aria-hidden={!isActive}
              >
                <img
                  className="lp-hero-image"
                  src={poster.image}
                  alt=""
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
                <div className="lp-hero-shade" />
                <div className="lp-hero-caption">
                  <span className="lp-seam" aria-hidden="true" />
                  <p className="lp-hero-title">{poster.title}</p>
                  <p className="lp-hero-subtitle">{poster.subtitle}</p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="lp-hero-controls">
          <div className="lp-hero-segments">
            {POSTERS.map((poster, index) => (
              <button
                type="button"
                key={poster.image}
                className="lp-hero-seg"
                onClick={() => setCurrent(index)}
                aria-label={`Show poster ${index + 1}: ${poster.title}`}
                aria-current={current === index ? 'true' : undefined}
              >
                {current === index && (
                  <span
                    className={`lp-hero-seg-fill ${autoplay ? '' : 'is-static'}`}
                    style={{ animationDuration: `${SLIDE_DURATION_MS}ms` }}
                    onAnimationEnd={autoplay ? goNext : undefined}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="lp-hero-buttons">
            {autoplay && (
              <button
                type="button"
                className="lp-hero-ctrl"
                onClick={() => setUserPaused((value) => !value)}
                aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
              >
                {userPaused ? (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
                  </svg>
                )}
              </button>
            )}
            <button
              type="button"
              className="lp-hero-ctrl"
              onClick={goPrev}
              aria-label="Previous poster"
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              className="lp-hero-ctrl"
              onClick={goNext}
              aria-label="Next poster"
            >
              <Chevron direction="right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Highlights ---------- */

function Highlights() {
  return (
    <section className="lp-highlights" aria-labelledby="lp-highlights-title">
      <div className="lp-container">
        <header className="lp-section-head">
          <div>
            <span className="lp-seam" aria-hidden="true" />
            <h2 id="lp-highlights-title">The game, beyond the boundary.</h2>
          </div>
        </header>

        <div className="lp-bento">
          {HIGHLIGHTS.map((item, index) => (
            <article
              className={`lp-tile ${index === 0 ? 'lp-tile-large' : ''}`}
              key={item.link}
            >
              <Link to={item.link} className="lp-tile-link">
                <img className="lp-tile-image" src={item.image} alt="" loading="lazy" />
                <span className="lp-tile-shade" />
                <span className="lp-tile-body">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <span className="lp-tile-cta">
                    {item.linkText} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Optional extra poster ---------- */

function FeaturedPoster() {
  if (!FEATURED_POSTER) return null

  return (
    <section className="lp-featured" aria-label="More BCCUC highlights">
      <div className="lp-container">
        <img
          className="lp-featured-image"
          src={FEATURED_POSTER}
          alt="BCCUC featured poster"
          loading="lazy"
        />
      </div>
    </section>
  )
}

/* ---------- Instagram ---------- */

function Social() {
  return (
    <section className="lp-social">
      <a
        href={INSTAGRAM_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="lp-social-strip"
        aria-label="Follow Unity Complex Premier League on Instagram (opens in a new tab)"
      >
        <span className="lp-social-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span className="lp-social-text">Follow us on Instagram</span>
        <span className="lp-social-cta">
          Follow <span aria-hidden="true">↗</span>
        </span>
      </a>
    </section>
  )
}

/* ---------- Membership ---------- */

function Membership() {
  return (
    <section className="lp-join" id="membership">
      <div className="lp-container lp-join-inner">
        <div className="lp-join-copy">
          <h2>Be part of the game.</h2>
          <p>
            Create your account to join the BCCUC community. New registrations
            are activated after administrator approval.
          </p>
        </div>
        <div className="lp-join-actions">
          <Link to="/register" className="lp-btn lp-btn-white">
            Become a member
          </Link>
          <Link to="/login" className="lp-btn lp-btn-outline">
            Sign in
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ---------- Page ---------- */

function LandingPage() {
  return (
    <div className="lp">
      <Navbar />
      <main className="lp-main">
        <MatchBar />
        <Hero />
        <Social />
        <div className="lp-lower">
          <Highlights />
          <FeaturedPoster />
        </div>
        <Membership />
      </main>
      <Footer />
    </div>
  )
}

export default LandingPage
