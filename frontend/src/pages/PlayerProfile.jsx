import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import './PlayerProfile.css'

const players = [
  {
    id: 'player-001',
    slug: 'a-perera',
    name: 'A. Perera',
    fullName: 'Ashen Perera',
    role: 'Opening batter',
    team: 'Royal Strikers',
    season: '2026',
    batting: {
      runs: 1248,
      matches: 22,
      average: 48.2,
      strikeRate: 136,
      highest: 112,
      fifties: 9,
      hundreds: 1,
    },
    bowling: {
      wickets: 4,
      economy: 7.8,
      average: 28.5,
      best: '2/18',
    },
  },
  {
    id: 'player-002',
    slug: 'r-khan',
    name: 'R. Khan',
    fullName: 'Rahul Khan',
    role: 'Middle order batter',
    team: 'City Blazers',
    season: '2026',
    batting: {
      runs: 934,
      matches: 20,
      average: 39.1,
      strikeRate: 151,
      highest: 96,
      fifties: 6,
      hundreds: 0,
    },
    bowling: {
      wickets: 23,
      economy: 6.9,
      average: 18.4,
      best: '4/21',
    },
  },
  {
    id: 'player-003',
    slug: 's-mehta',
    name: 'S. Mehta',
    fullName: 'Sahil Mehta',
    role: 'All-rounder',
    team: 'Harbour XI',
    season: '2026',
    batting: {
      runs: 612,
      matches: 18,
      average: 31.4,
      strikeRate: 128,
      highest: 78,
      fifties: 3,
      hundreds: 0,
    },
    bowling: {
      wickets: 23,
      economy: 7.4,
      average: 24.6,
      best: '3/22',
    },
  },
  {
    id: 'player-004',
    slug: 'd-fernando',
    name: 'D. Fernando',
    fullName: 'Dasun Fernando',
    role: 'Fast bowler',
    team: 'Northside CC',
    season: '2026',
    batting: {
      runs: 205,
      matches: 19,
      average: 20.5,
      strikeRate: 118,
      highest: 42,
      fifties: 0,
      hundreds: 0,
    },
    bowling: {
      wickets: 54,
      economy: 6.8,
      average: 17.3,
      best: '5/19',
    },
  },
  {
    id: 'player-005',
    slug: 't-rao',
    name: 'T. Rao',
    fullName: 'Tarun Rao',
    role: 'Spinner',
    team: 'Royal Strikers',
    season: '2026',
    batting: {
      runs: 310,
      matches: 17,
      average: 25.8,
      strikeRate: 119,
      highest: 61,
      fifties: 2,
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
    slug: 'm-silva',
    name: 'M. Silva',
    fullName: 'Milan Silva',
    role: 'All-rounder',
    team: 'Harbour XI',
    season: '2025',
    batting: {
      runs: 421,
      matches: 13,
      average: 35.08,
      strikeRate: 127.96,
      highest: 74,
      fifties: 3,
      hundreds: 0,
    },
    bowling: {
      wickets: 15,
      economy: 7.2,
      average: 21.6,
      best: '3/16',
    },
  },
]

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

// Automatically selects icons according to the player's role.
const getRoleIcons = (role = '') => {
  const normalized = role.toLowerCase().replace(/[\s_-]/g, '')

  if (
    normalized.includes('wicketkeeper') ||
    normalized.includes('wicketkeeping')
  ) {
    return ['gloves', 'bat']
  }

  if (normalized.includes('allrounder')) {
    return ['bat', 'ball']
  }

  if (
    normalized.includes('batter') ||
    normalized.includes('batsman')
  ) {
    return ['bat']
  }

  if (
    normalized.includes('bowler') ||
    normalized.includes('spinner')
  ) {
    return ['ball']
  }

  return []
}

function RoleIcons({ role }) {
  const icons = getRoleIcons(role)

  if (!icons.length) return null

  return (
    <span className="pp-role-icons" aria-label={`${role} equipment`}>
      {icons.map((type) => (
        <span
          key={type}
          className={`pp-role-icon pp-role-icon--${type}`}
          title={
            type === 'bat'
              ? 'Batsman'
              : type === 'ball'
                ? 'Bowler'
                : 'Wicketkeeper'
          }
          aria-hidden="true"
        >
          {type === 'bat' && '🏏'}
          {type === 'gloves' && '🧤'}
          {type === 'ball' && (
            <span className="pp-cricket-ball" />
          )}
        </span>
      ))}
    </span>
  )
}

function StatCard({ label, value, note }) {
  return (
    <article className="pp-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

function PlayerProfile() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState('batting')

  const player = players.find(
    (item) => item.id === id || item.slug === id
  )

  if (!player) {
    return (
      <div className="pp-page pp-not-found">
        <header className="pp-nav">
          <Link to="/" className="pp-brand">
            <span className="lp-brand-mark" aria-hidden="true" />
            BCCUC
          </Link>
        </header>

        <main className="pp-not-found-content">
          <span className="pp-kicker">PLAYER DIRECTORY</span>
          <h1>Player not found.</h1>
          <p>We couldn't find a player matching this profile.</p>
          <Link to="/player-stats" className="lp-btn lp-btn-red">
            Browse player statistics
          </Link>
        </main>
      </div>
    )
  }

  const initials = player.name
    .replaceAll('.', '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)

  const isBatting = activeTab === 'batting'

  return (
    <div className="pp-page">
      <header className="pp-nav">
        <Link to="/" className="pp-brand">
          <span className="lp-brand-mark" aria-hidden="true" />
          BCCUC
        </Link>

        <nav className="pp-nav-links" aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/player-stats" className="is-active">
            Player stats
          </Link>
          <Link to="/live-scores">Live scores</Link>
          <Link to="/tournaments">Tournaments</Link>
        </nav>

        <Link to="/register" className="lp-btn lp-btn-red lp-btn-sm">
          Become a member
        </Link>
      </header>

      <main>
        <section className="pp-hero">
          <div className="pp-hero-glow" aria-hidden="true" />

          <div className="pp-container pp-hero-content">
            <Link to="/player-stats" className="pp-back-link">
              ← Back to player statistics
            </Link>

            <div className="pp-player-heading">
              <div className="pp-avatar">{initials}</div>

              <div className="pp-player-info">
                <span className="pp-kicker">PLAYER PROFILE</span>

                <h1 className="pp-player-name">
  {player.fullName}
  <span className="pp-name-period">.</span>
</h1>

                <p>
                  {player.team} <i /> {player.role}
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

        <section className="pp-container pp-content">
          <div className="pp-section-heading">
            <div>
              <span className="pp-kicker">SEASON OVERVIEW</span>
              <h2>Numbers tell the story.</h2>
            </div>
            <span className="pp-season">{player.season} season</span>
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
              note="Career wickets"
            />
          </div>

          <section className="pp-performance">
            <div className="pp-section-heading pp-performance-heading">
              <div>
                <span className="pp-kicker">PERFORMANCE BREAKDOWN</span>
                <h2>On the field.</h2>
              </div>

              <div
                className="pp-toggle"
                role="tablist"
                aria-label="Performance type"
              >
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
                  <strong>
                    {player.batting.runs.toLocaleString('en-IN')}
                  </strong>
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
                <article className="pp-feature-stat">
                  <span>Total wickets</span>
                  <strong>{player.bowling.wickets}</strong>
                  <small>Wickets this season</small>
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

          <section className="pp-recent">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">MATCH HISTORY</span>
                <h2>Recent performances.</h2>
              </div>
              <span className="pp-sample-tag">Sample data</span>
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
                        <span
                          className={`pp-result ${match.result.toLowerCase()}`}
                        >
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

          <div className="pp-bottom-actions">
            <Link to="/player-stats" className="lp-btn pp-btn-outline">
              ← All player statistics
            </Link>

            <Link to="/live-scores" className="lp-btn lp-btn-red">
              Explore live scores
            </Link>
          </div>
        </section>
      </main>

      <footer className="pp-footer">
        <Link to="/" className="pp-brand">
          <span className="lp-brand-mark" aria-hidden="true" />
          BCCUC
        </Link>

        <p>Cricket. Statistics. Competition.</p>
        <span>© {new Date().getFullYear()} BCCUC. All rights reserved.</span>
      </footer>
    </div>
  )
}

export default PlayerProfile