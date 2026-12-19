import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import {
  connectScoreSocket,
  getAllTournamentFixtures,
  getLiveMatches,
  getMatchScorecard,
} from '../services/liveScoreService'
import './LiveScores.css'

/* ------------------------------------------------------------------
   Formatting helpers
------------------------------------------------------------------ */

function formatMatchDate(value) {
  if (!value) return 'Date to be announced'

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatMatchTime(value) {
  if (!value) return 'Time to be announced'

  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatOvers(legalBalls = 0) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
}

function toTimestamp(value) {
  const time = value ? new Date(value).getTime() : NaN
  return Number.isNaN(time) ? 0 : time
}

/* ------------------------------------------------------------------
   Data normalisation (API shapes unchanged)
------------------------------------------------------------------ */

function normalizeMatchStatus(status) {
  if (status === 'in_progress') return 'live'
  if (status === 'scheduled') return 'upcoming'
  if (status === 'completed') return 'completed'
  return null
}

function normalizeTeam(team, innings, isBatting) {
  const teamInnings = innings.find(
    (item) => item.batting_team_id === team.id
  )

  return {
    name: team.name,
    short: team.short_name || team.name.slice(0, 3).toUpperCase(),
    score: teamInnings
      ? `${teamInnings.runs}/${teamInnings.wickets}`
      : null,
    overs: teamInnings
      ? formatOvers(teamInnings.legal_balls)
      : null,
    batting: isBatting && teamInnings?.is_completed === false,
    winner: false,
  }
}

function normalizeFixture(match) {
  const status = normalizeMatchStatus(match.status)
  if (!status || !match.teams || match.teams.length < 2) return null

  const [homeTeam, awayTeam] = match.teams
  const innings = match.innings || []
  const currentInnings = innings[innings.length - 1]

  const team1 = normalizeTeam(
    homeTeam,
    innings,
    currentInnings?.batting_team_id === homeTeam.id
  )

  const team2 = normalizeTeam(
    awayTeam,
    innings,
    currentInnings?.batting_team_id === awayTeam.id
  )

  if (status === 'completed' && match.winner_team_name) {
    team1.winner = team1.name === match.winner_team_name
    team2.winner = team2.name === match.winner_team_name
  }

  return {
    id: match.id,
    status,
    scheduledAt: toTimestamp(match.scheduled_at),
    format: match.match_format || 'Cricket',
    tournament: match.tournament_name || 'BCCUC Tournament',
    date: formatMatchDate(match.scheduled_at),
    time: formatMatchTime(match.scheduled_at),
    venue: match.venue || 'Venue to be announced',
    team1,
    team2,
    result:
      match.winner_team_name && match.result_description
        ? `${match.winner_team_name} won by ${match.result_description}`
        : match.result_description ||
          (status === 'live' ? 'Match in progress.' : 'Result unavailable.'),
    runRate: '--',
    target: '--',
    currentInnings: currentInnings
      ? `${currentInnings.innings_number}${currentInnings.innings_number === 1 ? 'st' : 'nd'} innings`
      : '--',
    batsmen: [],
    bowlers: [],
  }
}

function normalizeLiveMatch(match) {
  const innings = match.innings || []
  const currentInnings = innings[innings.length - 1]

  const teams = [
    {
      id: match.home_team_id,
      name: match.home_team_name,
      short_name: match.home_team_short_name,
    },
    {
      id: match.away_team_id,
      name: match.away_team_name,
      short_name: match.away_team_short_name,
    },
  ]

  const mappedInnings = innings.map((item) => ({
    batting_team_id: item.battingTeamId,
    runs: item.runs,
    wickets: item.wickets,
    legal_balls: item.legalBalls,
    is_completed: item.isCompleted,
  }))

  return {
    id: match.match_id,
    status: 'live',
    scheduledAt: toTimestamp(match.scheduled_at),
    format: match.match_format || 'Cricket',
    tournament: match.tournament_name || 'BCCUC Tournament',
    date: formatMatchDate(match.scheduled_at),
    time: formatMatchTime(match.scheduled_at),
    venue: match.venue || 'Venue to be announced',
    team1: normalizeTeam(
      teams[0],
      mappedInnings,
      currentInnings?.battingTeamId === teams[0].id
    ),
    team2: normalizeTeam(
      teams[1],
      mappedInnings,
      currentInnings?.battingTeamId === teams[1].id
    ),
    result: 'Live match in progress.',
    runRate: currentInnings?.legalBalls
      ? ((currentInnings.runs * 6) / currentInnings.legalBalls).toFixed(2)
      : '0.00',
    target: innings.length > 1 ? String(innings[0].runs + 1) : '--',
    currentInnings: currentInnings
      ? `${currentInnings.inningsNumber}${currentInnings.inningsNumber === 1 ? 'st' : 'nd'} innings`
      : '--',
    batsmen: [],
    bowlers: [],
  }
}

/* Live first, then soonest upcoming, then latest completed. */
function sortMatches(list) {
  const order = { live: 0, upcoming: 1, completed: 2 }

  return [...list].sort((a, b) => {
    if (order[a.status] !== order[b.status]) {
      return order[a.status] - order[b.status]
    }
    if (a.status === 'upcoming') return a.scheduledAt - b.scheduledAt
    return b.scheduledAt - a.scheduledAt
  })
}

function getDismissalText(player) {
  const type = player?.dismissal_type

  if (!type) return 'Not out'

  const bowler = player.dismissed_by_name || player.bowler_name
  const fielder = player.fielder_name

  switch (type) {
    case 'bowled':
      return `b ${bowler || '—'}`
    case 'caught':
      return `c ${fielder || '—'} b ${bowler || '—'}`
    case 'lbw':
      return `lbw b ${bowler || '—'}`
    case 'run_out':
      return fielder ? `run out (${fielder})` : 'run out'
    case 'stumped':
      return `st ${fielder || '—'} b ${bowler || '—'}`
    case 'hit_wicket':
      return `hit wicket b ${bowler || '—'}`
    case 'retired_out':
      return 'retired out'
    case 'obstructing_field':
      return 'obstructing the field'
    case 'hit_ball_twice':
      return 'hit the ball twice'
    case 'timed_out':
      return 'timed out'
    default:
      return type.replaceAll('_', ' ')
  }
}

const filters = [
  { label: 'Live', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
]

const emptyMessages = {
  live: {
    title: 'No live matches right now',
    text: 'Check the upcoming tab to see what is next.',
  },
  upcoming: {
    title: 'No upcoming matches',
    text: 'New fixtures will appear here once they are scheduled.',
  },
  completed: {
    title: 'No completed matches yet',
    text: 'Results will appear here after matches finish.',
  },
}

/* ------------------------------------------------------------------
   Hero scoreboard
------------------------------------------------------------------ */

function ScoreDigits({ value, className = '' }) {
  return (
    <span className={`ls-score-digits ${className}`} aria-label={String(value)}>
      {String(value ?? '--').split('').map((digit, index) => (
        <span
          className={`ls-score-digit ${digit === '.' ? 'is-dot' : ''}`}
          key={`${index}-${digit}`}
          aria-hidden="true"
        >
          {digit}
        </span>
      ))}
    </span>
  )
}

function LiveScoreboard({ match, nextMatch, onViewDetails }) {
  if (!match) {
    return (
      <div className="ls-board ls-board-empty">
        <strong>No live match right now</strong>
        <p>
          {nextMatch
            ? `Next up: ${nextMatch.team1.short} vs ${nextMatch.team2.short}, ${nextMatch.date} at ${nextMatch.time}`
            : 'The next fixture will appear here when it is scheduled.'}
        </p>
      </div>
    )
  }

  const battingTeam = match.team1.batting
    ? match.team1
    : match.team2.batting
      ? match.team2
      : match.team1.score
        ? match.team1
        : match.team2

  const otherTeam = battingTeam === match.team1 ? match.team2 : match.team1
  const [runs = '0', wickets = '0'] = (battingTeam.score || '0/0').split('/')

  return (
    <div className="ls-board">
      <div className="ls-board-head">
        <span className="ls-board-title" title={match.tournament}>
          {match.tournament}
        </span>
        <span className="ls-board-live">
          <i />
          Live
        </span>
      </div>

      <div className="ls-board-main">
        <div className="ls-board-team">
          <span className="ls-board-plate">{battingTeam.short}</span>
          <small>batting</small>
        </div>

        <div
          className="ls-board-score"
          key={`${match.id}-${battingTeam.score}`}
        >
          <ScoreDigits value={runs} />
          <span className="ls-board-slash">/</span>
          <ScoreDigits value={wickets} />
        </div>

        <div className="ls-board-overs" key={`${match.id}-${battingTeam.overs}`}>
          <small>Overs</small>
          <ScoreDigits value={battingTeam.overs || '0.0'} className="is-small" />
        </div>
      </div>

      <div className="ls-board-stats">
        <div>
          <small>Run rate</small>
          <b>{match.runRate}</b>
        </div>
        <div>
          <small>Target</small>
          <b>{match.target}</b>
        </div>
        <div>
          <small>{otherTeam.short}</small>
          <b>{otherTeam.score ? otherTeam.score : 'Yet to bat'}</b>
        </div>
      </div>

      <div className="ls-board-foot">
        <span>
          {match.format} · {match.venue}
        </span>
        <button
          type="button"
          className="ls-board-link"
          onClick={() => onViewDetails(match)}
        >
          Scorecard
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   Match card
------------------------------------------------------------------ */

function MatchCard({ match, onViewDetails }) {
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'

  return (
    <article className={`ls-card ls-card-${match.status}`}>
      <header className="ls-card-top">
        <span className="ls-card-tournament" title={match.tournament}>
          {match.tournament}
        </span>

        <span className={`ls-status ls-status-${match.status}`}>
          {isLive && <i className="ls-live-pulse" />}
          {match.status}
        </span>
      </header>

      <p className="ls-card-meta">
        {match.format} · {match.date}
        {isUpcoming ? ` · ${match.time}` : ''}
      </p>

      <div className="ls-teams">
        {[match.team1, match.team2].map((team, index) => (
          <div
            className={`ls-team-row ${team.winner ? 'is-winner' : ''}`}
            key={`${team.short}-${index}`}
          >
            <div className="ls-team-identity">
              <span className="ls-team-badge">{team.short}</span>
              <span className="ls-team-name">{team.name}</span>
              {isLive && team.batting && (
                <span className="ls-batting-tag">Batting</span>
              )}
            </div>

            {isUpcoming ? (
              <span className="ls-team-pending">vs</span>
            ) : (
              <div className="ls-team-score">
                <strong className={team.score ? '' : 'is-muted'}>
                  {team.score || (isLive ? 'Yet to bat' : '—')}
                </strong>
                {team.overs && <span>{team.overs} ov</span>}
              </div>
            )}
          </div>
        ))}
      </div>

      {isLive && (
        <div className="ls-live-summary">
          <span>
            RR <b>{match.runRate}</b>
          </span>
          {match.target !== '--' && (
            <span>
              Target <b>{match.target}</b>
            </span>
          )}
          <span>
            <b>{match.currentInnings}</b>
          </span>
        </div>
      )}

      <footer className="ls-card-footer">
        <p>{isUpcoming ? `Starts at ${match.time}` : match.result}</p>

        <button
          type="button"
          className="ls-details-btn"
          onClick={() => onViewDetails(match)}
        >
          {isUpcoming ? 'Details' : 'Scorecard'}
          <span aria-hidden="true">›</span>
        </button>
      </footer>
    </article>
  )
}

/* ------------------------------------------------------------------
   Details modal
------------------------------------------------------------------ */

function FallOfWickets({ wickets }) {
  if (!wickets?.length) return null

  return (
    <div className="ls-fall-of-wickets">
      <h4>Fall of wickets</h4>

      <div className="ls-fow-list">
        {wickets.map((wicket) => (
          <div
            className="ls-fow-item"
            key={`${wicket.wicket_number}-${wicket.player_id}`}
          >
            <div className="ls-fow-wicket">
              <strong>
                {wicket.wicket_number}-{wicket.team_score}
              </strong>
              <span>{wicket.display_name || wicket.full_name}</span>
            </div>

            <div className="ls-fow-details">
              <span>
                Over {wicket.over_number}.{wicket.ball_in_over}
              </span>
              <span>
                {getDismissalText({
                  dismissal_type: wicket.dismissal_type,
                  dismissed_by_name: wicket.bowler_name,
                  bowler_name: wicket.bowler_name,
                  fielder_name: wicket.fielder_name,
                })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MatchDetails({ match, scorecardState, onClose }) {
  useEffect(() => {
    if (!match) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [match?.id, onClose]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!match) return null

  const { data: scorecard, loading, error } = scorecardState
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'

  const playerOfMatch = scorecard?.playerOfMatch

  const playerOfMatchBatting = scorecard?.innings
    ?.flatMap((innings) => innings.batting || [])
    .find((player) => player.player_id === playerOfMatch?.player_id)

  const playerOfMatchBowling = scorecard?.innings
    ?.flatMap((innings) => innings.bowling || [])
    .find((player) => player.player_id === playerOfMatch?.player_id)

  return (
    <div className="ls-modal-backdrop" onClick={onClose}>
      <section
        className="ls-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ls-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ls-modal-header">
          <div>
            <h2 id="ls-detail-title">
              {match.team1.short} vs {match.team2.short}
            </h2>
            <div className="ls-modal-meta">
              {match.tournament} · {match.date} · {match.format}
            </div>
          </div>

          <button
            type="button"
            className="ls-close-btn"
            onClick={onClose}
            aria-label="Close match details"
          >
            ×
          </button>
        </div>

        <div className="ls-modal-score">
          {[match.team1, match.team2].map((team, index) => (
            <div className="ls-modal-team" key={`${team.short}-${index}`}>
              <div className="ls-team-badge">{team.short}</div>
              <strong>{team.name}</strong>

              {team.score ? (
                <>
                  <b>{team.score}</b>
                  <span>{team.overs} overs</span>
                </>
              ) : (
                <span>Yet to bat</span>
              )}
            </div>
          ))}
        </div>

        {isUpcoming ? (
          <div className="ls-detail-message">
            <h3>{match.time}</h3>
            <p>{match.venue}</p>
            <p>The full scorecard will be available when the match begins.</p>
          </div>
        ) : (
          <>
            <div className="ls-detail-result">
              {isLive ? 'Live match' : 'Match result'}
              <strong>{match.result}</strong>
            </div>

            {loading && (
              <div className="ls-detail-message">
                <h3>Loading scorecard…</h3>
                <p>Fetching the latest match statistics.</p>
              </div>
            )}

            {error && (
              <div className="ls-detail-message">
                <h3>Unable to load scorecard</h3>
                <p>{error}</p>
              </div>
            )}

            {scorecard?.innings?.map((innings) => (
              <div className="ls-detail-section" key={innings.inningsId}>
                <h3>
                  {innings.battingTeamName} — Innings {innings.inningsNumber}
                </h3>

                <p className="ls-innings-line">
                  {innings.score.runs}/{innings.score.wickets}
                  {' · '}
                  {innings.score.overs} overs
                  {' · '}
                  Run rate: {innings.score.runRate}
                </p>

                <h4>Batting</h4>

                <div className="ls-detail-table-wrap">
                  <table className="ls-detail-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Dismissal</th>
                        <th>R</th>
                        <th>B</th>
                        <th>4s</th>
                        <th>6s</th>
                        <th>SR</th>
                      </tr>
                    </thead>

                    <tbody>
                      {innings.batting.map((player) => (
                        <tr key={player.player_id}>
                          <td>{player.display_name || player.full_name}</td>
                          <td className="ls-dismissal-cell">
                            {getDismissalText(player)}
                          </td>
                          <td>{player.runs_scored}</td>
                          <td>{player.balls_faced}</td>
                          <td>{player.fours}</td>
                          <td>{player.sixes}</td>
                          <td>{player.strikeRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <FallOfWickets wickets={innings.fallOfWickets} />

                <h4>Bowling</h4>

                <div className="ls-detail-table-wrap">
                  <table className="ls-detail-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Overs</th>
                        <th>Runs</th>
                        <th>Wickets</th>
                        <th>Economy</th>
                      </tr>
                    </thead>

                    <tbody>
                      {innings.bowling.map((player) => (
                        <tr key={player.player_id}>
                          <td>{player.display_name || player.full_name}</td>
                          <td>{player.overs}</td>
                          <td>{player.runs_conceded}</td>
                          <td>{player.wickets_taken}</td>
                          <td>{player.economy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="ls-extras">
                  Extras: {innings.extras.total}
                  {' (Byes: '}{innings.extras.byes}
                  {', Leg byes: '}{innings.extras.legByes}
                  {', Wides: '}{innings.extras.wides}
                  {', No-balls: '}{innings.extras.noBalls}{')'}
                </p>
              </div>
            ))}
          </>
        )}

        {playerOfMatch && (
          <div className="ls-detail-result">
            Player of the match
            <strong>
              {playerOfMatch.display_name || playerOfMatch.full_name}
            </strong>

            {playerOfMatchBatting && (
              <p>
                Batting: {playerOfMatchBatting.runs_scored} runs (
                {playerOfMatchBatting.balls_faced} balls)
                {' · '}4s: {playerOfMatchBatting.fours}
                {' · '}6s: {playerOfMatchBatting.sixes}
                {' · '}SR: {playerOfMatchBatting.strikeRate}
              </p>
            )}

            {playerOfMatchBowling && (
              <p>
                Bowling: {playerOfMatchBowling.wickets_taken}/
                {playerOfMatchBowling.runs_conceded}
                {' · '}Overs: {playerOfMatchBowling.overs}
                {' · '}Economy: {playerOfMatchBowling.economy}
              </p>
            )}
          </div>
        )}

        <div className="ls-modal-venue">
          <span>Venue</span>
          <strong>{match.venue}</strong>
        </div>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------
   Page
------------------------------------------------------------------ */

const REFRESH_DEBOUNCE_MS = 400
const REFRESH_POLL_MS = 30000

function LiveScores() {
  const [userFilter, setUserFilter] = useState(null)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const [selectedId, setSelectedId] = useState(null)
  const [scorecardState, setScorecardState] = useState({
    data: null,
    loading: false,
    error: '',
  })

  const requestCounter = useRef(0)

  /* ---- Match list: socket + debounced refresh + polling fallback ---- */
  useEffect(() => {
    let active = true
    let debounceTimer = null

    const refreshMatches = async () => {
      const requestId = ++requestCounter.current

      try {
        const [fixtures, liveData] = await Promise.all([
          getAllTournamentFixtures(),
          getLiveMatches(),
        ])

        // Ignore unmounted pages and out-of-order (stale) responses.
        if (!active || requestId !== requestCounter.current) return

        const liveMatches = liveData.map(normalizeLiveMatch)
        const liveIds = new Set(liveMatches.map((match) => String(match.id)))

        // Live data is the source of truth for running matches; fixtures
        // fill in everything else (and any in-progress match the live
        // feed did not return).
        const otherMatches = fixtures
          .filter((match) => !liveIds.has(String(match.id)))
          .map(normalizeFixture)
          .filter(Boolean)

        setMatches(sortMatches([...liveMatches, ...otherMatches]))
        setError('')
        setRefreshTick((tick) => tick + 1)
      } catch (err) {
        if (active && requestId === requestCounter.current) {
          setError(err.message || 'Unable to load match information.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    // Socket events can arrive in bursts (one per ball), so batch them.
    const scheduleRefresh = () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(refreshMatches, REFRESH_DEBOUNCE_MS)
    }

    const onVisibilityChange = () => {
      if (!document.hidden) refreshMatches()
    }

    refreshMatches()

    const socket = connectScoreSocket(scheduleRefresh)

    // Safety net in case the socket drops silently.
    const pollTimer = setInterval(() => {
      if (!document.hidden) refreshMatches()
    }, REFRESH_POLL_MS)

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      active = false
      clearTimeout(debounceTimer)
      clearInterval(pollTimer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      socket?.disconnect?.()
    }
  }, [])

  /* ---- Derived data ---- */
  const counts = useMemo(
    () => ({
      live: matches.filter((match) => match.status === 'live').length,
      upcoming: matches.filter((match) => match.status === 'upcoming').length,
      completed: matches.filter((match) => match.status === 'completed').length,
    }),
    [matches]
  )

  // Live matches take priority: until the visitor picks a tab, show live
  // if there is any, otherwise upcoming, otherwise completed.
  const defaultFilter = counts.live
    ? 'live'
    : counts.upcoming
      ? 'upcoming'
      : 'completed'

  const activeFilter = userFilter || defaultFilter

  const filteredMatches = useMemo(
    () => matches.filter((match) => match.status === activeFilter),
    [activeFilter, matches]
  )

  const liveMatch = matches.find((match) => match.status === 'live')
  const nextMatch = matches.find((match) => match.status === 'upcoming')

  /* ---- Scorecard modal ---- */
  const selectedMatch = useMemo(
    () => matches.find((match) => match.id === selectedId) || null,
    [matches, selectedId]
  )

  const selectedStatus = selectedMatch?.status
  // Live scorecards re-fetch whenever the match list refreshes.
  const scorecardTick = selectedStatus === 'live' ? refreshTick : 0

  useEffect(() => {
    if (!selectedId || !selectedStatus || selectedStatus === 'upcoming') {
      return undefined
    }

    let active = true

    getMatchScorecard(selectedId)
      .then((data) => {
        if (active) setScorecardState({ data, loading: false, error: '' })
      })
      .catch((err) => {
        if (!active) return
        setScorecardState((current) => ({
          ...current,
          loading: false,
          // Keep showing the last good scorecard on a background failure.
          error: current.data
            ? ''
            : err.message || 'Unable to load the scorecard.',
        }))
      })

    return () => {
      active = false
    }
  }, [selectedId, selectedStatus, scorecardTick])

  const handleViewDetails = (match) => {
    setScorecardState({
      data: null,
      loading: match.status !== 'upcoming',
      error: '',
    })
    setSelectedId(match.id)
  }

  const closeDetails = () => setSelectedId(null)

  const statusLabel = loading
    ? 'Loading'
    : error
      ? 'Connection error'
      : 'Updates automatically'

  return (
    <div className="ls-page">
      <Navbar />

      <main>
        <section className="ls-hero">
          <div className="ls-container ls-hero-content">
            <div className="ls-hero-copy">
              <h1>
                Every match. <span>Every moment.</span>
              </h1>

              <p>
                Live scores, fixtures and results from the BCCUC cricket
                community.
              </p>

              <div className="ls-hero-stats">
                <div>
                  <strong>{counts.live}</strong>
                  <span>Live</span>
                </div>
                <div>
                  <strong>{counts.upcoming}</strong>
                  <span>Upcoming</span>
                </div>
                <div>
                  <strong>{counts.completed}</strong>
                  <span>Completed</span>
                </div>
              </div>
            </div>

            <div className="ls-board-wrap">
              <LiveScoreboard
                match={liveMatch}
                nextMatch={nextMatch}
                onViewDetails={handleViewDetails}
              />
            </div>
          </div>
        </section>

        <section className="ls-container ls-content">
          <div className="ls-section-heading">
            <h2>Match centre</h2>

            <span className={`ls-data-label ${error ? 'ls-data-error' : ''}`}>
              <span />
              {statusLabel}
            </span>
          </div>

          <div className="ls-filter-bar" role="tablist" aria-label="Filter matches">
            {filters.map((filter) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.value}
                className={activeFilter === filter.value ? 'is-active' : ''}
                key={filter.value}
                onClick={() => setUserFilter(filter.value)}
              >
                {filter.value === 'live' && counts.live > 0 && (
                  <i className="ls-live-pulse" />
                )}
                {filter.label}
                <span>{counts[filter.value]}</span>
              </button>
            ))}
          </div>

          {loading && matches.length === 0 ? (
            <div className="ls-empty-state">
              <h3>Loading matches…</h3>
              <p>Fetching the latest scores and fixtures.</p>
            </div>
          ) : filteredMatches.length > 0 ? (
            <div className="ls-match-grid">
              {filteredMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          ) : (
            <div className="ls-empty-state">
              <h3>
                {error && matches.length === 0
                  ? 'Unable to load matches'
                  : emptyMessages[activeFilter].title}
              </h3>
              <p>
                {error && matches.length === 0
                  ? error
                  : emptyMessages[activeFilter].text}
              </p>
            </div>
          )}

          <div className="ls-bottom-banner">
            <div>
              <h2>More than just watching cricket.</h2>
              <p>
                Become a BCCUC member and take part in tournament management
                and live score updates.
              </p>
            </div>

            <Link to="/register" className="ls-bottom-btn">
              Become a member <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      <MatchDetails
        match={selectedMatch}
        scorecardState={scorecardState}
        onClose={closeDetails}
      />
    </div>
  )
}

export default LiveScores
