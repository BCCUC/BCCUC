import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './Tournaments.css'

const competitions = [
  {
    id: 'ucpl',
    name: 'Unity Complex Premier League',
    shortName: 'UCPL',
    category: 'Premier League',
    format: 'T20',
    teams: 8,
    season: '2026',
    status: 'Ongoing',
    description:
      'The flagship cricket competition bringing teams together to compete for the Unity Complex championship.',
    icon: '🏆',
    accent: 'ucpl',
  },
  {
    id: 'interface',
    name: 'BCCUC Interface Series',
    shortName: 'Interface Series',
    category: 'Interface Competition',
    format: 'T20',
    teams: 8,
    season: '2026',
    status: 'Upcoming',
    description:
      'A competitive cricket series celebrating sporting spirit, teamwork and the passion for the game.',
    icon: '🏏',
    accent: 'interface',
  },
]

const fixtures = [
  {
    id: 1,
    competitionId: 'ucpl',
    competition: 'Unity Complex Premier League',
    team1: 'Royal Strikers',
    team2: 'City Blazers',
    date: '10 Dec 2026',
    time: '09:30 AM',
    venue: 'BCCUC Main Ground',
    status: 'Upcoming',
  },
  {
    id: 2,
    competitionId: 'ucpl',
    competition: 'Unity Complex Premier League',
    team1: 'Harbour XI',
    team2: 'Northside CC',
    date: '11 Dec 2026',
    time: '02:30 PM',
    venue: 'Central Cricket Ground',
    status: 'Upcoming',
  },
  {
    id: 3,
    competitionId: 'ucpl',
    competition: 'Unity Complex Premier League',
    team1: 'Royal Strikers',
    team2: 'Harbour XI',
    date: '07 Dec 2026',
    time: '09:30 AM',
    venue: 'BCCUC Main Ground',
    status: 'Completed',
    result: 'Royal Strikers won by 24 runs',
  },
  {
    id: 4,
    competitionId: 'interface',
    competition: 'BCCUC Interface Series',
    team1: 'Eastern Eagles',
    team2: 'Western Warriors',
    date: '18 Dec 2026',
    time: '09:30 AM',
    venue: 'BCCUC Main Ground',
    status: 'Upcoming',
  },
]

const standings = {
  ucpl: [
    { position: 1, team: 'Royal Strikers', played: 5, won: 4, lost: 1, tied: 0, points: 8, nrr: '+1.245' },
    { position: 2, team: 'City Blazers', played: 5, won: 3, lost: 2, tied: 0, points: 6, nrr: '+0.842' },
    { position: 3, team: 'Harbour XI', played: 5, won: 3, lost: 2, tied: 0, points: 6, nrr: '+0.315' },
    { position: 4, team: 'Northside CC', played: 5, won: 2, lost: 3, tied: 0, points: 4, nrr: '-0.425' },
    { position: 5, team: 'Eastern Eagles', played: 5, won: 2, lost: 3, tied: 0, points: 4, nrr: '-0.786' },
    { position: 6, team: 'Western Warriors', played: 5, won: 1, lost: 4, tied: 0, points: 2, nrr: '-1.191' },
  ],
  interface: [],
}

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

function Tournaments() {
  const [selectedCompetition, setSelectedCompetition] = useState('ucpl')
  const [activeTab, setActiveTab] = useState('Upcoming')

  const currentCompetition = competitions.find(
    (competition) => competition.id === selectedCompetition,
  )

  const competitionFixtures = useMemo(
    () => fixtures.filter((fixture) => fixture.competitionId === selectedCompetition),
    [selectedCompetition],
  )

  const filteredFixtures = competitionFixtures.filter(
    (fixture) => fixture.status === activeTab,
  )

  const currentStandings = standings[selectedCompetition] || []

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
              <strong>02</strong>
              <span>Official competitions</span>
            </div>

            <div className="overview-stat">
              <span className="overview-stat-icon">🔴</span>
              <strong>01</strong>
              <span>Ongoing</span>
            </div>

            <div className="overview-stat">
              <span className="overview-stat-icon">📅</span>
              <strong>01</strong>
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
              description="Select one of our two official competitions to explore its match schedule and standings."
            />

            <div className="competition-options-grid">
              {competitions.map((competition) => (
                <CompetitionCard
                  key={competition.id}
                  competition={competition}
                  selected={selectedCompetition === competition.id}
                  onSelect={() => {
                    setSelectedCompetition(competition.id)
                    setActiveTab('Upcoming')
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Selected competition */}
        <section className="fixtures-section" id="fixtures">
          <div className="tournament-container">
            <div className="selected-competition-heading">
              <div>
                <span className="tournament-eyebrow">SELECTED COMPETITION</span>
                <h2>{currentCompetition.name}</h2>
                <p>
                  {currentCompetition.shortName} · {currentCompetition.format} · {currentCompetition.season} season
                </p>
              </div>
              <span className={`tournament-status status-${currentCompetition.status.toLowerCase()}`}>
                {currentCompetition.status}
              </span>
            </div>

            <SectionHeading
              eyebrow="THE MATCH CENTRE"
              title="Fixtures & results"
              description={`Follow the matches in ${currentCompetition.name}.`}
            />

            <div className="fixtures-tabs">
              <button
                type="button"
                className={activeTab === 'Upcoming' ? 'fixtures-tab-active' : ''}
                onClick={() => setActiveTab('Upcoming')}
              >
                Upcoming fixtures
              </button>
              <button
                type="button"
                className={activeTab === 'Completed' ? 'fixtures-tab-active' : ''}
                onClick={() => setActiveTab('Completed')}
              >
                Recent results
              </button>
            </div>

            {filteredFixtures.length > 0 ? (
              <div className="fixtures-grid">
                {filteredFixtures.map((fixture) => (
                  <FixtureCard key={fixture.id} fixture={fixture} />
                ))}
              </div>
            ) : (
              <div className="fixtures-empty">
                <span>🏏</span>
                <h3>No matches available</h3>
                <p>
                  Fixtures and results for this competition will appear here
                  when they are available.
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
              description={`Current team standings for ${currentCompetition.name}.`}
            />

            <div className="points-table-card">
              <div className="points-table-header">
                <div>
                  <span>{currentCompetition.name.toUpperCase()}</span>
                  <h3>Points table</h3>
                </div>
                <span className="points-season">{currentCompetition.season} SEASON</span>
              </div>

              {currentStandings.length > 0 ? (
                <>
                  <div className="points-table-scroll">
                    <table className="standings-table">
                      <thead>
                        <tr>
                          <th>POS</th>
                          <th className="team-column">TEAM</th>
                          <th>PLD</th>
                          <th>W</th>
                          <th>L</th>
                          <th>T</th>
                          <th>PTS</th>
                          <th>NRR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentStandings.map((team) => (
                          <tr key={team.position}>
                            <td>
                              <span className={`standing-position ${team.position <= 2 ? 'standing-qualified' : ''}`}>
                                {String(team.position).padStart(2, '0')}
                              </span>
                            </td>
                            <td className="team-column">
                              <div className="standing-team">
                                <span className="standing-team-icon">🏏</span>
                                <strong>{team.team}</strong>
                              </div>
                            </td>
                            <td>{team.played}</td>
                            <td>{team.won}</td>
                            <td>{team.lost}</td>
                            <td>{team.tied}</td>
                            <td className="standing-points">{team.points}</td>
                            <td className={team.nrr.startsWith('+') ? 'nrr-positive' : 'nrr-negative'}>
                              {team.nrr}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="points-table-legend">
                    <span><i /> Qualification positions</span>
                    <span>PLD: Played · W: Won · L: Lost · T: Tied · PTS: Points · NRR: Net Run Rate</span>
                  </div>
                </>
              ) : (
                <div className="fixtures-empty standings-empty">
                  <span>📊</span>
                  <h3>Standings not available yet</h3>
                  <p>
                    The points table for {currentCompetition.name} will be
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