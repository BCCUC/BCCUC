import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './Dashboard.css'
import { useAuth } from '../context/useAuth'
import {
  getTournaments,
  getTournamentDetails,
} from '../services/tournamentService'
import { getLiveMatches } from '../services/liveScoreService'

// Extract arrays from the response formats used by the BCCUC API.
const extractArray = (response) => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data?.data)) return response.data.data
  if (Array.isArray(response?.data?.tournaments)) return response.data.tournaments
  if (Array.isArray(response?.data?.matches)) return response.data.matches
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.tournaments)) return response.tournaments
  if (Array.isArray(response?.matches)) return response.matches
  return []
}

const extractObject = (response) => {
  return response?.data?.data ?? response?.data ?? response ?? {}
}

const getMatchId = (match) => match?.id ?? match?.match_id ?? match?.matchId

const getMatchStatus = (match) =>
  String(match?.status ?? '').toLowerCase().replace(/[\s-]+/g, '_')

const isLiveMatch = (match) => {
  const status = getMatchStatus(match)
  return ['live', 'in_progress', 'ongoing'].includes(status)
}

const isCompletedMatch = (match) => {
  const status = getMatchStatus(match)
  return ['completed', 'finished', 'complete'].includes(status)
}

const isUpcomingMatch = (match) => {
  const status = getMatchStatus(match)
  return ['scheduled', 'upcoming', 'pending', 'not_started'].includes(status)
}

const getTeamName = (match, position) => {
  const teams = Array.isArray(match?.teams) ? match.teams : []

  if (position === 'home') {
    return (
      match?.home_team_name ||
      match?.homeTeamName ||
      match?.team1_name ||
      match?.team_a_name ||
      match?.home_team?.name ||
      teams[0]?.name ||
      teams[0]?.team_name ||
      'Home team'
    )
  }

  return (
    match?.away_team_name ||
    match?.awayTeamName ||
    match?.team2_name ||
    match?.team_b_name ||
    match?.away_team?.name ||
    teams[1]?.name ||
    teams[1]?.team_name ||
    'Away team'
  )
}

const formatDate = (value) => {
  if (!value) return 'Date not set'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date not set'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const formatTime = (value) => {
  if (!value) return 'Time not set'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Time not set'

  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

const getTournamentStatus = (tournament) => {
  const status = String(tournament?.status ?? '').toLowerCase()

  if (['ongoing', 'live', 'in_progress'].includes(status)) return 'Ongoing'
  if (['completed', 'finished'].includes(status)) return 'Completed'

  return 'Upcoming'
}

function Dashboard() {
  const { member } = useAuth()

  const [competitions, setCompetitions] = useState([])
  const [allMatches, setAllMatches] = useState([])
  const [liveMatches, setLiveMatches] = useState([])
  const [selectedCompetition, setSelectedCompetition] = useState('')

  const [loading, setLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    let cancelled = false

    const loadDashboard = async () => {
      setLoading(true)
      setDashboardError('')

      try {
        // Fetch the real tournament list from the backend.
        const tournamentResponse = await getTournaments({
          page: 1,
          limit: 100,
        })

        const tournamentRows = extractArray(tournamentResponse)

        // Fetch the details of each tournament to get its teams and fixtures.
        const detailResults = await Promise.allSettled(
          tournamentRows.map((tournament) =>
            getTournamentDetails(tournament.id)
          )
        )

        const loadedCompetitions = []
        const loadedMatches = []

        detailResults.forEach((result, index) => {
          if (result.status !== 'fulfilled') return

          const detail = extractObject(result.value)
          const tournament = detail.tournament || tournamentRows[index]
          const teams = Array.isArray(detail.teams) ? detail.teams : []
          const matches = Array.isArray(detail.matches) ? detail.matches : []

          loadedCompetitions.push({
            ...tournament,
            teams,
            matches,
          })

          matches.forEach((match) => {
            loadedMatches.push({
              ...match,
              tournament_id:
                match.tournament_id || tournament.id,
              tournament_name:
                match.tournament_name ||
                tournament.name ||
                tournament.short_name ||
                'Competition',
            })
          })
        })

        // The live endpoint is fetched separately so the dashboard can
        // identify matches that members may need to resume.
        let liveRows = []

        try {
          const liveResponse = await getLiveMatches()
          liveRows = extractArray(liveResponse)
        } catch (liveError) {
          // Tournament details still provide the fixture data if this
          // separate live-match request is temporarily unavailable.
          console.warn('Could not load live matches:', liveError)
        }

        if (cancelled) return

        setCompetitions(loadedCompetitions)
        setAllMatches(loadedMatches)
        setLiveMatches(liveRows)

        setSelectedCompetition((current) => {
          if (
            current &&
            loadedCompetitions.some(
              (competition) => String(competition.id) === current
            )
          ) {
            return current
          }

          return loadedCompetitions.length
            ? String(loadedCompetitions[0].id)
            : ''
        })
      } catch (error) {
        if (cancelled) return

        console.error('Dashboard loading failed:', error)
        setDashboardError(
          error?.response?.data?.message ||
          error?.message ||
          'Unable to load dashboard information.'
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      cancelled = true
    }
  }, [])

  const activeCompetition = competitions.find(
    (competition) => String(competition.id) === selectedCompetition
  )

  const totalTeams = new Set(
    competitions.flatMap((competition) =>
      competition.teams.map((team) =>
        String(team.id ?? team.team_id ?? team.name)
      )
    )
  ).size

  const completedMatches = allMatches.filter(isCompletedMatch)
  const upcomingMatches = allMatches.filter(isUpcomingMatch)

  const visibleFixtures = upcomingMatches
    .filter(
      (match) =>
        String(match.tournament_id) === selectedCompetition
    )
    .sort(
      (a, b) =>
        new Date(a.scheduled_at || 0) -
        new Date(b.scheduled_at || 0)
    )

  // Use the tournament fixture records as the main source, and merge in
  // live endpoint records that might not yet appear in the detail response.
  const activeMatchesById = new Map()

  allMatches.filter(isLiveMatch).forEach((match) => {
    activeMatchesById.set(String(getMatchId(match)), match)
  })

  liveMatches.forEach((match) => {
    const id = getMatchId(match)
    if (!id) return

    const existing = activeMatchesById.get(String(id))

    activeMatchesById.set(String(id), {
      ...existing,
      ...match,
      id,
      tournament_name:
        match.tournament_name ||
        existing?.tournament_name ||
        'Live match',
    })
  })

  const resumableMatches = Array.from(activeMatchesById.values())

  const recentMatches = [...allMatches]
    .filter((match) => isCompletedMatch(match) || isLiveMatch(match))
    .sort(
      (a, b) =>
        new Date(b.updated_at || b.completed_at || b.scheduled_at || 0) -
        new Date(a.updated_at || a.completed_at || a.scheduled_at || 0)
    )
    .slice(0, 5)

  const memberName =
    member?.fullName ||
    member?.full_name ||
    member?.name ||
    'BCCUC Member'

  const memberStatus =
    member?.approval_status ||
    member?.membership_status ||
    member?.status

  return (
    <div className="member-dashboard">
      <Navbar />

      <main className="dashboard-main">
        <div className="dashboard-shell">

          {/* Welcome and primary action */}
          <section className="dashboard-welcome">
            <div className="dashboard-welcome-copy">
              <span className="dashboard-eyebrow">
                <span />
                BCCUC MEMBER AREA
              </span>

              <h1>
                Welcome back, <span>{memberName.split(' ')[0]}.</span>
              </h1>
              <p>Everything happening across your cricket community, in one place.</p>
            </div>

            <div className="dashboard-welcome-actions">
              <Link to="/dashboard/live-scoring" className="dashboard-primary-cta">
                <span className="dashboard-cta-icon">＋</span>
                <span>
                  <strong>Start a Match</strong>
                  <small>Open live scoring</small>
                </span>
                <b>→</b>
              </Link>

              <div className="dashboard-member-card">
                <div className="dashboard-member-avatar">
                  {memberName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <small>MEMBER ACCOUNT</small>
                  <strong>{memberName}</strong>
                  <span className="dashboard-approved">
                    <i />
                    {memberStatus || 'Member account'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Loading and error messages */}
          {loading && (
            <div className="dashboard-empty">
              <span>🏏</span>
              <strong>Loading your workspace...</strong>
              <p>Fetching competitions, fixtures and match information.</p>
            </div>
          )}

          {!loading && dashboardError && (
            <div className="dashboard-empty">
              <span>⚠️</span>
              <strong>Dashboard data could not be loaded</strong>
              <p>{dashboardError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !dashboardError && (
            <>
              {/* Live match resume section */}
              {resumableMatches.length > 0 && (
                <section className="dashboard-section dashboard-resume-section">
                  <div className="dashboard-resume-heading">
                    <div className="dashboard-resume-heading-copy">
                      <span className="dashboard-section-kicker">
                        <span className="dashboard-live-pulse" />
                        LIVE OPERATIONS
                      </span>
                      <h2>Pick up where the match left off</h2>
                      <p>Live matches ready for scoring to continue.</p>
                    </div>
                    <div className="dashboard-live-count">
                      <span className="dashboard-live-count-dot" />
                      <strong>{resumableMatches.length}</strong>
                      <span>{resumableMatches.length === 1 ? 'MATCH LIVE' : 'MATCHES LIVE'}</span>
                    </div>
                  </div>

                  <div className="dashboard-resume-grid">
                    {resumableMatches.map((match) => {
                      const matchId = getMatchId(match)
                      return (
                        <article className="dashboard-resume-card" key={matchId}>
                          <div className="dashboard-resume-card-top">
                            <span className="dashboard-resume-live"><span />LIVE NOW</span>
                            <span className="dashboard-resume-tournament">
                              {match.tournament_name || 'BCCUC competition'}
                            </span>
                          </div>
                          <div className="dashboard-resume-matchup">
                            <div className="dashboard-resume-team">
                              <span className="dashboard-resume-team-mark">1</span>
                              <strong>{getTeamName(match, 'home')}</strong>
                            </div>
                            <span className="dashboard-resume-vs">VS</span>
                            <div className="dashboard-resume-team">
                              <span className="dashboard-resume-team-mark">2</span>
                              <strong>{getTeamName(match, 'away')}</strong>
                            </div>
                          </div>
                          <div className="dashboard-resume-card-footer">
                            <span className="dashboard-resume-venue">
                              <span aria-hidden="true">⌖</span>
                              {match.venue || 'Match in progress'}
                            </span>
                            <Link
                              to={`/dashboard/live-scoring?matchId=${matchId}&resume=1`}
                              className="dashboard-resume-button"
                            >
                              Resume scoring <span aria-hidden="true">→</span>
                            </Link>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* Real statistics */}
              <section className="dashboard-stat-grid">
                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon">🏆</div>
                  <span>COMPETITIONS</span>
                  <strong>{competitions.length}</strong>
                  <small>Registered competitions</small>
                </article>

                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon">🏏</div>
                  <span>TEAMS</span>
                  <strong>{totalTeams}</strong>
                  <small>Across loaded competitions</small>
                </article>

                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon">📅</div>
                  <span>UPCOMING FIXTURES</span>
                  <strong>{upcomingMatches.length}</strong>
                  <small>Scheduled matches</small>
                </article>

                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon">📊</div>
                  <span>COMPLETED MATCHES</span>
                  <strong>{completedMatches.length}</strong>
                  <small>Completed matches</small>
                </article>
              </section>

              {/* Competitions */}
              <section className="dashboard-section">
                <div className="dashboard-section-heading">
                  <div>
                    <span className="dashboard-section-kicker">
                      YOUR COMPETITIONS
                    </span>
                    <h2>Your competitions</h2>
                  </div>

                  <Link
                    to="/tournaments"
                    className="dashboard-text-link"
                  >
                    All tournaments <span>↗</span>
                  </Link>
                </div>

                {competitions.length > 0 ? (
                  <div className="dashboard-competition-grid">
                    {competitions.map((competition, index) => {
                      const competitionId = String(competition.id)
                      const isSelected =
                        selectedCompetition === competitionId

                      const status = getTournamentStatus(competition)

                      const completed = competition.matches.filter(
                        isCompletedMatch
                      ).length

                      const total = competition.matches.length

                      const progress =
                        total > 0 ? (completed / total) * 100 : 0

                      return (
                        <button
                          type="button"
                          key={competitionId}
                          className={`dashboard-competition-card ${
                            isSelected ? 'selected' : ''
                          }`}
                          onClick={() =>
                            setSelectedCompetition(competitionId)
                          }
                          aria-pressed={isSelected}
                        >
                          <div className="dashboard-competition-top">
                            <span
                              className={`dashboard-competition-symbol ${
                                index % 2 === 0 ? 'green' : 'red'
                              }`}
                            >
                              🏆
                            </span>

                            <span
                              className={`dashboard-status ${
                                status === 'Ongoing'
                                  ? 'ongoing'
                                  : 'upcoming'
                              }`}
                            >
                              {status}
                            </span>
                          </div>

                          <span className="dashboard-competition-label">
                            {competition.short_name ||
                              competition.shortName ||
                              'COMPETITION'}
                          </span>

                          <h3>{competition.name}</h3>

                          <div className="dashboard-competition-meta">
                            <span>
                              {competition.teams.length} Teams
                            </span>
                            <span>{total} Matches</span>
                          </div>

                          <div className="dashboard-progress-track">
                            <span
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <div className="dashboard-progress-caption">
                            <span>{completed} completed</span>
                            <span>{total} total</span>
                          </div>

                          <div className="dashboard-select-indicator">
                            {isSelected
                              ? 'Selected ✓'
                              : 'View competition →'}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="dashboard-empty">
                    <span>🏆</span>
                    <strong>No competitions found</strong>
                    <p>
                      Competitions will appear here when they are available
                      in BCCUC.
                    </p>
                  </div>
                )}
              </section>

              {/* Fixtures and quick access */}
              <section className="dashboard-content-grid">
                <div className="dashboard-panel dashboard-fixtures-panel">
                  <div className="dashboard-panel-heading">
                    <div>
                      <span className="dashboard-section-kicker">
                        MATCH SCHEDULE
                      </span>
                      <h2>
                        {activeCompetition?.short_name ||
                          activeCompetition?.name ||
                          'Competition'} fixtures
                      </h2>
                    </div>

                    <span className="dashboard-panel-count">
                      {visibleFixtures.length} upcoming
                    </span>
                  </div>

                  {visibleFixtures.length > 0 ? (
                    <div className="dashboard-fixture-list">
                      {visibleFixtures.slice(0, 6).map((fixture) => {
                        const scheduledAt = fixture.scheduled_at

                        return (
                          <article
                            className="dashboard-fixture"
                            key={getMatchId(fixture)}
                          >
                            <div className="dashboard-fixture-date">
                              <strong>
                                {scheduledAt
                                  ? formatDate(scheduledAt).split(' ')[0]
                                  : 'TBD'}
                              </strong>
                              <span>
                                {scheduledAt
                                  ? formatDate(scheduledAt)
                                      .split(' ')
                                      .slice(1)
                                      .join(' ')
                                  : 'Date pending'}
                              </span>
                            </div>

                            <div className="dashboard-fixture-details">
                              <div>
                                <strong>
                                  {getTeamName(fixture, 'home')}
                                </strong>
                                <span>vs</span>
                                <strong>
                                  {getTeamName(fixture, 'away')}
                                </strong>
                              </div>

                              <small>
                                {formatTime(scheduledAt)}
                                {' · '}
                                {fixture.venue || 'Venue not set'}
                              </small>
                            </div>

                            <span className="dashboard-fixture-status">
                              Upcoming
                            </span>
                          </article>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="dashboard-empty">
                      <span>📅</span>
                      <strong>No upcoming fixtures</strong>
                      <p>
                        There are no scheduled fixtures for this competition.
                      </p>
                    </div>
                  )}

                  <Link
                    to="/tournaments"
                    className="dashboard-panel-link"
                  >
                    View all fixtures <span>→</span>
                  </Link>
                </div>

                <div className="dashboard-panel dashboard-actions-panel">
                  <span className="dashboard-section-kicker">
                    QUICK ACCESS
                  </span>

                  <h2>Explore BCCUC</h2>

                  <Link
                    to="/live-scores"
  className="dashboard-action-card"
>
  <span className="dashboard-action-icon green">📡</span>
  <span>
    <strong>Live score management</strong>
    <small>View live match scores</small>
  </span>
  <b>→</b>
</Link>

                  <Link
                    to="/tournaments"
                    className="dashboard-action-card"
                  >
                    <span className="dashboard-action-icon green">🏆</span>
                    <span>
                      <strong>Tournament overview</strong>
                      <small>
                        View competitions, fixtures and standings
                      </small>
                    </span>
                    <b>→</b>
                  </Link>

                  <Link
                    to="/player-stats"
                    className="dashboard-action-card"
                  >
                    <span className="dashboard-action-icon navy">📊</span>
                    <span>
                      <strong>Player statistics</strong>
                      <small>Explore player performances</small>
                    </span>
                    <b>→</b>
                  </Link>
                </div>
              </section>

              {/* Real recent match activity */}
              <section className="dashboard-panel dashboard-activity-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="dashboard-section-kicker">
                      MATCH HISTORY
                    </span>
                    <h2>Latest updates</h2>
                  </div>
                </div>

                {recentMatches.length > 0 ? (
                  <div className="dashboard-activity-list">
                    {recentMatches.map((match) => (
                      <article
                        className="dashboard-activity"
                        key={getMatchId(match)}
                      >
                        <span
                          className={`dashboard-activity-icon ${
                            isLiveMatch(match) ? 'score' : 'match'
                          }`}
                        >
                          {isLiveMatch(match) ? '🏏' : '📊'}
                        </span>

                        <div>
                          <strong>
                            {getTeamName(match, 'home')} vs{' '}
                            {getTeamName(match, 'away')}
                          </strong>
                          <p>
                            {match.tournament_name || 'BCCUC competition'}
                          </p>
                        </div>

                        <small>
                          {isLiveMatch(match) ? 'In progress' : 'Completed'}
                        </small>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="dashboard-empty">
                    <span>📋</span>
                    <strong>No recent match activity</strong>
                    <p>
                      Match activity will appear here as games are played.
                    </p>
                  </div>
                )}
              </section>

              <div className="dashboard-notice">
                <span>ⓘ</span>
                <p>
                  Competition, team, fixture and match information is loaded
                  from the BCCUC backend. Match scoring remains available
                  according to your member permissions.
                </p>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Dashboard