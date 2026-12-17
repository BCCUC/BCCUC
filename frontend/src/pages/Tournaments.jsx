import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import {
  getTournaments,
  getTournamentDetails,
  getTournamentStandings,
} from '../services/tournamentService'
import './Tournaments.css'

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="tournament-section-heading">
      <div>
        <span className="tournament-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
    </div>
  )
}

function CompetitionCard({ competition, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`competition-option competition-${competition.accent} ${selected ? 'competition-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <div className="competition-option-top">
        <span className={`tournament-status status-${competition.status.toLowerCase()}`}>
          {competition.status}
        </span>
        <span className="competition-option-arrow">{selected ? '✓' : '↗'}</span>
      </div>

      <div className="competition-option-icon">{competition.icon}</div>

      <span className="tournament-category">{competition.category}</span>
      <h3>{competition.name}</h3>
      <p>{competition.description}</p>

      <div className="competition-option-details">
        <div>
          <span>Format</span>
          <strong>{competition.format}</strong>
        </div>
        <div>
          <span>Teams</span>
          <strong>{competition.teams}</strong>
        </div>
        <div>
          <span>Season</span>
          <strong>{competition.season}</strong>
        </div>
      </div>

      <div className="competition-option-footer">
        <strong>{selected ? 'Currently selected' : 'View competition'}</strong>
        <span>→</span>
      </div>
    </button>
  )
}

function FixtureCard({ fixture }) {
  return (
    <article className="fixture-card">
      <div className="fixture-top">
        <span>{fixture.competition}</span>
        <span className={`fixture-status fixture-${fixture.status.toLowerCase()}`}>
          {fixture.status}
        </span>
      </div>

      <div className="fixture-match">
        <div className="fixture-team">
          <div className="fixture-team-icon">🏏</div>
          <strong>{fixture.team1}</strong>
        </div>

        <span className="fixture-vs">VS</span>

        <div className="fixture-team">
          <div className="fixture-team-icon">🏏</div>
          <strong>{fixture.team2}</strong>
        </div>
      </div>

      {fixture.result ? (
        <div className="fixture-result">{fixture.result}</div>
      ) : (
        <div className="fixture-time">
          <span>📅 {fixture.date}</span>
          <span>◷ {fixture.time}</span>
        </div>
      )}

      <div className="fixture-venue">📍 {fixture.venue}</div>
    </article>
  )
}

function formatStatus(status) {
  if (!status) return 'Unknown'

  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatMatchStatus(status) {
  const statuses = {
    scheduled: 'Upcoming',
    in_progress: 'Live',
    completed: 'Completed',
  }

  return statuses[status] || formatStatus(status)
}

function formatMatchDate(value) {
  if (!value) return 'Date to be announced'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date to be announced'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatMatchTime(value) {
  if (!value) return 'Time to be announced'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Time to be announced'

  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function Tournaments() {
  const [competitions, setCompetitions] = useState([])
  const [selectedCompetition, setSelectedCompetition] = useState('')
  const [activeTab, setActiveTab] = useState('Upcoming')
  const [competitionDetails, setCompetitionDetails] = useState(null)
  const [standingsData, setStandingsData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadCompetitions() {
      try {
        setIsLoading(true)
        setError('')

        const response = await getTournaments()

        if (!isActive) return

        const tournaments = response.data || []
        setCompetitions(tournaments)

        if (tournaments.length > 0) {
          setSelectedCompetition(String(tournaments[0].id))
        }
      } catch (err) {
        if (isActive) setError(err.message)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    loadCompetitions()

    return () => {
      isActive = false
    }
  }, [])

    useEffect(() => {
    if (!selectedCompetition) return

    let isActive = true

    async function loadCompetitionData() {
      setDetailsLoading(true)
      setCompetitionDetails(null)
      setStandingsData(null)

      const [detailsResult, standingsResult] = await Promise.allSettled([
        getTournamentDetails(selectedCompetition),
        getTournamentStandings(selectedCompetition),
      ])

      if (!isActive) return

      if (detailsResult.status === 'fulfilled') {
        setCompetitionDetails(detailsResult.value.data)
      } else {
        setError(detailsResult.reason.message)
      }

      if (standingsResult.status === 'fulfilled') {
        setStandingsData(standingsResult.value.data)
      }

      setDetailsLoading(false)
    }

    loadCompetitionData()

    return () => {
      isActive = false
    }
  }, [selectedCompetition])

  const competitionsForDisplay = competitions.map((tournament) => ({
    id: String(tournament.id),
    name: tournament.name,
    shortName: tournament.short_name || tournament.name,
    category: formatStatus(tournament.tournament_type),
    format: tournament.match_format || `${tournament.overs_per_innings} overs`,
    teams: `${Number(tournament.total_teams) || 0} Teams`,
    season: tournament.season_name || '—',
    status: formatStatus(tournament.status),
    description: tournament.description || 'Explore this BCCUC competition.',
    icon: '🏆',
    accent: 'ucpl',
  }))

  const currentCompetition = competitionsForDisplay.find(
    (competition) => competition.id === selectedCompetition,
  ) || null

  const competitionFixtures = (competitionDetails?.matches || []).map((match) => {
    const teams = match.teams || []

    return {
      id: match.id,
      competition: currentCompetition?.name || '',
      team1: teams[0]?.name || match.batting_first_team_name || 'Team to be announced',
      team2: teams[1]?.name || 'Team to be announced',
      date: formatMatchDate(match.scheduled_at),
      time: formatMatchTime(match.scheduled_at),
      venue: match.venue || 'Venue to be announced',
      status: formatMatchStatus(match.status),
      result: match.result_description || match.result_explanation || '',
    }
  })

    const filteredFixtures = competitionFixtures.filter(
    (fixture) => fixture.status === activeTab,
  )

    const pageCompetition = currentCompetition || {
    name: isLoading ? 'Loading competitions...' : 'No competitions available',
    shortName: '',
    format: '',
    season: '',
    status: 'Unknown',
  }

  return (
    <div className="tournaments-page">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="tournament-hero">
          <div className="tournament-hero-background" />

          <div className="tournament-container tournament-hero-content">
            <div className="tournament-hero-copy">
              <div className="tournament-hero-label">
                <span className="hero-label-dot" />
                BCCUC COMPETITIONS
              </div>

              <h1>
                Two competitions.
                <br />
                One passion.
                <br />
                <span>Pure cricket.</span>
              </h1>

              <p>
                Explore the official BCCUC competitions, follow the fixtures
                and results, and stay connected with every moment of the game.
              </p>

              <div className="tournament-hero-actions">
                <a href="#all-tournaments" className="tournament-btn tournament-btn-primary">
                  Explore competitions <span>↗</span>
                </a>
                <Link to="/register" className="tournament-btn tournament-btn-outline">
                  Become a member
                </Link>
              </div>

              <div className="tournament-hero-note">
                <span>🏏</span>
                The home of competitive cricket
              </div>
            </div>

            <div className="tournament-hero-visual">
              <div className="hero-visual-glow" />
              <div className="hero-trophy">🏆</div>
              <div className="hero-visual-caption">
                <span>THE BCCUC COMPETITIONS</span>
                <strong>2026 SEASON</strong>
                <small>Two stages. Countless moments.</small>
              </div>
              <div className="hero-visual-decoration decoration-one" />
              <div className="hero-visual-decoration decoration-two" />
            </div>
          </div>

          <div className="tournament-hero-bottom">
            <div className="tournament-container hero-bottom-inner">
              <span>THE GAME NEVER STOPS</span>
              <span>PLAY WITH PASSION. PLAY WITH PURPOSE.</span>
              <span>EST. BCCUC</span>
            </div>
          </div>
        </section>

        {/* Overview */}
        <section className="tournament-overview">
          <div className="tournament-container tournament-overview-grid">
            <div className="overview-intro">
              <span className="tournament-eyebrow">THE BCCUC SEASON</span>
              <h2>Two competitions. One cricket community.</h2>
              <p>Choose a competition to explore its fixtures and standings.</p>
            </div>

                        <div className="overview-stat">
              <span className="overview-stat-icon">🏆</span>
              <strong>{String(competitions.length).padStart(2, '0')}</strong>
              <span>Official competitions</span>
            </div>

            <div className="overview-stat">
              <span className="overview-stat-icon">🔴</span>
              <strong>
                {String(
                  competitions.filter((item) =>
                    ['in_progress', 'ongoing', 'live'].includes(
                      String(item.status).toLowerCase(),
                    ),
                  ).length,
                ).padStart(2, '0')}
              </strong>
              <span>Ongoing</span>
            </div>

            <div className="overview-stat">
              <span className="overview-stat-icon">📅</span>
              <strong>
                {String(
                  competitions.filter((item) =>
                    ['scheduled', 'upcoming'].includes(
                      String(item.status).toLowerCase(),
                    ),
                  ).length,
                ).padStart(2, '0')}
              </strong>
              <span>Upcoming</span>
            </div>
          </div>
        </section>

        {/* Competition selection */}
        <section className="all-tournaments-section" id="all-tournaments">
          <div className="tournament-container">
            <SectionHeading
              eyebrow="OFFICIAL BCCUC COMPETITIONS"
              title="Choose your competition"
              description="Select a competition to explore its match schedule and standings."
            />

            {error && (
              <div className="fixtures-empty">
                <h3>Unable to load competitions</h3>
                <p>{error}</p>
              </div>
            )}

            {isLoading ? (
              <div className="fixtures-empty">
                <h3>Loading competitions...</h3>
                <p>Please wait while we retrieve the tournament information.</p>
              </div>
            ) : competitionsForDisplay.length > 0 ? (
              <div className="competition-options-grid">
                {competitionsForDisplay.map((competition) => (
                  <CompetitionCard
                    key={competition.id}
                    competition={competition}
                    selected={selectedCompetition === competition.id}
                    onSelect={() => {
                      setSelectedCompetition(competition.id)
                      setActiveTab('Upcoming')
                      setError('')
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="fixtures-empty">
                <h3>No competitions available</h3>
                <p>Official BCCUC competitions will appear here when available.</p>
              </div>
            )}
          </div>
        </section>

        {/* Selected competition */}
        <section className="fixtures-section" id="fixtures">
          <div className="tournament-container">
            <div className="selected-competition-heading">
              <div>
                <span className="tournament-eyebrow">SELECTED COMPETITION</span>
                <h2>{pageCompetition.name}</h2>
                <p>
                  {pageCompetition.shortName} · {pageCompetition.format} · {pageCompetition.season} season
                </p>
              </div>
              <span className={`tournament-status status-${pageCompetition.status.toLowerCase()}`}>
                {pageCompetition.status}
              </span>
            </div>

            <SectionHeading
              eyebrow="THE MATCH CENTRE"
              title="Fixtures & results"
              description={`Follow the matches in ${pageCompetition.name}.`}
            />

                        <div className="fixtures-tabs">
              {['Upcoming', 'Live', 'Completed'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={activeTab === tab ? 'fixtures-tab-active' : ''}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === 'Upcoming'
                    ? 'Upcoming fixtures'
                    : tab === 'Live'
                      ? 'Live matches'
                      : 'Recent results'}
                </button>
              ))}
            </div>

            {detailsLoading ? (
              <div className="fixtures-empty">
                <h3>Loading matches...</h3>
                <p>Please wait while we retrieve the fixtures and results.</p>
              </div>
            ) : filteredFixtures.length > 0 ? (
              <div className="fixtures-grid">
                {filteredFixtures.map((fixture) => (
                  <FixtureCard key={fixture.id} fixture={fixture} />
                ))}
              </div>
            ) : (
              <div className="fixtures-empty">
                <span>🏏</span>
                <h3>No {activeTab.toLowerCase()} matches</h3>
                <p>
                  Matches in this category will appear here when they are available.
                </p>
              </div>
            )}

            <div className="fixtures-more">
              <Link to="/live-scores">
                Visit live scores <span>↗</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Points table */}
        <section className="points-table-section" id="points-table">
          <div className="tournament-container">
            <SectionHeading
              eyebrow="THE RACE FOR THE TITLE"
              title="Competition standings"
              description={`Current team standings for ${pageCompetition.name}.`}
            />

                        <div className="points-table-card">
              <div className="points-table-header">
                <div>
                  <span>{pageCompetition.name.toUpperCase()}</span>
                  <h3>Points table</h3>
                </div>
                <span className="points-season">
                  {pageCompetition.season} SEASON
                </span>
              </div>

              {detailsLoading ? (
                <div className="fixtures-empty standings-empty">
                  <h3>Loading standings...</h3>
                  <p>Please wait while we retrieve the group tables.</p>
                </div>
              ) : standingsData?.groups?.length > 0 ? (
                <div className="standings-groups">
                  {standingsData.groups.map((group) => (
                    <div className="standings-group" key={group.groupName}>
                      <h3>{group.groupName}</h3>

                      {group.standings.length > 0 ? (
                        <div className="points-table-scroll">
                          <table className="standings-table">
                            <thead>
                              <tr>
                                <th>POS</th>
                                <th className="team-column">TEAM</th>
                                <th>PLD</th>
                                <th>W</th>
                                <th>L</th>
                                <th>PTS</th>
                                <th>NRR</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.standings.map((team) => {
                                const nrr = Number(team.netRunRate)
                                const formattedNrr = Number.isFinite(nrr)
                                  ? `${nrr >= 0 ? '+' : ''}${nrr.toFixed(3)}`
                                  : '0.000'

                                return (
                                  <tr key={team.teamId}>
                                    <td>
                                      <span
                                        className={`standing-position ${
                                          team.position <= 2
                                            ? 'standing-qualified'
                                            : ''
                                        }`}
                                      >
                                        {String(team.position).padStart(2, '0')}
                                      </span>
                                    </td>
                                    <td className="team-column">
                                      <div className="standing-team">
                                        <span className="standing-team-icon">
                                          🏏
                                        </span>
                                        <strong>{team.teamName}</strong>
                                      </div>
                                    </td>
                                    <td>{team.played}</td>
                                    <td>{team.won}</td>
                                    <td>{team.lost}</td>
                                    <td className="standing-points">
                                      {team.points}
                                    </td>
                                    <td
                                      className={
                                        nrr >= 0
                                          ? 'nrr-positive'
                                          : 'nrr-negative'
                                      }
                                    >
                                      {formattedNrr}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="standings-empty">
                          No standings available for this group yet.
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="points-table-legend">
                    <span><i /> Qualification positions</span>
                    <span>
                      PLD: Played · W: Won · L: Lost · PTS: Points · NRR: Net Run Rate
                    </span>
                  </div>
                </div>
              ) : (
                <div className="fixtures-empty standings-empty">
                  <span>📊</span>
                  <h3>Standings not available yet</h3>
                  <p>
                    The points table for {pageCompetition.name} will be
                    displayed once the competition standings are available.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Membership CTA */}
        <section className="tournament-join-section">
          <div className="tournament-container">
            <div className="tournament-join-card">
              <div className="join-card-decoration">🏏</div>
              <div className="join-card-content">
                <span className="tournament-eyebrow">YOUR GAME. YOUR MOMENT.</span>
                <h2>Be part of the BCCUC cricket community.</h2>
                <p>
                  Become a BCCUC member and get access to tournament
                  participation and member features.
                </p>
                <div className="join-card-actions">
                  <Link to="/register" className="tournament-btn tournament-btn-primary">
                    Become a member <span>↗</span>
                  </Link>
                  <Link to="/login" className="join-login-link">
                    Already a member? Log in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Tournaments