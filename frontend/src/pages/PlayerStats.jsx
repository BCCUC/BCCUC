
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './PlayerStats.css'

// ==========================================
// SAMPLE PLAYER DATA
// Replace with backend API data later.
// ==========================================

const samplePlayers = [
  {
    id: 'player-001',
    name: 'A. Perera',
    fullName: 'Amal Perera',
    role: 'Batter',
    team: 'Royal Strikers',
    season: '2026',
    batting: {
      matches: 12,
      runs: 1248,
      average: 48.2,
      strikeRate: 136,
      highest: 112,
      fifties: 9,
      hundreds: 2,
    },
    bowling: {
      wickets: 2,
      economy: 8.4,
      average: 31.5,
      best: '1/18',
    },
  },
  {
    id: 'player-002',
    name: 'R. Khan',
    fullName: 'Rizwan Khan',
    role: 'Batter',
    team: 'City Blazers',
    season: '2026',
    batting: {
      matches: 11,
      runs: 934,
      average: 39.1,
      strikeRate: 151,
      highest: 98,
      fifties: 6,
      hundreds: 0,
    },
    bowling: {
      wickets: 1,
      economy: 9.2,
      average: 42,
      best: '1/24',
    },
  },
  {
    id: 'player-003',
    name: 'S. Mehta',
    fullName: 'Sanjay Mehta',
    role: 'All-rounder',
    team: 'Royal Strikers',
    season: '2026',
    batting: {
      matches: 10,
      runs: 612,
      average: 31.4,
      strikeRate: 128,
      highest: 76,
      fifties: 3,
      hundreds: 0,
    },
    bowling: {
      wickets: 23,
      economy: 7.4,
      average: 24.6,
      best: '3/19',
    },
  },
  {
    id: 'player-004',
    name: 'D. Fernando',
    fullName: 'Dilan Fernando',
    role: 'Bowler',
    team: 'Harbour XI',
    season: '2026',
    batting: {
      matches: 12,
      runs: 156,
      average: 15.6,
      strikeRate: 105.4,
      highest: 32,
      fifties: 0,
      hundreds: 0,
    },
    bowling: {
      wickets: 54,
      economy: 6.8,
      average: 17.3,
      best: '5/21',
    },
  },
  {
    id: 'player-005',
    name: 'T. Rao',
    fullName: 'Tarun Rao',
    role: 'Bowler',
    team: 'Northside CC',
    season: '2026',
    batting: {
      matches: 9,
      runs: 84,
      average: 12,
      strikeRate: 96.5,
      highest: 21,
      fifties: 0,
      hundreds: 0,
    },
    bowling: {
      wickets: 41,
      economy: 5.9,
      average: 19.8,
      best: '4/16',
    },
  },
  {
    id: 'player-006',
    name: 'M. Silva',
    fullName: 'Milan Silva',
    role: 'All-rounder',
    team: 'City Blazers',
    season: '2025',
    batting: {
      matches: 8,
      runs: 428,
      average: 35.7,
      strikeRate: 132.5,
      highest: 81,
      fifties: 4,
      hundreds: 0,
    },
    bowling: {
      wickets: 18,
      economy: 7.1,
      average: 22.4,
      best: '3/22',
    },
  },
]

const ALL_TEAMS = 'All teams'
const ALL_SEASONS = 'All seasons'
const ALL_ROLES = 'All roles'

const fmtInt = value =>
  Number(value).toLocaleString('en-IN')

const fmtDec = value =>
  Number(value).toFixed(1)

const bestScore = best => {
  const [wickets, runs] = String(best).split('/').map(Number)
  return wickets * 1000 - runs
}

const METRICS = {
  batting: [
    {
      key: 'runs',
      label: 'Runs',
      sortLabel: 'Most runs',
      get: p => p.batting.runs,
      show: fmtInt,
      order: 'desc',
    },
    {
      key: 'average',
      label: 'Average',
      sortLabel: 'Highest average',
      get: p => p.batting.average,
      show: fmtDec,
      order: 'desc',
    },
    {
      key: 'strikeRate',
      label: 'Strike rate',
      sortLabel: 'Highest strike rate',
      get: p => p.batting.strikeRate,
      show: fmtDec,
      order: 'desc',
    },
    {
      key: 'highest',
      label: 'High score',
      sortLabel: 'Highest score',
      get: p => p.batting.highest,
      show: String,
      order: 'desc',
    },
  ],

  bowling: [
    {
      key: 'wickets',
      label: 'Wickets',
      sortLabel: 'Most wickets',
      get: p => p.bowling.wickets,
      show: String,
      order: 'desc',
    },
    {
      key: 'economy',
      label: 'Economy',
      sortLabel: 'Best economy',
      get: p => p.bowling.economy,
      show: fmtDec,
      order: 'asc',
    },
    {
      key: 'average',
      label: 'Average',
      sortLabel: 'Best average',
      get: p => p.bowling.average,
      show: fmtDec,
      order: 'asc',
    },
    {
      key: 'best',
      label: 'Best',
      sortLabel: 'Best figures',
      get: p => bestScore(p.bowling.best),
      show: (_, p) => p.bowling.best,
      order: 'desc',
    },
  ],
}

const ROLE_CLASS = {
  Batter: 'batter',
  Bowler: 'bowler',
  'All-rounder': 'allrounder',
}

const initials = name =>
  name
    .replace(/\./g, '')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)

// ==========================================
// HERO BATTER ILLUSTRATION
// ==========================================

function Batter() {
  return (
    <svg
      className="ps-batter"
      viewBox="0 0 250 340"
      aria-hidden="true"
    >
      <ellipse
        cx="120"
        cy="322"
        rx="95"
        ry="7"
        fill="rgba(0,0,0,.3)"
      />

      <g className="ps-batter-body">
        {/* Legs */}
        <path
          d="M91 214 L84 298 L109 298 L123 225 Z"
          fill="#f0eadb"
        />
        <path
          d="M125 215 L139 296 L162 296 L154 207 Z"
          fill="#e6dfce"
        />

        {/* Shoes */}
        <path d="M79 295h34v12H75z" fill="#101a35"/>
        <path d="M137 293h29v12h-32z" fill="#101a35"/>

        {/* Jersey */}
        <path
          d="M94 113 Q120 98 147 115 L175 143 L157 165
             L151 227 L83 227 L77 158 L60 145 L86 118 Z"
          fill="#e63946"
        />

        <path
          d="M106 115 L120 132 L135 115"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
        />

        <path
          d="M92 151h55"
          stroke="#fff"
          strokeOpacity=".3"
          strokeWidth="3"
        />

        {/* Neck */}
        <rect x="108" y="91" width="25" height="30" rx="8"
          fill="#c98b65"/>

        {/* Head */}
        <circle cx="120" cy="75" r="29" fill="#d69a70"/>

        {/* Hair */}
        <path
          d="M91 75 Q89 37 122 42 Q153 37 150 76
             L141 61 Q117 54 95 70 Z"
          fill="#25304b"
        />

        {/* Arms */}
        <path
          d="M82 128 L54 174 L72 187 L103 145"
          fill="none"
          stroke="#d69a70"
          strokeWidth="17"
          strokeLinecap="round"
        />

        <path
          d="M153 130 L179 166 L166 182 L143 149"
          fill="none"
          stroke="#d69a70"
          strokeWidth="17"
          strokeLinecap="round"
        />

        {/* Bat */}
        <g className="ps-bat">
          <rect
            x="47"
            y="166"
            width="9"
            height="36"
            rx="3"
            fill="#172342"
          />
          <path
            d="M42 198 L61 198 L72 312 L34 312 Z"
            fill="#e7c78e"
            stroke="#c59d5d"
            strokeWidth="2"
          />
        </g>
      </g>

      <circle className="ps-ball" cx="18" cy="195" r="7"/>
    </svg>
  )
}

// ==========================================
// MAIN PAGE
// ==========================================

function PlayerStats() {
  const [search, setSearch] = useState('')
  const [team, setTeam] = useState(ALL_TEAMS)
  const [season, setSeason] = useState(ALL_SEASONS)
  const [role, setRole] = useState(ALL_ROLES)
  const [category, setCategory] = useState('batting')

  const [sortKeys, setSortKeys] = useState({
    batting: 'runs',
    bowling: 'wickets',
  })

  const tabRefs = useRef({})

  const teams = useMemo(
    () => [...new Set(samplePlayers.map(p => p.team))].sort(),
    []
  )

  const seasons = useMemo(
    () => [...new Set(samplePlayers.map(p => p.season))]
      .sort()
      .reverse(),
    []
  )

  const roles = useMemo(
    () => [...new Set(samplePlayers.map(p => p.role))].sort(),
    []
  )

  const filtersActive =
    Boolean(search.trim()) ||
    team !== ALL_TEAMS ||
    season !== ALL_SEASONS ||
    role !== ALL_ROLES

  // FILTER PLAYERS
  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return samplePlayers.filter(player => {
      const matchesSearch =
        !query ||
        player.name.toLowerCase().includes(query) ||
        player.fullName.toLowerCase().includes(query) ||
        player.team.toLowerCase().includes(query)

      return (
        matchesSearch &&
        (team === ALL_TEAMS || player.team === team) &&
        (season === ALL_SEASONS || player.season === season) &&
        (role === ALL_ROLES || player.role === role)
      )
    })
  }, [search, team, season, role])

  // CURRENT CATEGORY AND SORT
  const metrics = METRICS[category]

  const sortMetric =
    metrics.find(m => m.key === sortKeys[category]) || metrics[0]

  const sortedPlayers = useMemo(() => {
    const direction = sortMetric.order === 'asc' ? 1 : -1

    return [...filteredPlayers].sort((a, b) => {
      const difference = sortMetric.get(a) - sortMetric.get(b)

      return direction * difference ||
        a.name.localeCompare(b.name)
    })
  }, [filteredPlayers, sortMetric])

  // SUMMARY STATISTICS
  const top = useMemo(() => {
    const pick = getter =>
      filteredPlayers.reduce(
        (best, player) =>
          !best || getter(player) > getter(best) ? player : best,
        null
      )

    return {
      runs: filteredPlayers.reduce(
        (sum, p) => sum + p.batting.runs, 0
      ),
      wickets: filteredPlayers.reduce(
        (sum, p) => sum + p.bowling.wickets, 0
      ),
      average: pick(p => p.batting.average),
      strikeRate: pick(p => p.batting.strikeRate),
    }
  }, [filteredPlayers])

  // TOP FIVE LEADERBOARDS
  const leaders = getter => {
    const rows = [...filteredPlayers]
      .sort((a, b) => getter(b) - getter(a))
      .slice(0, 5)

    const max = rows.length ? getter(rows[0]) : 0

    return rows.map(player => ({
      player,
      value: getter(player),
      width: max
        ? Math.max(6, getter(player) / max * 100)
        : 0,
    }))
  }

  const runLeaders = leaders(p => p.batting.runs)
  const wicketLeaders = leaders(p => p.bowling.wickets)

  const resetFilters = () => {
    setSearch('')
    setTeam(ALL_TEAMS)
    setSeason(ALL_SEASONS)
    setRole(ALL_ROLES)
  }

  // KEYBOARD NAVIGATION FOR TABS
  const onTabKeyDown = event => {
    const keys = Object.keys(METRICS)
    const currentIndex = keys.indexOf(category)
    let next = null

    if (event.key === 'ArrowRight') {
      next = keys[(currentIndex + 1) % keys.length]
    }

    if (event.key === 'ArrowLeft') {
      next = keys[(currentIndex - 1 + keys.length) % keys.length]
    }

    if (event.key === 'Home') next = keys[0]
    if (event.key === 'End') next = keys[keys.length - 1]

    if (next) {
      event.preventDefault()
      setCategory(next)
      tabRefs.current[next]?.focus()
    }
  }

  const count = filteredPlayers.length

  return (
    <div className="ps-page" id="top">

      <a href="#directory" className="ps-skip">
        Skip to player directory
      </a>

      <Navbar />

      <main>

        {/* =================================
            HERO
        ================================= */}

        <section className="ps-hero">

          <div className="ps-hero-bg-mark" aria-hidden="true">
            BCCUC
          </div>

          <Batter />

          <div className="ps-container ps-hero-content">

            <nav className="ps-breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <span>Player statistics</span>
            </nav>

            <span className="ps-hero-kicker">
              BCCUC PLAYER DATABASE
            </span>

            <h1>
              Every run and wicket,
              <br />
              on the record.
            </h1>

            <p className="ps-hero-description">
              Explore player performances, compare statistics
              and follow the leading players across seasons.
            </p>

            <div className="ps-hero-facts">

              <div>
                <strong>{samplePlayers.length}</strong>
                <span>Players</span>
              </div>

              <div>
                <strong>{teams.length}</strong>
                <span>Teams</span>
              </div>

              <div>
                <strong>{seasons.length}</strong>
                <span>Seasons</span>
              </div>

            </div>
          </div>
        </section>

        {/* =================================
            CONTENT
        ================================= */}

        <section className="ps-container ps-content">

          {/* OVERVIEW */}

          <div className="ps-section-heading">
            <div>
              <span className="ps-kicker">CLUB STATISTICS</span>
              <h2>Performance overview</h2>
            </div>

            <span className="ps-data-note">
              Updates with filters
            </span>
          </div>

          <div className="ps-summary-grid" aria-live="polite">

            <article className="ps-summary-card">
              <span className="ps-summary-icon red">R</span>
              <p>Total runs</p>
              <strong>{fmtInt(top.runs)}</strong>
              <small>Across {count} players</small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon green">W</span>
              <p>Total wickets</p>
              <strong>{fmtInt(top.wickets)}</strong>
              <small>Across {count} players</small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon navy">A</span>
              <p>Highest average</p>
              <strong>
                {top.average
                  ? fmtDec(top.average.batting.average)
                  : '—'}
              </strong>
              <small>
                {top.average?.name || 'No players'}
              </small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon gold">S</span>
              <p>Highest strike rate</p>
              <strong>
                {top.strikeRate
                  ? fmtDec(top.strikeRate.batting.strikeRate)
                  : '—'}
              </strong>
              <small>
                {top.strikeRate?.name || 'No players'}
              </small>
            </article>

          </div>

          {/* PLAYER DIRECTORY */}

          <section
            className="ps-directory"
            id="directory"
          >

            <div className="ps-section-heading ps-directory-heading">

              <div>
                <span className="ps-kicker">PLAYER DATABASE</span>
                <h2>Find a player</h2>
                <p className="ps-muted">
                  Search and filter player performances.
                </p>
              </div>

              <span className="ps-result-count">
                {count} {count === 1 ? 'player' : 'players'}
              </span>

            </div>

            {/* FILTERS */}

            <div className="ps-filters">

              <label className="ps-search">

                <span aria-hidden="true">
                  <svg viewBox="0 0 20 20" width="18" height="18"
                    fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="9" cy="9" r="6"/>
                    <path d="m14 14 4 4"/>
                  </svg>
                </span>

                <input
                  type="search"
                  placeholder="Search player or team..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  aria-label="Search player or team"
                />

              </label>

              <label className="ps-filter">
                <span>TEAM</span>
                <select
                  value={team}
                  onChange={event => setTeam(event.target.value)}
                >
                  <option>{ALL_TEAMS}</option>
                  {teams.map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="ps-filter">
                <span>SEASON</span>
                <select
                  value={season}
                  onChange={event => setSeason(event.target.value)}
                >
                  <option>{ALL_SEASONS}</option>
                  {seasons.map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="ps-filter">
                <span>ROLE</span>
                <select
                  value={role}
                  onChange={event => setRole(event.target.value)}
                >
                  <option>{ALL_ROLES}</option>
                  {roles.map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <button
                className="ps-reset"
                onClick={resetFilters}
                disabled={!filtersActive}
                type="button"
              >
                Reset
              </button>

            </div>

            {/* CATEGORY TABS AND SORT */}

            <div className="ps-toolbar">

              <div
                className="ps-category-tabs"
                role="tablist"
                aria-label="Statistics category"
                onKeyDown={onTabKeyDown}
              >

                {Object.keys(METRICS).map(key => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    id={`ps-tab-${key}`}
                    aria-selected={category === key}
                    aria-controls="ps-panel"
                    tabIndex={category === key ? 0 : -1}
                    ref={element => {
                      tabRefs.current[key] = element
                    }}
                    className={category === key ? 'active' : ''}
                    onClick={() => setCategory(key)}
                  >
                    {key === 'batting' ? 'Batting' : 'Bowling'}
                  </button>
                ))}

              </div>

              <label className="ps-sort">
                <span>Sort by</span>
                <select
                  value={sortMetric.key}
                  onChange={event =>
                    setSortKeys(previous => ({
                      ...previous,
                      [category]: event.target.value,
                    }))
                  }
                >
                  {metrics.map(metric => (
                    <option key={metric.key} value={metric.key}>
                      {metric.sortLabel}
                    </option>
                  ))}
                </select>
              </label>

            </div>

            {/* PLAYER CARDS */}

            <div
              id="ps-panel"
              role="tabpanel"
              aria-labelledby={`ps-tab-${category}`}
            >

              {count > 0 ? (

                <div className="ps-player-grid">

                  {sortedPlayers.map((player, index) => (

                    <article
                      className="ps-player-card"
                      key={player.id}
                    >

                      <span className="ps-card-rank">
                        #{index + 1}
                      </span>

                      <div className="ps-player-top">

                        <div
                          className={`ps-player-avatar ${
                            ROLE_CLASS[player.role] || ''
                          }`}
                        >
                          {initials(player.name)}
                        </div>

                        <div className="ps-player-identity">
                          <h3>{player.name}</h3>
                          <p>{player.team}</p>
                        </div>

                        <span
                          className={`ps-role ${
                            ROLE_CLASS[player.role] || ''
                          }`}
                        >
                          {player.role}
                        </span>

                      </div>

                      <dl className="ps-player-metrics">

                        {metrics.map((metric, metricIndex) => (

                          <div
                            key={metric.key}
                            className={[
                              metricIndex === 0
                                ? 'ps-primary-metric'
                                : '',
                              metric.key === sortMetric.key
                                ? 'is-sorted'
                                : '',
                            ].join(' ')}
                          >
                            <dd>
                              {metric.show(
                                metric.get(player),
                                player
                              )}
                            </dd>
                            <dt>{metric.label}</dt>
                          </div>

                        ))}

                      </dl>

                      <div className="ps-player-footer">

                        <span>
                          {player.batting.matches} matches · {player.season}
                        </span>

                        <Link
                          to={`/players/${player.id}`}
                          aria-label={`View ${player.fullName} profile`}
                        >
                          View profile <span>→</span>
                        </Link>

                      </div>

                    </article>

                  ))}

                </div>

              ) : (

                <div className="ps-empty">
                  <strong>No players found</strong>
                  <p>
                    Try changing your search or filters.
                  </p>
                  <button onClick={resetFilters} type="button">
                    Clear filters
                  </button>
                </div>

              )}

            </div>

          </section>

          {/* LEADERBOARDS */}

          <section className="ps-leaderboards">

            <div className="ps-section-heading">
              <div>
                <span className="ps-kicker">TOP PERFORMERS</span>
                <h2>Leaderboards</h2>
              </div>

              <span className="ps-data-note">
                Top 5 players
              </span>
            </div>

            <div className="ps-leader-grid">

              {[
                {
                  title: 'Most runs',
                  subtitle: 'Leading run scorers',
                  icon: 'red',
                  letter: 'R',
                  rows: runLeaders,
                  show: fmtInt,
                },
                {
                  title: 'Most wickets',
                  subtitle: 'Leading wicket takers',
                  icon: 'green',
                  letter: 'W',
                  rows: wicketLeaders,
                  show: String,
                },
              ].map(board => (

                <article
                  className="ps-leader-card"
                  key={board.title}
                >

                  <div className="ps-leader-heading">

                    <span className={`ps-leader-icon ${board.icon}`}>
                      {board.letter}
                    </span>

                    <div>
                      <h3>{board.title}</h3>
                      <p>{board.subtitle}</p>
                    </div>

                  </div>

                  <ol className="ps-leader-list">

                    {board.rows.map(
                      ({ player, value, width }, index) => (

                        <li
                          key={player.id}
                          className={`ps-leader-row ${
                            index === 0 ? 'first' : ''
                          }`}
                        >

                          <span className="ps-rank">
                            {index + 1}
                          </span>

                          <div className="ps-leader-person">

                            <strong>{player.name}</strong>
                            <small>{player.team}</small>

                            <span className={`ps-bar ${board.icon}`}>
                              <i style={{ width: `${width}%` }} />
                            </span>

                          </div>

                          <strong className="ps-leader-value">
                            {board.show(value)}
                          </strong>

                        </li>

                      )
                    )}

                  </ol>

                  {board.rows.length === 0 && (
                    <p className="ps-leader-empty">
                      No records available.
                    </p>
                  )}

                </article>

              ))}

            </div>

          </section>

        </section>

      </main>

      <Footer />

    </div>
  )
}

export default PlayerStats
