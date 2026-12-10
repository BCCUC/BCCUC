import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './PlayerProfile.css'
import { getPlayerProfile } from '../services/playerService'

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
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    const loadProfile = async () => {
      setLoading(true)
      setError('')

      try {
        const result = await getPlayerProfile(id)

        if (isActive) {
          setProfile(result.data || null)
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load player profile.')
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      isActive = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="pp-page pp-not-found">
        <Navbar />
        <main className="pp-not-found-content">
          <span className="pp-kicker">BCCUC PLAYER PROFILE</span>
          <h1>Loading player profile...</h1>
        </main>
        <Footer />
      </div>
    )
  }

  if (error) {
    return (
      <div className="pp-page pp-not-found">
        <Navbar />
        <main className="pp-not-found-content">
          <span className="pp-kicker">PLAYER PROFILE</span>
          <h1>Unable to load profile.</h1>
          <p>{error}</p>
          <Link to="/players" className="pp-btn pp-btn-red">
            Back to Players
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const player = profile?.player

  if (!player) {
    return (
      <div className="pp-page pp-not-found">
        <Navbar />
        <main className="pp-not-found-content">
          <span className="pp-kicker">PLAYER DIRECTORY</span>
          <h1>Player not found.</h1>
          <p>We couldn't find a player matching this profile.</p>
          <Link to="/players" className="pp-btn pp-btn-red">
            Back to Players
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const career = profile.career || {}
  const initials = (player.display_name || player.full_name || 'P')
    .replace(/\./g, '')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)

  const role = player.role || 'Player'
  const isBatting = activeTab === 'batting'

  const formatStat = (value) =>
    value == null ? '—' : Number(value).toLocaleString('en-IN')

  const formatAverage = (value) =>
    value == null ? '—' : Number(value).toFixed(2)

  const bestBowling = career.best_bowling
    ? `${career.best_bowling.wickets}/${career.best_bowling.runsConceded}`
    : '—'

  return (
    <div className="pp-page">
      <Navbar />

      <main>

        {/* HERO */}

        <section className="pp-hero">
          <div className="pp-hero-glow" aria-hidden="true" />

          <div className="pp-container pp-hero-content">

            <Link to="/players" className="pp-back-link">
              ← Back to Players
            </Link>

            <div className="pp-player-heading">

              <div className={`pp-avatar pp-avatar-${role.toLowerCase().replace(/[^a-z]+/g, '-')}`}>                {initials}
              </div>

              <div className="pp-player-info">

                <span className="pp-kicker">
                  BCCUC PLAYER PROFILE
                </span>

                  <h1 className="pp-player-name">
                  {player.full_name || player.display_name}
                  <span>.</span>
                </h1>

                <p className="pp-player-meta">
                  {player.team_name || player.team_short_name || 'Unassigned'}
                  <i />
                  {player.role}
                </p>

                <div className="pp-player-tags">
                  <span>Career Statistics</span>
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
              All Tournaments
            </span>
          </div>

          <div className="pp-overview-grid">

            <StatCard
              label="Matches played"
              value={career.matches}
              note="Appearances"
            />

            <StatCard
              label="Total runs"
              value={formatStat(career.runs)}
              note="Runs scored"
            />

            <StatCard
              label="Batting average"
              value={formatAverage(career.batting_average)}
              note="Runs per dismissal"
            />

            <StatCard
              label="Wickets"
              value={formatStat(career.wickets)}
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
                  <strong>{formatStat(career.runs)}</strong>
                  <small>Career runs scored</small>
                </article>

                <div className="pp-detail-list">

                  <div>
                    <span>Highest score</span>
                    <strong>{formatStat(career.highest_score)}</strong>
                  </div>

                  <div>
                    <span>Batting average</span>
                    <strong>{formatAverage(career.batting_average)}</strong>
                  </div>

                  <div>
                    <span>Strike rate</span>
                    <strong>{formatAverage(career.strike_rate)}</strong>
                  </div>

                  <div>
                    <span>Half-centuries</span>
                    <strong>{formatStat(career.fifties)}</strong>
                  </div>

                  <div>
                    <span>Centuries</span>
                    <strong>{formatStat(career.hundreds)}</strong>
                  </div>

                  <div>
                    <span>Fours</span>
                    <strong>{formatStat(career.fours)}</strong>
                  </div>

                  <div>
                    <span>Sixes</span>
                    <strong>{formatStat(career.sixes)}</strong>
                  </div>

                </div>
              </div>

            ) : (

              <div className="pp-detail-grid">

                <article className="pp-feature-stat pp-feature-green">
                  <span>Total wickets</span>
                  <strong>{formatStat(career.wickets)}</strong>
                  <small>Career wickets taken</small>
                </article>

                <div className="pp-detail-list">

                  <div>
                    <span>Best bowling</span>
                    <strong>{bestBowling}</strong>
                  </div>

                  <div>
                    <span>Economy rate</span>
                    <strong>{formatAverage(career.economy)}</strong>
                  </div>

                  <div>
                    <span>Bowling average</span>
                    <strong>{formatAverage(career.bowling_average)}</strong>
                  </div>

                  <div>
                    <span>Overs bowled</span>
                    <strong>{career.bowling_overs || '0.0'}</strong>
                  </div>

                  <div>
                    <span>Matches played</span>
                    <strong>{formatStat(career.matches)}</strong>
                  </div>

                </div>
              </div>
            )}

          </section>

                   {/* TOURNAMENT PERFORMANCE */}

          <section className="pp-recent">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">TOURNAMENT RECORD</span>
                <h2>Across the tournaments.</h2>
              </div>
            </div>

            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Tournament</th>
                    <th>Season</th>
                    <th>Matches</th>
                    <th>Runs</th>
                    <th>Wickets</th>
                    <th>Average</th>
                  </tr>
                </thead>

                <tbody>
                  {profile.tournaments?.length > 0 ? (
                    profile.tournaments.map((item) => (
                      <tr key={item.tournament_id}>
                        <td>{item.tournament_name}</td>
                        <td>{item.season_name || '—'}</td>
                        <td>{formatStat(item.matches)}</td>
                        <td>{formatStat(item.runs)}</td>
                        <td>{formatStat(item.wickets)}</td>
                        <td>{formatAverage(item.batting_average)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6">No tournament statistics available yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* SEASON PERFORMANCE */}

          <section className="pp-recent">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">SEASON RECORD</span>
                <h2>Performance by season.</h2>
              </div>
            </div>

            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Season</th>
                    <th>Matches</th>
                    <th>Runs</th>
                    <th>Wickets</th>
                    <th>Batting Average</th>
                  </tr>
                </thead>

                <tbody>
                  {profile.seasons?.length > 0 ? (
                    profile.seasons.map((item) => (
                      <tr key={item.season_name}>
                        <td>{item.season_name || '—'}</td>
                        <td>{formatStat(item.matches)}</td>
                        <td>{formatStat(item.runs)}</td>
                        <td>{formatStat(item.wickets)}</td>
                        <td>{formatAverage(item.batting_average)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">No season statistics available yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* CAREER AWARDS */}

          <section className="pp-recent">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">CAREER HONOURS</span>
                <h2>Recognition earned.</h2>
              </div>
            </div>

            <div className="pp-overview-grid">
              <StatCard
                label="Player of the Match"
                value={formatStat(profile.awards?.player_of_match)}
                note="Match awards"
              />

              <StatCard
                label="Player of the Series"
                value={formatStat(profile.awards?.player_of_series)}
                note="Tournament awards"
              />

              <StatCard
                label="Best Batsman"
                value={formatStat(profile.awards?.best_batsman)}
                note="Tournament awards"
              />

              <StatCard
                label="Best Bowler"
                value={formatStat(profile.awards?.best_bowler)}
                note="Tournament awards"
              />
            </div>

            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Tournament</th>
                    <th>Player of the Match</th>
                    <th>Player of the Series</th>
                    <th>Best Batsman</th>
                    <th>Best Bowler</th>
                  </tr>
                </thead>

                <tbody>
                  {profile.awardBreakdown?.length > 0 ? (
                    profile.awardBreakdown.map((item) => (
                      <tr key={item.tournament_id}>
                        <td>{item.tournament_name}</td>
                        <td>{formatStat(item.player_of_match)}</td>
                        <td>{formatStat(item.player_of_series)}</td>
                        <td>{formatStat(item.best_batsman)}</td>
                        <td>{formatStat(item.best_bowler)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">No awards recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* BOTTOM BUTTONS */}

          <div className="pp-bottom-actions">

            <Link to="/players" className="pp-btn pp-btn-outline">
              ← Back to Players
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