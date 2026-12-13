import { useEffect, useMemo, useState } from 'react'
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

  return {
    id: match.id,
    status,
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
      ? `${currentInnings.innings_number}${currentInnings.innings_number === 1 ? 'st' : 'nd'} Innings`
      : '--',
    batsmen: [],
    bowlers: [],
    scorecard: null,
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

  return {
    id: match.match_id,
    status: 'live',
    format: match.match_format || 'Cricket',
    tournament: match.tournament_name || 'BCCUC Tournament',
    date: formatMatchDate(match.scheduled_at),
    time: formatMatchTime(match.scheduled_at),
    venue: match.venue || 'Venue to be announced',
    team1: normalizeTeam(
      teams[0],
      innings.map((item) => ({
        batting_team_id: item.battingTeamId,
        runs: item.runs,
        wickets: item.wickets,
        legal_balls: item.legalBalls,
        is_completed: item.isCompleted,
      })),
      currentInnings?.battingTeamId === teams[0].id
    ),
    team2: normalizeTeam(
      teams[1],
      innings.map((item) => ({
        batting_team_id: item.battingTeamId,
        runs: item.runs,
        wickets: item.wickets,
        legal_balls: item.legalBalls,
        is_completed: item.isCompleted,
      })),
      currentInnings?.battingTeamId === teams[1].id
    ),
    result: 'Live match in progress.',
    runRate: currentInnings?.legalBalls
      ? (
          (currentInnings.runs * 6) /
          currentInnings.legalBalls
        ).toFixed(2)
      : '0.00',
    target: innings.length > 1
      ? String(innings[0].runs + 1)
      : '--',
    currentInnings: currentInnings
      ? `${currentInnings.inningsNumber}${currentInnings.inningsNumber === 1 ? 'st' : 'nd'} Innings`
      : '--',
    batsmen: [],
    bowlers: [],
    scorecard: null,
  }
}

function getDismissalText(player) {
  const type = player?.dismissal_type

  if (!type) return 'Not out'

  const bowler =
    player.dismissed_by_name ||
    player.bowler_name

  const fielder = player.fielder_name

  switch (type) {
    case 'bowled':
      return `b ${bowler || '—'}`

    case 'caught':
      return `c ${fielder || '—'} b ${bowler || '—'}`

    case 'lbw':
      return `lbw b ${bowler || '—'}`

    case 'run_out':
      return fielder
        ? `run out (${fielder})`
        : 'run out'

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
  { label: 'All matches', value: 'all' },
  { label: 'Live', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
]

function ScoreDigits({ value, className = '' }) {
  return (
    <span
      className={`ls-score-digits ${className}`}
      aria-label={String(value)}
    >
      {String(value ?? '--').split('').map((digit, index) => (
        <span
          className="ls-score-digit"
          key={`${index}-${digit}`}
        >
          {digit}
        </span>
      ))}
    </span>
  )
}

function LiveScoreboard({ match }) {
  if (!match) {
    return (
      <div className="ls-scoreboard ls-scoreboard-empty">
        <span className="ls-board-label">BCCUC MATCH CENTRE</span>
        <h2>No live match currently</h2>
        <p>The next fixture will appear here when available.</p>
      </div>
    )
  }

  const battingTeam = match.team1.batting
    ? match.team1
    : match.team2

  const [runs = '--', wickets = '--'] =
    (battingTeam.score || '--/--').split('/')

  const topBatter = match.batsmen?.[0]
  const currentBowler = match.bowlers?.[0]

  return (
    <div className="ls-scoreboard-wrap">
      <div className="ls-scoreboard">
        <div className="ls-scoreboard-header">
          <span>BCCUC CRICKET</span>
          <span className="ls-board-live">
            <i />
            LIVE
          </span>
        </div>

        <div className="ls-board-teams">
          <div>
            <span className="ls-board-team-number">NO. 5</span>
            <strong>{match.team1.short}</strong>
          </div>

          <span className="ls-board-vs">VS</span>

          <div>
            <span className="ls-board-team-number">NO. 4</span>
            <strong>{match.team2.short}</strong>
          </div>
        </div>

        <div className="ls-board-total">
          <span className="ls-board-heading">TOTAL</span>

          <div
            className="ls-board-main-score"
            key={`${match.id}-${battingTeam.score}-${battingTeam.overs}`}
          >
            <ScoreDigits value={runs} />
            <span className="ls-board-slash">/</span>
            <ScoreDigits value={wickets} />
          </div>

          <span className="ls-board-batting-team">
            {battingTeam.name} BATTING
          </span>
        </div>

        <div className="ls-board-details">
          <div className="ls-board-detail">
            <span className="ls-board-heading">FOR</span>
            <div>
              <ScoreDigits value={wickets} />
              <small>WKTS</small>
            </div>
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">OVERS</span>
            <ScoreDigits value={battingTeam.overs || '0.0'} />
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">RUN RATE</span>
            <ScoreDigits value={match.runRate || '--'} />
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">TARGET</span>
            <ScoreDigits value={match.target || '--'} />
          </div>
        </div>

        <div className="ls-board-player-details">
          <div>
            <span className="ls-board-heading">LAST MAN / BATTER</span>
            <strong>
              {topBatter
                ? `${topBatter.name} ${topBatter.runs} (${topBatter.balls})`
                : 'Details unavailable'}
            </strong>
          </div>

          <div>
            <span className="ls-board-heading">BOWLER</span>
            <strong>
              {currentBowler
                ? `${currentBowler.name} ${currentBowler.wickets}/${currentBowler.runs}`
                : 'Details unavailable'}
            </strong>
          </div>
        </div>

        <div className="ls-board-footer">
          <span>{match.tournament}</span>
          <span>{match.format} · {match.venue}</span>
        </div>

        <div className="ls-board-match-summary">
          {match.result}
        </div>
      </div>
    </div>
  )
}

function MatchCard({ match, onViewDetails }) {
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const isCompleted = match.status === 'completed'

  return (
    <article className="ls-match-card">
      <div className="ls-match-top">
        <div className="ls-match-tournament">
          <span className="ls-tournament-dot" />
          {match.tournament}
        </div>

        <div className={`ls-status ls-status-${match.status}`}>
          {isLive && <span className="ls-live-pulse" />}
          {match.status}
        </div>
      </div>

      <div className="ls-match-meta">
        <span>{match.format}</span>
        <span>{match.date}</span>
        {isUpcoming && <span>{match.time}</span>}
      </div>

      <div className="ls-teams">
        {[match.team1, match.team2].map((team) => (
          <div className="ls-team-row" key={team.short}>
            <div className="ls-team-identity">
              <div className="ls-team-badge">{team.short}</div>
              <strong>{team.name}</strong>
            </div>

            {isUpcoming ? (
              <span className="ls-team-pending">VS</span>
            ) : (
              <div className="ls-team-score">
                <strong>{team.score}</strong>
                <span>{team.overs} overs</span>
              </div>
            )}

            {isLive && team.batting && (
              <span className="ls-batting-indicator">
                Batting
              </span>
            )}
          </div>
        ))}
      </div>

      {isLive && (
        <div className="ls-live-summary">
          <div>
            <span>Current run rate</span>
            <strong>{match.runRate}</strong>
          </div>

          <div>
            <span>Innings</span>
            <strong>{match.currentInnings}</strong>
          </div>
        </div>
      )}

      <div className="ls-match-footer">
        <p>
          {isLive || isCompleted
            ? match.result
            : `Match starts at ${match.time}`}
        </p>

        <button
          type="button"
          className="ls-details-btn"
          onClick={() => onViewDetails(match)}
        >
          {isLive || isCompleted
            ? 'View scorecard'
            : 'Match details'}
          <span>→</span>
        </button>
      </div>
    </article>
  )
}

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

              <span>
                {wicket.display_name || wicket.full_name}
              </span>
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

function MatchDetails({ match, onClose }) {
  if (!match) return null

  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'

  const playerOfMatch = match.scorecard?.playerOfMatch

  const playerOfMatchBatting = match.scorecard?.innings
    ?.flatMap((innings) => innings.batting || [])
    .find((player) => player.player_id === playerOfMatch?.player_id)

  const playerOfMatchBowling = match.scorecard?.innings
    ?.flatMap((innings) => innings.bowling || [])
    .find((player) => player.player_id === playerOfMatch?.player_id)

  return (
    <div
      className="ls-modal-backdrop"
      onClick={onClose}
    >
      <section
        className="ls-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ls-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ls-modal-header">
          <div>
            <span className="ls-kicker">MATCH CENTRE</span>
            <h2 id="ls-detail-title">Match details</h2>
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

        <div className="ls-modal-meta">
          {match.tournament} · {match.date} · {match.format}
        </div>

        <div className="ls-modal-score">
          {[match.team1, match.team2].map((team) => (
            <div className="ls-modal-team" key={team.short}>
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
            <span className="ls-kicker">UPCOMING FIXTURE</span>
            <h3>{match.time}</h3>
            <p>{match.venue}</p>
            <p>
              Full scorecard will be available when the match begins.
            </p>
          </div>
        ) : (
          <>
            <div className="ls-detail-result">
              {isLive ? 'LIVE MATCH' : 'MATCH RESULT'}
              <strong>{match.result}</strong>
            </div>

            {match.scorecardLoading && (
              <div className="ls-detail-message">
                <h3>Loading scorecard...</h3>
                <p>Fetching the latest match statistics.</p>
              </div>
            )}

            {match.scorecardError && (
              <div className="ls-detail-message">
                <h3>Unable to load scorecard</h3>
                <p>{match.scorecardError}</p>
              </div>
            )}

            {match.scorecard?.innings?.map((innings) => (
              <div className="ls-detail-section" key={innings.inningsId}>
                <h3>
                  {innings.battingTeamName} — Innings {innings.inningsNumber}
                </h3>

                <p>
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
                          <td>
                            {player.display_name || player.full_name}
                          </td>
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
                          <td>
                            {player.display_name || player.full_name}
                          </td>
                          <td>{player.overs}</td>
                          <td>{player.runs_conceded}</td>
                          <td>{player.wickets_taken}</td>
                          <td>{player.economy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p>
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
            PLAYER OF THE MATCH
            <strong>
              {playerOfMatch.display_name || playerOfMatch.full_name}
            </strong>

            {playerOfMatchBatting && (
              <p>
                Batting: {playerOfMatchBatting.runs_scored} runs
                ({playerOfMatchBatting.balls_faced} balls)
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
          <span>VENUE</span>
          <strong>{match.venue}</strong>
        </div>
      </section>
    </div>
  )
}

function LiveScores() {
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleViewDetails = async (match) => {
    setSelectedMatch({
      ...match,
      scorecard: null,
      scorecardLoading: match.status !== 'upcoming',
      scorecardError: '',
    })

    if (match.status === 'upcoming') return

    try {
      const scorecard = await getMatchScorecard(match.id)

      setSelectedMatch((current) =>
        current?.id === match.id
          ? {
              ...current,
              scorecard,
              scorecardLoading: false,
            }
          : current
      )
    } catch (err) {
      setSelectedMatch((current) =>
        current?.id === match.id
          ? {
              ...current,
              scorecardLoading: false,
              scorecardError:
                err.message || 'Unable to load the scorecard.',
            }
          : current
      )
    }
  }

  useEffect(() => {
    let active = true

    const refreshMatches = async () => {
      try {
        const [fixtures, liveData] = await Promise.all([
          getAllTournamentFixtures(),
          getLiveMatches(),
        ])

        if (!active) return

        const scheduledAndCompleted = fixtures
          .filter((match) => match.status !== 'in_progress')
          .map(normalizeFixture)
          .filter(Boolean)

        const liveMatches = liveData.map(normalizeLiveMatch)

        setMatches([...liveMatches, ...scheduledAndCompleted])
        setError('')
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load match information.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    refreshMatches()

    const socket = connectScoreSocket(() => {
      refreshMatches()
    })

    return () => {
      active = false
      socket.disconnect()
    }
  }, [])

  const filteredMatches = useMemo(() => {
    if (activeFilter === 'all') return matches

    return matches.filter(
      (match) => match.status === activeFilter
    )
  }, [activeFilter, matches])

  const liveCount = matches.filter(
    (match) => match.status === 'live'
  ).length

  const upcomingCount = matches.filter(
    (match) => match.status === 'upcoming'
  ).length

  const completedCount = matches.filter(
    (match) => match.status === 'completed'
  ).length

  const liveMatch = matches.find(
    (match) => match.status === 'live'
  )

  return (
    <div className="ls-page">
      <Navbar />

      <main>
        <section className="ls-hero">
          <div className="ls-hero-glow" />

          <div className="ls-container ls-hero-content">
            <div className="ls-hero-copy">
              <span className="ls-kicker">
                BCCUC MATCH CENTRE
              </span>

              <h1>
                Every match.
                <br />
                <span>Every moment.</span>
              </h1>

              <p>
                Follow the action, track match scores and stay connected
                with every game in the BCCUC cricket community.
              </p>

              <div className="ls-hero-stats">
                <div>
                  <strong>{liveCount}</strong>
                  <span>Live matches</span>
                </div>

                <div>
                  <strong>{upcomingCount}</strong>
                  <span>Upcoming</span>
                </div>

                <div>
                  <strong>{completedCount}</strong>
                  <span>Completed</span>
                </div>
              </div>
            </div>

            <LiveScoreboard match={liveMatch} />
          </div>
        </section>

        <section className="ls-container ls-content">
          <div className="ls-section-heading">
            <div>
              <span className="ls-kicker">FOLLOW THE ACTION</span>
              <h2>Match centre.</h2>
              <p>
                Scores, fixtures and results from across the competition.
              </p>
            </div>

            <span className={`ls-data-label ${error ? 'ls-data-error' : ''}`}>
              <span />
              {loading
                ? 'Loading match data'
                : error
                  ? 'Connection error'
                  : 'Live database'}
            </span>
          </div>

          <div
            className="ls-filter-bar"
            role="tablist"
            aria-label="Filter matches"
          >
            {filters.map((filter) => {
              const count =
                filter.value === 'all'
                  ? matches.length
                  : matches.filter(
                      (match) => match.status === filter.value
                    ).length

              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === filter.value}
                  className={
                    activeFilter === filter.value ? 'is-active' : ''
                  }
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                >
                  {filter.label}
                  <span>{count}</span>
                </button>
              )
            })}
          </div>

          {filteredMatches.length > 0 ? (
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
              <h3>No matches found</h3>
              <p>
                There are no matches in this category right now.
              </p>
            </div>
          )}

          <div className="ls-bottom-banner">
            <div>
              <span className="ls-kicker">BE PART OF THE GAME</span>
              <h2>More than just watching cricket.</h2>
              <p>
                Become a BCCUC member and take part in tournament
                management and live score updates.
              </p>
            </div>

            <Link to="/register" className="ls-bottom-btn">
              Become a member <span>→</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      <MatchDetails
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
      />
    </div>
  )
}

export default LiveScores