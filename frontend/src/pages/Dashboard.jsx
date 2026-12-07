import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './Dashboard.css'
import { useAuth } from '../context/useAuth'

const competitions = [
  {
    id: 'ucpl',
    name: 'Unity Complex Premier League',
    shortName: 'UCPL',
    status: 'Ongoing',
    teams: 8,
    matches: 24,
    completed: 16,
    color: 'green',
  },
  {
    id: 'interface',
    name: 'BCCUC Interface Series',
    shortName: 'Interface Series',
    status: 'Upcoming',
    teams: 8,
    matches: 12,
    completed: 0,
    color: 'red',
  },
]

const fixtures = [
  {
    id: 1,
    competition: 'UCPL',
    home: 'Royal Strikers',
    away: 'City Blazers',
    date: '10 Dec 2026',
    time: '09:00 AM',
    status: 'Upcoming',
  },
  {
    id: 2,
    competition: 'UCPL',
    home: 'Harbour XI',
    away: 'Northside CC',
    date: '11 Dec 2026',
    time: '02:00 PM',
    status: 'Upcoming',
  },
  {
    id: 3,
    competition: 'Interface Series',
    home: 'Eastern Eagles',
    away: 'Western Warriors',
    date: '14 Dec 2026',
    time: '09:00 AM',
    status: 'Upcoming',
  },
]

const activities = [
  {
    id: 1,
    type: 'score',
    title: 'Match score updated',
    description: 'Royal Strikers vs City Blazers',
    time: 'Sample activity',
  },
  {
    id: 2,
    type: 'match',
    title: 'Fixture scheduled',
    description: 'Harbour XI vs Northside CC',
    time: 'Sample activity',
  },
  {
    id: 3,
    type: 'competition',
    title: 'Competition workspace',
    description: 'UCPL management is available',
    time: 'Sample activity',
  },
]

function Dashboard() {
  const [selectedCompetition, setSelectedCompetition] = useState('ucpl')

  const { member } = useAuth()

  const activeCompetition = competitions.find(
    (competition) => competition.id === selectedCompetition
  )

  const visibleFixtures = fixtures.filter(
    (fixture) => fixture.competition === activeCompetition?.shortName
  )

  return (
    <div className="member-dashboard">
      <Navbar />

      <main className="dashboard-main">
        <div className="dashboard-shell">
          <section className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">
                <span />
                MEMBER WORKSPACE
              </span>
              <h1>
                Welcome to your
                <br />
                <span>dashboard.</span>
              </h1>
              <p>
                Your BCCUC workspace for competitions, fixtures and live
                cricket operations.
              </p>
            </div>

            <div className="dashboard-member-card">
              <div className="dashboard-member-avatar">M</div>
              <div>
                <small>MEMBER ACCOUNT</small>
                <strong>{member?.fullName || 'BCCUC Member'}</strong>
<span className="dashboard-approved">
  <i /> Approved member
</span>
              </div>
            </div>
          </section>

          <section className="dashboard-stat-grid">
            <article className="dashboard-stat-card">
              <div className="dashboard-stat-icon">🏆</div>
              <span>COMPETITIONS</span>
              <strong>02</strong>
              <small>Official competitions</small>
            </article>

            <article className="dashboard-stat-card">
              <div className="dashboard-stat-icon">🏏</div>
              <span>TEAMS</span>
              <strong>16</strong>
              <small>Across both competitions</small>
            </article>

            <article className="dashboard-stat-card">
              <div className="dashboard-stat-icon">📅</div>
              <span>UPCOMING FIXTURES</span>
              <strong>03</strong>
              <small>Sample scheduled matches</small>
            </article>

            <article className="dashboard-stat-card">
              <div className="dashboard-stat-icon">📊</div>
              <span>COMPLETED MATCHES</span>
              <strong>16</strong>
              <small>Sample competition data</small>
            </article>
          </section>

          <section className="dashboard-section">
            <div className="dashboard-section-heading">
              <div>
                <span className="dashboard-section-kicker">YOUR COMPETITIONS</span>
                <h2>Competition management</h2>
                <p>Select a competition to view its fixtures and status.</p>
              </div>
              <Link to="/tournaments" className="dashboard-text-link">
                View public page <span>↗</span>
              </Link>
            </div>

            <div className="dashboard-competition-grid">
              {competitions.map((competition) => (
                <button
                  type="button"
                  key={competition.id}
                  className={`dashboard-competition-card ${
                    selectedCompetition === competition.id ? 'selected' : ''
                  }`}
                  onClick={() => setSelectedCompetition(competition.id)}
                  aria-pressed={selectedCompetition === competition.id}
                >
                  <div className="dashboard-competition-top">
                    <span className={`dashboard-competition-symbol ${competition.color}`}>
                      🏆
                    </span>
                    <span className={`dashboard-status ${competition.status === 'Ongoing' ? 'ongoing' : 'upcoming'}`}>
                      {competition.status}
                    </span>
                  </div>

                  <span className="dashboard-competition-label">
                    {competition.shortName}
                  </span>
                  <h3>{competition.name}</h3>

                  <div className="dashboard-competition-meta">
                    <span>{competition.teams} Teams</span>
                    <span>{competition.matches} Matches</span>
                  </div>

                  <div className="dashboard-progress-track">
                    <span
                      style={{
                        width: `${(competition.completed / competition.matches) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="dashboard-progress-caption">
                    <span>{competition.completed} completed</span>
                    <span>{competition.matches} total</span>
                  </div>

                  <div className="dashboard-select-indicator">
                    {selectedCompetition === competition.id
                      ? 'Selected ✓'
                      : 'View competition →'}
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="dashboard-content-grid">
            <div className="dashboard-panel dashboard-fixtures-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <span className="dashboard-section-kicker">MATCH SCHEDULE</span>
                  <h2>{activeCompetition?.shortName} fixtures</h2>
                </div>
                <span className="dashboard-panel-count">
                  {visibleFixtures.length} matches
                </span>
              </div>

              {visibleFixtures.length > 0 ? (
                <div className="dashboard-fixture-list">
                  {visibleFixtures.map((fixture) => (
                    <article className="dashboard-fixture" key={fixture.id}>
                      <div className="dashboard-fixture-date">
                        <strong>{fixture.date.split(' ')[0]}</strong>
                        <span>{fixture.date.split(' ').slice(1).join(' ')}</span>
                      </div>

                      <div className="dashboard-fixture-details">
                        <div>
                          <strong>{fixture.home}</strong>
                          <span>vs</span>
                          <strong>{fixture.away}</strong>
                        </div>
                        <small>{fixture.time} · {fixture.competition}</small>
                      </div>

                      <span className="dashboard-fixture-status">
                        {fixture.status}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="dashboard-empty">
                  <span>📅</span>
                  <strong>No fixtures available</strong>
                  <p>There are no scheduled fixtures for this competition yet.</p>
                </div>
              )}

              <Link to="/tournaments" className="dashboard-panel-link">
                View all fixtures <span>→</span>
              </Link>
            </div>

            <div className="dashboard-panel dashboard-actions-panel">
              <span className="dashboard-section-kicker">QUICK ACCESS</span>
              <h2>Match operations</h2>
              <p>Open the tools you need to manage BCCUC cricket activities.</p>

              <Link to="/live-scores" className="dashboard-action-card">
                <span className="dashboard-action-icon red">🏏</span>
                <span>
                  <strong>Live score management</strong>
                  <small>Open the live match scoring page</small>
                </span>
                <b>→</b>
              </Link>

              <Link to="/tournaments" className="dashboard-action-card">
                <span className="dashboard-action-icon green">🏆</span>
                <span>
                  <strong>Tournament overview</strong>
                  <small>View competitions, fixtures and standings</small>
                </span>
                <b>→</b>
              </Link>

              <Link to="/player-stats" className="dashboard-action-card">
                <span className="dashboard-action-icon navy">📊</span>
                <span>
                  <strong>Player statistics</strong>
                  <small>Explore player performances</small>
                </span>
                <b>→</b>
              </Link>
            </div>
          </section>

          <section className="dashboard-panel dashboard-activity-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-section-kicker">WORKSPACE UPDATES</span>
                <h2>Recent activity</h2>
              </div>
              <span className="dashboard-demo-label">DEMO CONTENT</span>
            </div>

            <div className="dashboard-activity-list">
              {activities.map((activity) => (
                <article className="dashboard-activity" key={activity.id}>
                  <span className={`dashboard-activity-icon ${activity.type}`}>
                    {activity.type === 'score'
                      ? '🏏'
                      : activity.type === 'match'
                        ? '📅'
                        : '🏆'}
                  </span>
                  <div>
                    <strong>{activity.title}</strong>
                    <p>{activity.description}</p>
                  </div>
                  <small>{activity.time}</small>
                </article>
              ))}
            </div>
          </section>

          <div className="dashboard-notice">
            <span>ⓘ</span>
            <p>
              This dashboard currently displays sample information. Member
              permissions, match updates and tournament operations will be
              connected to the BCCUC backend in a later milestone.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Dashboard