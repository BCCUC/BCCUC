
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './PlayerProfile.css'

// ==========================================
// PLAYER DATA
// Keep IDs and details in sync with PlayerStats.
// Replace this sample data with API data later.
// ==========================================

const players = [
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

// Sample recent match records.
// These are illustrative, not verified player-specific results.
const recentMatches = [
  {
    opponent: 'City Blazers',
    date: '18 Nov 2026',
    result: 'Won',
    runs: 64,
    wickets: 1,
  },
  {
    opponent: 'Harbour XI',
    date: '12 Nov 2026',
    result: 'Won',
    runs: 38,
    wickets: 2,
  },
  {
    opponent: 'Northside CC',
    date: '04 Nov 2026',
    result: 'Lost',
    runs: 52,
    wickets: 0,
  },
  {
    opponent: 'Royal Strikers',
    date: '28 Oct 2026',
    result: 'Won',
    runs: 71,
    wickets: 1,
  },
]

// ==========================================
// ROLE ICONS
// ==========================================

function getRoleIcons(role = '') {
  const normalized = role.toLowerCase().replace(/[\s_-]/g, '')

  if (normalized.includes('wicketkeeper')) {
    return ['gloves', 'bat']
  }

  if (normalized.includes('allrounder')) {
    return ['bat', 'ball']
  }

  if (normalized.includes('batter')) {
    return ['bat']
  }

  if (normalized.includes('bowler') || normalized.includes('spinner')) {
    return ['ball']
  }

  return []
}

function RoleIcons({ role }) {
  const icons = getRoleIcons(role)

  if (!icons.length) return null

  return (
    <span className="pp-role-icons" aria-label={`${role} equipment`}>
      {icons.map(type => (
        <span
          key={type}
          className={`pp-role-icon pp-role-icon--${type}`}
          title={type === 'bat' ? 'Batter' : type === 'ball' ? 'Bowler' : 'Wicketkeeper'}
          aria-hidden="true"
        >
          {type === 'bat' && '🏏'}
          {type === 'gloves' && '🧤'}
          {type === 'ball' && <span className="pp-cricket-ball" />}
        </span>
      ))}
    </span>
  )
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({ label, value, note }) {
  return (
    <article className="pp-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

// ==========================================
// MAIN PLAYER PROFILE
// ==========================================

function PlayerProfile() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState('batting')

  const player = players.find(item => item.id === id)

  if (!player) {
    return (
      <div className="pp-page pp-not-found">
        <Navbar />

        <main className="pp-not-found-content">
          <span className="pp-kicker">PLAYER DIRECTORY</span>
          <h1>Player not found.</h1>
          <p>We couldn't find a player matching this profile.</p>

          <Link to="/player-stats" className="pp-btn pp-btn-red">
            Browse player statistics
          </Link>
        </main>

        <Footer />
      </div>
    )
  }

  const initials = player.name
    .replace(/\./g, '')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)

  const isBatting = activeTab === 'batting'

  return (
    <div className="pp-page">
      <Navbar />

      <main>

        {/* HERO */}

        <section className="pp-hero">
          <div className="pp-hero-glow" aria-hidden="true" />

          <div className="pp-container pp-hero-content">

            <Link to="/player-stats" className="pp-back-link">
              ← Back to player statistics
            </Link>

            <div className="pp-player-heading">

              <div className={`pp-avatar pp-avatar-${player.role.toLowerCase().replace(/[^a-z]+/g, '-')}`}>
                {initials}
              </div>

              <div className="pp-player-info">

                <span className="pp-kicker">
                  BCCUC PLAYER PROFILE
                </span>

                <h1 className="pp-player-name">
                  {player.fullName}
                  <span>.</span>
                </h1>

                <p className="pp-player-meta">
                  {player.team}
                  <i />
                  {player.role}
                </p>

                <div className="pp-player-tags">
                  <span>{player.season} Season</span>
                  <span>Club Player</span>
                </div>

              </div>

              <div className="pp-hero-right">

                <div className="pp-equipment-display">
                  <RoleIcons role={player.role} />
                </div>

                <div className="pp-player-number">
                  <span>PLAYER RECORD</span>
                  <strong>{player.id.toUpperCase()}</strong>
                </div>

              </div>

            </div>
          </div>
        </section>

        {/* SEASON OVERVIEW */}

        <section className="pp-container pp-content">

          <div className="pp-section-heading">
            <div>
              <span className="pp-kicker">SEASON OVERVIEW</span>
              <h2>Numbers tell the story.</h2>
            </div>

            <span className="pp-season">
              {player.season} Season
            </span>
          </div>

          <div className="pp-overview-grid">

            <StatCard
              label="Matches played"
              value={player.batting.matches}
              note="Appearances"
            />

            <StatCard
              label="Total runs"
              value={player.batting.runs.toLocaleString('en-IN')}
              note="Runs scored"
            />

            <StatCard
              label="Batting average"
              value={player.batting.average}
              note="Runs per dismissal"
            />

            <StatCard
              label="Wickets"
              value={player.bowling.wickets}
              note="Wickets taken"
            />

          </div>

          {/* BATTING AND BOWLING */}

          <section className="pp-performance">

            <div className="pp-section-heading pp-performance-heading">

              <div>
                <span className="pp-kicker">
                  PERFORMANCE BREAKDOWN
                </span>
                <h2>On the field.</h2>
              </div>

              <div className="pp-toggle" role="tablist" aria-label="Performance type">

                <button
                  type="button"
                  role="tab"
                  aria-selected={isBatting}
                  className={isBatting ? 'is-on' : ''}
                  onClick={() => setActiveTab('batting')}
                >
                  Batting
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={!isBatting}
                  className={!isBatting ? 'is-on' : ''}
                  onClick={() => setActiveTab('bowling')}
                >
                  Bowling
                </button>

              </div>
            </div>

            {isBatting ? (

              <div className="pp-detail-grid">

                <article className="pp-feature-stat">
                  <span>Total runs</span>
                  <strong>{player.batting.runs.toLocaleString('en-IN')}</strong>
                  <small>Runs this season</small>
                </article>

                <div className="pp-detail-list">

                  <div>
                    <span>Highest score</span>
                    <strong>{player.batting.highest}</strong>
                  </div>

                  <div>
                    <span>Batting average</span>
                    <strong>{player.batting.average}</strong>
                  </div>

                  <div>
                    <span>Strike rate</span>
                    <strong>{player.batting.strikeRate}</strong>
                  </div>

                  <div>
                    <span>Half-centuries</span>
                    <strong>{player.batting.fifties}</strong>
                  </div>

                  <div>
                    <span>Centuries</span>
                    <strong>{player.batting.hundreds}</strong>
                  </div>

                </div>
              </div>

            ) : (

              <div className="pp-detail-grid">

                <article className="pp-feature-stat pp-feature-green">
                  <span>Total wickets</span>
                  <strong>{player.bowling.wickets}</strong>
                  <small>Wickets taken this season</small>
                </article>

                <div className="pp-detail-list">

                  <div>
                    <span>Best bowling</span>
                    <strong>{player.bowling.best}</strong>
                  </div>

                  <div>
                    <span>Economy rate</span>
                    <strong>{player.bowling.economy}</strong>
                  </div>

                  <div>
                    <span>Bowling average</span>
                    <strong>{player.bowling.average}</strong>
                  </div>

                  <div>
                    <span>Matches played</span>
                    <strong>{player.batting.matches}</strong>
                  </div>

                </div>
              </div>
            )}

          </section>

          {/* RECENT MATCHES */}

          <section className="pp-recent">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">MATCH HISTORY</span>
                <h2>Recent performances.</h2>
              </div>

              <span className="pp-sample-tag">
                Sample data
              </span>
            </div>

            <div className="pp-table-wrap">

              <table className="pp-table">

                <thead>
                  <tr>
                    <th>Opponent</th>
                    <th>Date</th>
                    <th>Result</th>
                    <th>Runs</th>
                    <th>Wickets</th>
                  </tr>
                </thead>

                <tbody>
                  {recentMatches.map((match, index) => (

                    <tr key={`${match.opponent}-${index}`}>

                      <td>{match.opponent}</td>
                      <td>{match.date}</td>

                      <td>
                        <span className={`pp-result ${match.result.toLowerCase()}`}>
                          {match.result}
                        </span>
                      </td>

                      <td>{match.runs}</td>
                      <td>{match.wickets}</td>

                    </tr>

                  ))}
                </tbody>

              </table>

            </div>
          </section>

          {/* BOTTOM BUTTONS */}

          <div className="pp-bottom-actions">

            <Link to="/player-stats" className="pp-btn pp-btn-outline">
              ← All player statistics
            </Link>

            <Link to="/live-scores" className="pp-btn pp-btn-red">
              Explore live scores →
            </Link>

          </div>

        </section>
      </main>

      <Footer />
    </div>
  )
}

export default PlayerProfile
