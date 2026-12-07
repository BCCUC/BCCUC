import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './PlayerStats.css'

// TEMPORARY SAMPLE DATA
// Replace this with data fetched from the BCCUC backend API later.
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

const fmtInt = (value) =>
  Number(value).toLocaleString('en-IN')

const fmtDec = (value) =>
  Number(value).toFixed(1)

// Higher wicket count and fewer runs conceded are better.
const bestScore = (best) => {
  const [wickets, runs] = String(best).split('/').map(Number)
  return wickets * 1000 - runs
}

const METRICS = {
  batting: [
    {
      key: 'runs',
      label: 'Runs',
      sortLabel: 'Most runs',
      get: (player) => player.batting.runs,
      show: fmtInt,
      order: 'desc',
    },
    {
      key: 'average',
      label: 'Average',
      sortLabel: 'Highest average',
      get: (player) => player.batting.average,
      show: fmtDec,
      order: 'desc',
    },
    {
      key: 'strikeRate',
      label: 'Strike rate',
      sortLabel: 'Highest strike rate',
      get: (player) => player.batting.strikeRate,
      show: fmtDec,
      order: 'desc',
    },
    {
      key: 'highest',
      label: 'High score',
      sortLabel: 'Highest score',
      get: (player) => player.batting.highest,
      show: String,
      order: 'desc',
    },
  ],
  bowling: [
    {
      key: 'wickets',
      label: 'Wickets',
      sortLabel: 'Most wickets',
      get: (player) => player.bowling.wickets,
      show: String,
      order: 'desc',
    },
    {
      key: 'economy',
      label: 'Economy',
      sortLabel: 'Best economy',
      get: (player) => player.bowling.economy,
      show: fmtDec,
      order: 'asc',
    },
    {
      key: 'average',
      label: 'Average',
      sortLabel: 'Best average',
      get: (player) => player.bowling.average,
      show: fmtDec,
      order: 'asc',
    },
    {
      key: 'best',
      label: 'Best',
      sortLabel: 'Best figures',
      get: (player) => bestScore(player.bowling.best),
      show: (_, player) => player.bowling.best,
      order: 'desc',
    },
  ],
}

const ROLE_CLASS = {
  Batter: 'batter',
  Bowler: 'bowler',
  'All-rounder': 'allrounder',
}

const initials = (name) =>
  name
    .replace(/\./g, '')
    .split(' ')
    .map((part) => part[0])
    .join('')

function Batter() {
  return (
    <svg
      className="ps-batter"
      viewBox="-40 0 280 320"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ps-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#f0d49a" />
          <stop offset=".5" stopColor="#ffeec7" />
          <stop offset="1" stopColor="#d3ad68" />
        </linearGradient>
      </defs>

      <ellipse
        className="ps-batter-shadow"
        cx="110"
        cy="301"
        rx="105"
        ry="7"
      />

      <path className="ps-crease" d="M-40 301h280" />

      <g className="ps-batter-figure">
        <rect
          x="120"
          y="204"
          width="22"
          height="44"
          rx="9"
          fill="#d5dceb"
        />
        <rect
          x="118"
          y="238"
          width="25"
          height="55"
          rx="10"
          fill="#f3e8cb"
          stroke="#cdbb8d"
          strokeWidth="1.5"
        />
        <rect x="121" y="252" width="19" height="3" fill="#cdbb8d" />
        <rect x="121" y="268" width="19" height="3" fill="#cdbb8d" />
        <path d="M114 292h34v8h-38z" fill="#101a3a" />

        <rect
          x="91"
          y="204"
          width="23"
          height="44"
          rx="9"
          fill="#e9edf5"
        />
        <rect
          x="88"
          y="238"
          width="26"
          height="55"
          rx="10"
          fill="#fbf2d9"
          stroke="#cdbb8d"
          strokeWidth="1.5"
        />
        <rect x="91" y="252" width="20" height="3" fill="#cdbb8d" />
        <rect x="91" y="268" width="20" height="3" fill="#cdbb8d" />
        <path d="M78 292h38v8h-42z" fill="#101a3a" />

        <g className="ps-batter-upper">
          <rect
            x="94"
            y="128"
            width="50"
            height="92"
            rx="20"
            fill="#e63946"
          />
          <rect
            x="94"
            y="206"
            width="50"
            height="14"
            rx="6"
            fill="#0a1530"
          />
          <path
            d="M104 150h30"
            stroke="#fff"
            strokeOpacity=".35"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <rect
            x="108"
            y="116"
            width="14"
            height="18"
            rx="6"
            fill="#c98b5e"
          />
          <circle cx="112" cy="104" r="17" fill="#d99a6c" />

          <path
            d="M93 106a19 19 0 0 1 38-6v10h-38z"
            fill="#2a3f7a"
          />

          <path
            d="M93 106h9l2 6"
            fill="none"
            stroke="#2a3f7a"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d="M92 108h16v14H92z"
            fill="none"
            stroke="#dfe5f3"
            strokeWidth="1.6"
          />

          <path
            d="M92 113h16M92 118h16M98 108v14M104 108v14"
            stroke="#dfe5f3"
            strokeWidth="1.2"
          />

          <path
            d="M122 146L96 170"
            stroke="#c42533"
            strokeWidth="13"
            strokeLinecap="round"
          />

          <path
            d="M112 150L88 172"
            stroke="#e63946"
            strokeWidth="13"
            strokeLinecap="round"
          />

          <g className="ps-bat">
            <rect
              x="83"
              y="168"
              width="8"
              height="30"
              rx="3"
              fill="#0a1530"
            />
            <rect
              x="77"
              y="196"
              width="20"
              height="104"
              rx="5"
              fill="url(#ps-wood)"
              stroke="#bf9a56"
              strokeWidth="1.2"
            />
            <path
              d="M87 202v92"
              stroke="#bf9a56"
              strokeWidth="1.5"
              opacity=".6"
            />
          </g>

          <circle
            cx="88"
            cy="173"
            r="8"
            fill="#fbf2d9"
            stroke="#cdbb8d"
            strokeWidth="1.5"
          />
        </g>
      </g>

      <circle className="ps-ball" cx="14" cy="188" r="7" />
      <path
        className="ps-ball-seam"
        d="M8 185c4 2.4 8 2.4 12 0M8 191c4-2.4 8-2.4 12 0"
      />
    </svg>
  )
}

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
    () => [...new Set(samplePlayers.map((player) => player.team))].sort(),
    []
  )

  const seasons = useMemo(
    () =>
      [...new Set(samplePlayers.map((player) => player.season))]
        .sort()
        .reverse(),
    []
  )

  const roles = useMemo(
    () => [...new Set(samplePlayers.map((player) => player.role))].sort(),
    []
  )

  const filtersActive =
    Boolean(search.trim()) ||
    team !== ALL_TEAMS ||
    season !== ALL_SEASONS ||
    role !== ALL_ROLES

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return samplePlayers.filter((player) => {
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

  const metrics = METRICS[category]

  const sortMetric =
    metrics.find((metric) => metric.key === sortKeys[category]) ??
    metrics[0]

  const sortedPlayers = useMemo(() => {
    const direction = sortMetric.order === 'asc' ? 1 : -1

    return [...filteredPlayers].sort(
      (a, b) =>
        direction * (sortMetric.get(a) - sortMetric.get(b)) ||
        a.name.localeCompare(b.name)
    )
  }, [filteredPlayers, sortMetric])

  const top = useMemo(() => {
    const pick = (getter) =>
      filteredPlayers.reduce(
        (best, player) =>
          !best || getter(player) > getter(best) ? player : best,
        null
      )

    return {
      runs: filteredPlayers.reduce(
        (sum, player) => sum + player.batting.runs,
        0
      ),
      wickets: filteredPlayers.reduce(
        (sum, player) => sum + player.bowling.wickets,
        0
      ),
      average: pick((player) => player.batting.average),
      strikeRate: pick((player) => player.batting.strikeRate),
    }
  }, [filteredPlayers])

  const leaders = (getter) => {
    const rows = [...filteredPlayers]
      .sort((a, b) => getter(b) - getter(a))
      .slice(0, 5)

    const max = rows.length ? getter(rows[0]) : 0

    return rows.map((player) => ({
      player,
      value: getter(player),
      width: max
        ? Math.max(6, (getter(player) / max) * 100)
        : 0,
    }))
  }

  const runLeaders = leaders((player) => player.batting.runs)
  const wicketLeaders = leaders((player) => player.bowling.wickets)

  const resetFilters = () => {
    setSearch('')
    setTeam(ALL_TEAMS)
    setSeason(ALL_SEASONS)
    setRole(ALL_ROLES)
  }

  const onTabKeyDown = (event) => {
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
        <section className="ps-hero">
          <Batter />

          <div className="ps-container">
            <nav className="ps-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Player statistics</span>
            </nav>

            <h1>Every run and wicket, on the record.</h1>

            <p className="ps-hero-description">
              Search players, compare seasons and see who is leading
              the club this year.
            </p>

            <dl className="ps-hero-facts">
              <div>
                <dt>Players listed</dt>
                <dd>{samplePlayers.length}</dd>
              </div>
              <div>
                <dt>Teams</dt>
                <dd>{teams.length}</dd>
              </div>
              <div>
                <dt>Seasons</dt>
                <dd>{seasons.length}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="ps-container ps-content">
          <div className="ps-section-heading">
            <h2>Performance overview</h2>
            <span className="ps-data-note">
              Sample data for 2025 and 2026
            </span>
          </div>

          <div className="ps-summary-grid" aria-live="polite">
            <article className="ps-summary-card">
              <span className="ps-summary-icon red" aria-hidden="true">
                R
              </span>
              <p>Total runs</p>
              <strong>{fmtInt(top.runs)}</strong>
              <small>
                Across {count} {count === 1 ? 'player' : 'players'}
              </small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon green" aria-hidden="true">
                W
              </span>
              <p>Total wickets</p>
              <strong>{fmtInt(top.wickets)}</strong>
              <small>
                Across {count} {count === 1 ? 'player' : 'players'}
              </small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon navy" aria-hidden="true">
                A
              </span>
              <p>Highest batting average</p>
              <strong>
                {top.average
                  ? fmtDec(top.average.batting.average)
                  : '–'}
              </strong>
              <small>
                {top.average
                  ? top.average.fullName
                  : 'No players match'}
              </small>
            </article>

            <article className="ps-summary-card">
              <span className="ps-summary-icon gold" aria-hidden="true">
                S
              </span>
              <p>Highest strike rate</p>
              <strong>
                {top.strikeRate
                  ? fmtDec(top.strikeRate.batting.strikeRate)
                  : '–'}
              </strong>
              <small>
                {top.strikeRate
                  ? top.strikeRate.fullName
                  : 'No players match'}
              </small>
            </article>
          </div>

          <section
            className="ps-directory"
            id="directory"
            aria-labelledby="ps-directory-title"
          >
            <div className="ps-section-heading ps-directory-heading">
              <div>
                <h2 id="ps-directory-title">Find a player</h2>
                <p className="ps-muted">
                  Search by name or team, then filter by season and role.
                </p>
              </div>

              <span className="ps-result-count" role="status">
                {count} {count === 1 ? 'player' : 'players'}
              </span>
            </div>

            <div className="ps-filters" role="search">
              <label className="ps-search">
                <span className="ps-search-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 20 20"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <circle cx="9" cy="9" r="6" />
                    <path d="m14 14 4 4" />
                  </svg>
                </span>

                <input
                  type="search"
                  placeholder="Search player or team"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search players or teams"
                />
              </label>

              <label className="ps-filter">
                <span>Team</span>
                <select
                  value={team}
                  onChange={(event) => setTeam(event.target.value)}
                >
                  <option>{ALL_TEAMS}</option>
                  {teams.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="ps-filter">
                <span>Season</span>
                <select
                  value={season}
                  onChange={(event) => setSeason(event.target.value)}
                >
                  <option>{ALL_SEASONS}</option>
                  {seasons.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="ps-filter">
                <span>Role</span>
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                >
                  <option>{ALL_ROLES}</option>
                  {roles.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="ps-reset"
                onClick={resetFilters}
                disabled={!filtersActive}
              >
                Reset
              </button>
            </div>

            <div className="ps-toolbar">
              <div
                className="ps-category-tabs"
                role="tablist"
                aria-label="Statistics category"
                onKeyDown={onTabKeyDown}
              >
                {Object.keys(METRICS).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    id={`ps-tab-${key}`}
                    aria-selected={category === key}
                    aria-controls="ps-panel"
                    tabIndex={category === key ? 0 : -1}
                    ref={(element) => {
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
                  onChange={(event) =>
                    setSortKeys((previous) => ({
                      ...previous,
                      [category]: event.target.value,
                    }))
                  }
                >
                  {metrics.map((metric) => (
                    <option key={metric.key} value={metric.key}>
                      {metric.sortLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div
              id="ps-panel"
              role="tabpanel"
              aria-labelledby={`ps-tab-${category}`}
            >
              {count > 0 ? (
                <div className="ps-player-grid">
                  {sortedPlayers.map((player, index) => (
                    <article className="ps-player-card" key={player.id}>
                      <div className="ps-player-top">
                        <div
                          className={`ps-player-avatar ${
                            ROLE_CLASS[player.role] ?? ''
                          }`}
                          aria-hidden="true"
                        >
                          {initials(player.name)}
                        </div>

                        <div className="ps-player-identity">
                          <h3 title={player.fullName}>
                            {player.name}
                          </h3>
                          <p>{player.team}</p>
                        </div>

                        <span
                          className={`ps-role ${
                            ROLE_CLASS[player.role] ?? ''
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
                          {player.batting.matches} matches, {player.season}
                          {' season'}
                          {category === 'batting' &&
                          (player.batting.fifties ||
                            player.batting.hundreds)
                            ? `, ${player.batting.hundreds} hundreds, ${player.batting.fifties} fifties`
                            : ''}
                        </span>

                        <Link
                          to={`/players/${player.id}`}
                          aria-label={`View profile of ${player.fullName}`}
                        >
                          View profile
                        </Link>
                      </div>

                      <span
                        className="ps-card-rank"
                        aria-label={`Rank ${index + 1} by ${sortMetric.sortLabel.toLowerCase()}`}
                      >
                        #{index + 1}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="ps-empty">
                  <strong>No players match these filters</strong>
                  <p>
                    Try a different name, or clear the filters to see
                    everyone.
                  </p>
                  <button type="button" onClick={resetFilters}>
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </section>

          <section
            className="ps-leaderboards"
            aria-labelledby="ps-leaders-title"
          >
            <div className="ps-section-heading">
              <h2 id="ps-leaders-title">Leaderboards</h2>
              <span className="ps-data-note">
                Follows your current filters
              </span>
            </div>

            <div className="ps-leader-grid">
              {[
                {
                  title: 'Most runs',
                  sub: 'Leading run scorers',
                  icon: 'red',
                  letter: 'R',
                  rows: runLeaders,
                  show: fmtInt,
                },
                {
                  title: 'Most wickets',
                  sub: 'Leading wicket takers',
                  icon: 'green',
                  letter: 'W',
                  rows: wicketLeaders,
                  show: String,
                },
              ].map((board) => (
                <article className="ps-leader-card" key={board.title}>
                  <div className="ps-leader-heading">
                    <span
                      className={`ps-leader-icon ${board.icon}`}
                      aria-hidden="true"
                    >
                      {board.letter}
                    </span>

                    <div>
                      <h3>{board.title}</h3>
                      <p>{board.sub}</p>
                    </div>
                  </div>

                  <ol className="ps-leader-list">
                    {board.rows.map(
                      ({ player, value, width }, index) => (
                        <li
                          className={`ps-leader-row ${
                            index === 0 ? 'first' : ''
                          }`}
                          key={player.id}
                        >
                          <span className="ps-rank">{index + 1}</span>

                          <div className="ps-leader-person">
                            <strong>{player.name}</strong>
                            <small>{player.team}</small>
                            <span
                              className={`ps-bar ${board.icon}`}
                              aria-hidden="true"
                            >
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
                      No records match the current filters.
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