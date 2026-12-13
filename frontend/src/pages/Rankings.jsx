import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { yearlyWinners } from '../data/players'
import { getTournamentRankings } from '../services/rankingsService'
import './Rankings.css'

const AVAILABLE_YEARS = ['2026']

// Generate player initials
function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

// Sort players by runs or wickets
function getRankings(data, type) {
  return [...data].sort((a, b) => {
    const first =
      type === 'runs'
        ? Number(a.batting?.runs || 0)
        : Number(a.bowling?.wickets || 0)

    const second =
      type === 'runs'
        ? Number(b.batting?.runs || 0)
        : Number(b.bowling?.wickets || 0)

    return (
      second - first ||
      (a.name || '').localeCompare(b.name || '')
    )
  })
}

// Player ranking rows
function RankingRows({ data, type, expanded, loading }) {
  if (loading) {
    return (
      <div className="ranking-empty">
        <span>Loading rankings...</span>
      </div>
    )
  }

  const visiblePlayers = expanded
    ? data
    : data.slice(0, 5)

  if (visiblePlayers.length === 0) {
    return (
      <div className="ranking-empty">
        <span>No ranking records available.</span>
      </div>
    )
  }

  return (
    <div className="ranking-rows">
      {visiblePlayers.map((player, index) => {
        const score =
          type === 'runs'
            ? Number(player.batting?.runs || 0)
            : Number(player.bowling?.wickets || 0)

        return (
          <Link
            to={`/players/${player.id}`}
            className="ranking-row"
            key={player.id}
          >
            <span className="ranking-position">
              {String(index + 1).padStart(2, '0')}
            </span>

            <span className="ranking-dot" />

            <span className="ranking-avatar">
              {getInitials(player.name)}
            </span>

            <span className="ranking-player-info">
              <strong>{player.name}</strong>
              <small>{player.teamName || 'BCCUC Player'}</small>
            </span>

            <strong className="ranking-score">
              {score.toLocaleString('en-IN')}
            </strong>
          </Link>
        )
      })}
    </div>
  )
}

// Individual ranking card
function RankingCard({
  title,
  subtitle,
  type,
  data,
  expanded,
  onToggle,
  loading,
}) {
  const hasMorePlayers = data.length > 5

  return (
    <article className={`ranking-card ranking-card-${type}`}>
      <div className="ranking-card-topline" />

      <div className="ranking-card-header">
        <div>
          <span className="ranking-card-subtitle">
            {subtitle}
          </span>

          <h2>{title}</h2>
        </div>

        <span
          className="ranking-card-icon"
          aria-hidden="true"
        >
          {type === 'runs' ? '🏏' : '🎯'}
        </span>
      </div>

      <div className="ranking-card-table-heading">
        <span>POSITION / PLAYER</span>

        <span>
          {type === 'runs' ? 'TOTAL RUNS' : 'TOTAL WICKETS'}
        </span>
      </div>

      <RankingRows
        data={data}
        type={type}
        expanded={expanded}
        loading={loading}
      />

      {!loading && hasMorePlayers ? (
        <button
          type="button"
          className="ranking-full-button"
          onClick={onToggle}
          aria-expanded={expanded}
        >
          {expanded ? 'SHOW TOP 5' : 'FULL RANKINGS'}

          <span aria-hidden="true">
            {expanded ? '↑' : '›'}
          </span>
        </button>
      ) : !loading ? (
        <div className="ranking-card-footer">
          Showing all {data.length} players
        </div>
      ) : null}
    </article>
  )
}

function Rankings() {
  const [selectedYear, setSelectedYear] = useState('2026')

  const [expandedRuns, setExpandedRuns] = useState(false)
  const [expandedWickets, setExpandedWickets] = useState(false)

  const [rankings, setRankings] = useState({
    batsmen: [],
    bowlers: [],
  })

  const [rankingsLoading, setRankingsLoading] = useState(true)
  const [rankingsError, setRankingsError] = useState('')

  // Fetch rankings from the backend
  useEffect(() => {
    let cancelled = false

    const loadRankings = async () => {
      setRankingsLoading(true)
      setRankingsError('')

      try {
        const response = await getTournamentRankings(selectedYear)

        if (cancelled) return

        if (!response?.success || !response?.data) {
          throw new Error('Invalid rankings response from server.')
        }

        setRankings({
          batsmen: response.data.batsmen || [],
          bowlers: response.data.bowlers || [],
        })
      } catch (error) {
        if (cancelled) return

        setRankings({
          batsmen: [],
          bowlers: [],
        })

        setRankingsError(
          error.message || 'Unable to load tournament rankings.'
        )
      } finally {
        if (!cancelled) {
          setRankingsLoading(false)
        }
      }
    }

    loadRankings()

    return () => {
      cancelled = true
    }
  }, [selectedYear])

  // Calculate rankings independently
  const runRankings = useMemo(
    () => getRankings(rankings.batsmen, 'runs'),
    [rankings.batsmen]
  )

  const wicketRankings = useMemo(
    () => getRankings(rankings.bowlers, 'wickets'),
    [rankings.bowlers]
  )

  // Year-wise winning teams
  const champions = yearlyWinners.filter(
    (winner) => String(winner.year) === selectedYear
  )

  // Handle season change
  const handleYearChange = (event) => {
    setSelectedYear(event.target.value)
    setExpandedRuns(false)
    setExpandedWickets(false)
  }

  return (
    <div className="pp-page rankings-page">
      <Navbar />

      <main>

        {/* =================================
            UCPL HERO SECTION
        ================================= */}

        <section className="ucpl-hero">
          <div
            className="ucpl-hero-pattern"
            aria-hidden="true"
          />

          <div
            className="ucpl-hero-glow"
            aria-hidden="true"
          />

          <div className="pp-container ucpl-hero-content">

            <span className="ucpl-eyebrow">
              UNITY COMPLEX PREMIER LEAGUE
            </span>

            <h1>
              UCPL <span>RANKINGS</span>
            </h1>

            <div className="ucpl-hero-line" />

            <p>
              Celebrating excellence. Recognising champions.
            </p>

          </div>
        </section>

        {/* =================================
            PLAYER RANKINGS SECTION
        ================================= */}

        <section className="pp-container ranking-lists-section">

          {/* Section heading */}

          <div className="ranking-section-heading">

            <div>
              <span className="pp-kicker">
                PLAYER LEADERBOARD
              </span>

              <h2>
                Know the leaders.
              </h2>

              <p>
                Top performers across the selected season.
              </p>
            </div>

            {/* Year selector */}

            <div className="ranking-year-wrapper">
              <label htmlFor="ranking-year">
                SELECT SEASON
              </label>

              <select
                id="ranking-year"
                className="ranking-year-select"
                value={selectedYear}
                onChange={handleYearChange}
              >
                {AVAILABLE_YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year} Season
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Loading error */}

          {rankingsError && (
            <div className="ranking-empty" role="alert">
              <span>{rankingsError}</span>
            </div>
          )}

          {/* Two ranking cards */}

          <div className="ranking-cards-grid">

            {/* MOST RUNS */}

            <RankingCard
              title="Most Runs"
              subtitle="BATTING RANKINGS"
              type="runs"
              data={runRankings}
              expanded={expandedRuns}
              loading={rankingsLoading}
              onToggle={() =>
                setExpandedRuns((previous) => !previous)
              }
            />

            {/* MOST WICKETS */}

            <RankingCard
              title="Most Wickets"
              subtitle="BOWLING RANKINGS"
              type="wickets"
              data={wicketRankings}
              expanded={expandedWickets}
              loading={rankingsLoading}
              onToggle={() =>
                setExpandedWickets((previous) => !previous)
              }
            />

          </div>
        </section>

        {/* =================================
            YEAR-WISE CHAMPIONS
        ================================= */}

        <section className="pp-container ranking-champions">

          <div className="pp-section-heading">
            <div>
              <span className="pp-kicker">
                SEASON HISTORY
              </span>

              <h2>
                Champions forever.
              </h2>
            </div>

            <span className="pp-season">
              {selectedYear} Season
            </span>
          </div>

          {champions.length > 0 ? (

            <div className="champions-grid">

              {champions.map((winner) => (
                <article
                  className="champion-card"
                  key={winner.year}
                >
                  <span>
                    SEASON {winner.year}
                  </span>

                  <strong>
                    {winner.team}
                  </strong>

                  <small>
                    CHAMPIONS
                  </small>
                </article>
              ))}

            </div>

          ) : (

            <div className="champions-empty">

              <span>SEASON ARCHIVE</span>

              <h3>
                Every season has a story.
              </h3>

              <p>
                Championship records will appear here
                once the winning team is added.
              </p>

            </div>

          )}

        </section>

        {/* =================================
            BOTTOM ACTION
        ================================= */}

        <div className="rank-bottom-action">

          <Link
            to="/players"
            className="lp-btn lp-btn-red"
          >
            Explore all players →
          </Link>

        </div>

      </main>

      <Footer />
    </div>
  )
}

export default Rankings