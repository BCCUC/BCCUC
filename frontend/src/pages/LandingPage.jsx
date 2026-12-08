import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import './LandingPage.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const players = {
  batting: [
    {
      name: 'A. Perera',
      role: 'Opening batter',
      main: 1248,
      label: 'Runs',
      bars: [
        ['Average', 48.2, 60],
        ['Strike rate', 136, 180],
        ['Fifties', 9, 12],
      ],
    },
    {
      name: 'R. Khan',
      role: 'Middle order',
      main: 934,
      label: 'Runs',
      bars: [
        ['Average', 39.1, 60],
        ['Strike rate', 151, 180],
        ['Fifties', 6, 12],
      ],
    },
    {
      name: 'S. Mehta',
      role: 'All-rounder',
      main: 612,
      label: 'Runs',
      bars: [
        ['Average', 31.4, 60],
        ['Strike rate', 128, 180],
        ['Fifties', 3, 12],
      ],
    },
  ],

  bowling: [
    {
      name: 'D. Fernando',
      role: 'Fast bowler',
      main: 54,
      label: 'Wickets',
      bars: [
        ['Economy', 6.8, 10],
        ['Average', 17.3, 30],
        ['Best figures', 5, 7],
      ],
    },
    {
      name: 'T. Rao',
      role: 'Spinner',
      main: 41,
      label: 'Wickets',
      bars: [
        ['Economy', 5.9, 10],
        ['Average', 19.8, 30],
        ['Best figures', 4, 7],
      ],
    },
    {
      name: 'S. Mehta',
      role: 'All-rounder',
      main: 23,
      label: 'Wickets',
      bars: [
        ['Economy', 7.4, 10],
        ['Average', 24.6, 30],
        ['Best figures', 3, 7],
      ],
    },
  ],
}

const fixtures = [
  {
    a: 'Royal Strikers',
    b: 'City Blazers',
    when: 'Sat, 10:00',
    tag: 'Group A',
  },
  {
    a: 'Harbour XI',
    b: 'Northside CC',
    when: 'Sat, 14:30',
    tag: 'Group B',
  },
  {
    a: 'Royal Strikers',
    b: 'Harbour XI',
    when: 'Sun, 10:00',
    tag: 'Semi-final',
  },
]

const table = [
  ['Royal Strikers', 6, 5, 10],
  ['Harbour XI', 6, 4, 8],
  ['City Blazers', 6, 2, 4],
  ['Northside CC', 6, 1, 2],
]

const balls = ['1', '•', '4', 'W', '2', '6']

function useCountUp(target, start) {
  const [v, setV] = useState(0)

  useEffect(() => {
    if (!start) return

    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (reduce) {
  raf = requestAnimationFrame(() => setV(target))
  return () => cancelAnimationFrame(raf)
}

    let raf
    const t0 = performance.now()

    const tick = (t) => {
      const p = Math.min((t - t0) / 1400, 1)

      setV(
        Math.round(target * (1 - Math.pow(1 - p, 3)))
      )

      if (p < 1) {
        raf = requestAnimationFrame(tick)
      }
    }

    raf = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(raf)
  }, [target, start])

  return v
}

function useInView() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = ref.current

    if (!el || !('IntersectionObserver' in window)) {
      return setSeen(true)
    }

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.3 }
    )

    io.observe(el)

    return () => io.disconnect()
  }, [])

  return [ref, seen]
}

function Stat({ value, suffix = '', label, seen }) {
  const n = useCountUp(value, seen)

  return (
    <div className="lp-stat">
      <strong>
        {n.toLocaleString()}
        {suffix}
      </strong>

      <span>{label}</span>
    </div>
  )
}

function LandingPage() {
  const [mode, setMode] = useState('batting')
  const [idx, setIdx] = useState(0)
  const [statsRef, statsSeen] = useInView()

  const p = players[mode][idx]

  return (
    <div className="lp">
      <Navbar />

      <main>
        {/* HERO */}
        <section className="lp-hero" id="home">
          <div className="lp-glow" aria-hidden="true" />

          <div className="lp-hero-copy">
            <p className="lp-kicker">
              <i />
              Your cricket community, connected
            </p>

            <h1>
              Every ball.
              <br />
              Every run.
              <br />
              <span>Every record.</span>
            </h1>

            <p className="lp-lead">
              Player statistics, live scores and tournament results
              from your club, in one place that never loses a delivery.
            </p>

            <div className="lp-actions">
              <a href="#live" className="lp-btn lp-btn-red">
                See live scores
              </a>

              <Link to="/player-stats" className="lp-btn lp-btn-light">
                Browse player stats
              </Link>
            </div>
          </div>

          <div className="lp-hero-art" aria-hidden="true">
            <svg viewBox="0 0 400 520" className="lp-field">
              <defs>
                <pattern
                  id="lpMow"
                  width="400"
                  height="80"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="400" height="40" fill="#2a7248" />
                  <rect y="40" width="400" height="40" fill="#2f7d4f" />
                </pattern>
              </defs>

              <rect
                width="400"
                height="520"
                rx="26"
                fill="url(#lpMow)"
              />

              <ellipse
                cx="200"
                cy="260"
                rx="170"
                ry="230"
                fill="none"
                stroke="#fff"
                strokeOpacity=".35"
                strokeWidth="2"
                strokeDasharray="4 8"
              />

              <rect
                x="170"
                y="50"
                width="60"
                height="420"
                rx="5"
                fill="#d8b878"
              />

              <path
                d="M165 90h70M165 430h70"
                stroke="#fff"
                strokeWidth="3"
              />

              <path
                d="M188 78v24M200 78v24M212 78v24M188 418v24M200 418v24M212 418v24"
                stroke="#0a1530"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <path
                className="lp-trace lp-trace-1"
                d="M200 96 L200 410"
              />

              <path
                className="lp-trace lp-trace-2"
                d="M200 410 Q 310 300 355 90"
              />

              <circle className="lp-ball-fly" r="9" />
            </svg>

            <span className="lp-chip lp-chip-a">
              SIX <b>6</b>
            </span>

            <span className="lp-chip lp-chip-b">
              Wicket <b>W</b>
            </span>
          </div>
        </section>

        {/* STATS */}
        <section
          className="lp-numbers"
          ref={statsRef}
          aria-label="Club numbers"
        >
          <Stat
            value={1200}
            suffix="+"
            label="Matches scored"
            seen={statsSeen}
          />

          <Stat
            value={340}
            label="Registered players"
            seen={statsSeen}
          />

          <Stat
            value={48}
            label="Tournaments run"
            seen={statsSeen}
          />

          <Stat
            value={26500}
            suffix="+"
            label="Runs recorded"
            seen={statsSeen}
          />
        </section>

        {/* PLAYER STATS */}
        <section className="lp-section" id="statistics">
          <div className="lp-head">
            <h2>Know every player's story.</h2>

            <p>
              Pick a player to see how their season is going.
              Sample data shown.
            </p>
          </div>

          <div className="lp-stats-panel">
            <div className="lp-side">
              <div className="lp-toggle" role="tablist">
                {['batting', 'bowling'].map((m) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    className={mode === m ? 'is-on' : ''}
                    onClick={() => {
                      setMode(m)
                      setIdx(0)
                    }}
                  >
                    {m === 'batting' ? 'Batting' : 'Bowling'}
                  </button>
                ))}
              </div>

              <ul className="lp-players">
                {players[mode].map((pl, i) => (
                  <li key={pl.name}>
                    <button
                      className={i === idx ? 'is-on' : ''}
                      onClick={() => setIdx(i)}
                    >
                      <span className="lp-avatar">
                        {pl.name.split(' ')[1][0]}
                      </span>

                      <span>
                        {pl.name}
                        <small>{pl.role}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lp-detail" key={mode + idx}>
              <div className="lp-big">
                <strong>{p.main.toLocaleString()}</strong>
                <span>{p.label} this season</span>
              </div>

              {p.bars.map(([name, val, max]) => (
                <div className="lp-bar" key={name}>
                  <div>
                    <span>{name}</span>
                    <b>{val}</b>
                  </div>

                  <i>
                    <u
                      style={{
                        width: `${Math.min(100, (val / max) * 100)}%`,
                      }}
                    />
                  </i>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* LIVE */}
        <section className="lp-live" id="live">
          <div className="lp-live-inner">
            <div className="lp-live-copy">
              <span className="lp-pill">
                <i />
                No live match right now
              </span>

              <h2>Follow the match as it happens.</h2>

              <p>
                When a tournament match begins, its score and
                ball-by-ball updates appear here. The card shows
                how it will look.
              </p>

              <Link to="/live-scores" className="lp-btn lp-btn-red">
                View all matches
              </Link>
            </div>

            <div className="lp-board" aria-label="Sample scoreboard">
              <div className="lp-board-head">
                <span>Sample match</span>
                <span>Preview</span>
              </div>

              <div className="lp-board-score">
                <div>
                  <small>Royal Strikers</small>
                  <strong>
                    142<em>/4</em>
                  </strong>
                </div>

                <div className="lp-board-over">
                  <small>Overs</small>
                  <b>14.3</b>
                  <small>Run rate 9.79</small>
                </div>
              </div>

              <div className="lp-over">
                <span>This over</span>

                <div className="lp-balls">
                  {balls.map((b, i) => (
                    <span
                      key={i}
                      className={`lp-ball ${
                        b === 'W' ? 'is-wicket' : ''
                      } ${
                        b === '4' || b === '6'
                          ? 'is-boundary'
                          : ''
                      }`}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TOURNAMENTS */}
        <section className="lp-section" id="tournaments">
          <div className="lp-head">
            <h2>Tournaments, fixtures and tables.</h2>

            <p>
              Members help run every event by entering and managing scores.
            </p>
          </div>

          <div className="lp-tour">
            <div className="lp-fixtures">
              <h3>Upcoming fixtures</h3>

              {fixtures.map((f) => (
                <div className="lp-fixture" key={f.a + f.b}>
                  <div>
                    <b>{f.a}</b>
                    <span>vs</span>
                    <b>{f.b}</b>
                  </div>

                  <small>
                    {f.when} · {f.tag}
                  </small>
                </div>
              ))}
            </div>

            <div className="lp-standings">
              <h3>Points table</h3>

              <table>
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>P</th>
                    <th>W</th>
                    <th>Pts</th>
                  </tr>
                </thead>

                <tbody>
                  {table.map((r, i) => (
                    <tr
                      key={r[0]}
                      className={i === 0 ? 'is-top' : ''}
                    >
                      <td>{r[0]}</td>
                      <td>{r[1]}</td>
                      <td>{r[2]}</td>
                      <td>{r[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* MEMBERSHIP */}
        <section className="lp-join" id="membership">
          <div>
            <h2>Ready to join the club?</h2>

            <p>
              Register your account. It is activated once an
              administrator approves it.
            </p>
          </div>

          <ol>
            <li><b>1</b>Register</li>
            <li><b>2</b>Get approved</li>
            <li><b>3</b>Start playing</li>
          </ol>

          <div className="lp-join-cta">
            <Link to="/register" className="lp-btn lp-btn-chalk">
              Register as a member
            </Link>

            <span>
              Already a member? <Link to="/login">Log in</Link>
            </span>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default LandingPage