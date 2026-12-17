
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import teams from '../data/teams'
import { getPlayerProfile } from '../services/playerService'
import './PlayerProfile.css'

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const DEFAULT_TEAM_COLOR = '#0878C9'

function normalize(value = '') {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, '')
}

function getPlayerTeam(player) {
  return teams.find((team) => {
    return (
      normalize(team.name) === normalize(player.team_name) ||
      normalize(team.id) === normalize(player.team_name) ||
      normalize(team.name) === normalize(player.team_short_name)
    )
  })
}

function formatStat(value) {
  if (value === null || value === undefined || value === '') return '—'
  return Number(value).toLocaleString('en-IN')
}

function formatDecimal(value) {
  if (value === null || value === undefined || value === '') return '—'
  return Number(value).toFixed(2)
}

function getInitials(name = 'Player') {
  return name
    .replace(/\./g, '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

// --------------------------------------------------
// REUSABLE STAT CARD
// --------------------------------------------------

function StatCard({ label, value, note, featured = false }) {
  return (
    <article className={`pp-stat-card ${featured ? 'pp-stat-card-featured' : ''}`}>
      <span className="pp-stat-label">{label}</span>
      <strong className="pp-stat-value">{value ?? '—'}</strong>
      {note && <small className="pp-stat-note">{note}</small>}
    </article>
  )
}

// --------------------------------------------------
// CRICKET PLAYER ARTWORK
// Reusable SVG - no individual player image required
// --------------------------------------------------

function CricketArtwork({ color }) {
  return (
    <div className="pp-artwork">
      <div className="pp-artwork-ring pp-artwork-ring-one" />
      <div className="pp-artwork-ring pp-artwork-ring-two" />
      <div className="pp-artwork-glow" />

      <svg
        className="pp-player-svg"
        viewBox="0 0 420 480"
        role="img"
        aria-label="Illustration of a cricket batter"
      >
        <defs>
          <linearGradient id="pp-jersey" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="#10264D" />
          </linearGradient>
          <linearGradient id="pp-bat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E8C58A" />
            <stop offset="100%" stopColor="#A66D37" />
          </linearGradient>
        </defs>

        <ellipse cx="212" cy="442" rx="142" ry="18" fill="#020817" opacity=".5" />

        {/* Bat */}
        <g transform="rotate(23 300 210)">
          <rect x="290" y="54" width="19" height="245" rx="8" fill="url(#pp-bat)" />
          <rect x="291" y="43" width="17" height="48" rx="7" fill="#242C3B" />
          <path d="M290 296 L309 296 L321 367 Q300 382 278 367 Z" fill="#C18B51" />
          <path d="M294 100 L305 100 L305 278 L294 278 Z" fill="#F7D9A8" opacity=".35" />
        </g>

        {/* Legs */}
        <path d="M165 310 L225 310 L210 424 L165 424 L151 365 Z" fill="#182C4E" />
        <path d="M225 306 L273 317 L291 414 L249 430 L216 365 Z" fill="#243B61" />
        <path d="M164 407 L213 407 L211 445 L143 445 Q137 430 164 407Z" fill="#E9EDF5" />
        <path d="M249 409 L291 402 L319 442 L252 449 Q235 432 249 409Z" fill="#E9EDF5" />

        {/* Body */}
        <path
          d="M150 144 Q180 117 224 128 L270 151 L287 267 L263 329
             Q210 354 148 323 L130 250 Z"
          fill="url(#pp-jersey)"
          stroke="#FFFFFF"
          strokeOpacity=".16"
          strokeWidth="3"
        />

        {/* Jersey details */}
        <path d="M183 139 L210 177 L238 137" fill="none" stroke="#FFFFFF" strokeOpacity=".65" strokeWidth="5" />
        <path d="M145 210 L270 210" stroke="#FFFFFF" strokeOpacity=".12" strokeWidth="3" />
        <path d="M157 269 L265 269" stroke="#FFFFFF" strokeOpacity=".12" strokeWidth="3" />

        {/* Neck */}
        <path d="M183 111 L185 145 Q207 165 229 142 L226 107 Z" fill="#B97953" />

        {/* Head */}
        <path
          d="M164 59 Q170 20 210 23 Q253 26 254 72
             L246 111 Q229 140 204 135 Q172 126 164 91 Z"
          fill="#B97953"
        />

        {/* Helmet */}
        <path d="M154 73 Q148 14 205 10 Q264 10 267 70 L249 76
                 Q239 42 207 41 Q176 43 168 77 Z"
              fill="#182943" />
        <path d="M155 68 L267 68 L285 88 L252 94 L165 87 Z"
              fill="#A9B9D0" />
        <path d="M165 87 L248 93" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth="3" />

        {/* Arms */}
        <path d="M146 155 Q119 164 107 209 L76 274
                 Q73 291 89 297 L111 285 L153 225 L177 179 Z"
              fill="#B97953" />
        <path d="M259 157 Q291 158 305 191 L330 229
                 Q340 247 323 257 L304 247 L268 211 L244 179 Z"
              fill="#B97953" />

        {/* Gloves */}
        <path d="M70 265 Q82 252 105 269 L113 286 L92 310
                 Q67 305 62 287 Z"
              fill="#E8EDF5" />
        <path d="M312 231 Q331 222 344 240 L349 258 L327 271
                 Q306 265 303 248 Z"
              fill="#E8EDF5" />

        {/* Bat grip */}
        <path d="M329 242 L346 250" stroke="#D6DEE9" strokeWidth="7" strokeLinecap="round" />
      </svg>

      <span className="pp-artwork-caption">BCCUC • CRICKET</span>
    </div>
  )
}

// --------------------------------------------------
// MAIN PLAYER PROFILE
// --------------------------------------------------

function PlayerProfile() {
  const { id } = useParams()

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
      <div className="pp-page pp-state-page">
        <Navbar />
        <main className="pp-state-content">
          <span className="pp-kicker">BCCUC PLAYER PROFILE</span>
          <h1>Loading player profile...</h1>
        </main>
        <Footer />
      </div>
    )
  }

  if (error || !profile?.player) {
    return (
      <div className="pp-page pp-state-page">
        <Navbar />
        <main className="pp-state-content">
          <span className="pp-kicker">PLAYER PROFILE</span>
          <h1>{error ? 'Unable to load profile.' : 'Player not found.'}</h1>
          <p>{error || "We couldn't find a player matching this profile."}</p>
          <Link to="/players" className="pp-button pp-button-primary">
            Back to Players
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const player = profile.player
  const career = profile.career || {}
  const awards = profile.awards || {}

  const team = getPlayerTeam(player)
  const teamColor =
    team?.id === 'brotherhood-xi'
      ? '#228B22'
      : team?.primary || DEFAULT_TEAM_COLOR

  const teamName = player.team_name || player.team_short_name || 'Unassigned'
  const playerName = player.full_name || player.display_name || 'Player'
  const role = player.role || 'Player'
  const initials = getInitials(playerName)

  const bestBowling = career.best_bowling
    ? `${formatStat(career.best_bowling.wickets)}/${formatStat(career.best_bowling.runsConceded)}`
    : '—'

  const battingStats = [
    { label: 'Batting innings', value: formatStat(career.batting_innings), note: 'Innings played' },
    { label: 'Total runs', value: formatStat(career.runs), note: 'Runs scored' },
    { label: 'Balls faced', value: formatStat(career.balls_faced), note: 'Deliveries faced' },
    { label: 'Highest score', value: formatStat(career.highest_score), note: 'Best individual score' },
    { label: 'Batting average', value: formatDecimal(career.batting_average), note: 'Runs per dismissal' },
    { label: 'Strike rate', value: formatDecimal(career.strike_rate), note: 'Runs per 100 balls' },
    { label: 'Fours', value: formatStat(career.fours), note: 'Boundaries' },
    { label: 'Sixes', value: formatStat(career.sixes), note: 'Maximums' },
    { label: 'Half-centuries', value: formatStat(career.fifties), note: '50-run scores' },
    { label: 'Centuries', value: formatStat(career.hundreds), note: '100-run scores' },
    { label: 'Dismissals', value: formatStat(career.dismissals), note: 'Times dismissed' },
  ]

  const bowlingStats = [
    { label: 'Bowling innings', value: formatStat(career.bowling_innings), note: 'Innings bowled' },
    { label: 'Overs bowled', value: career.bowling_overs ?? '—', note: `${formatStat(career.bowling_legal_balls)} legal balls` },
    { label: 'Wickets', value: formatStat(career.wickets), note: 'Wickets taken' },
    { label: 'Runs conceded', value: formatStat(career.runs_conceded), note: 'Runs given away' },
    { label: 'Economy rate', value: formatDecimal(career.economy), note: 'Runs per over' },
    { label: 'Bowling average', value: formatDecimal(career.bowling_average), note: 'Runs per wicket' },
    { label: 'Maidens', value: formatStat(career.maidens), note: 'Maiden overs' },
    { label: 'Best bowling', value: bestBowling, note: 'Wickets / runs conceded' },
  ]

  const overviewStats = [
    { label: 'Matches played', value: formatStat(career.matches), note: 'Career appearances' },
    { label: 'Total runs', value: formatStat(career.runs), note: 'Career runs scored' },
    { label: 'Total wickets', value: formatStat(career.wickets), note: 'Career wickets taken' },
    { label: 'Batting average', value: formatDecimal(career.batting_average), note: 'Runs per dismissal' },
    { label: 'Highest score', value: formatStat(career.highest_score), note: 'Best batting score' },
    { label: 'Strike rate', value: formatDecimal(career.strike_rate), note: 'Runs per 100 balls' },
  ]

  return (
    <div
      className="pp-page"
      style={{
        '--pp-team-color': teamColor,
        '--pp-team-glow': `${teamColor}45`,
      }}
    >
      <Navbar />

      <main>
        {/* PLAYER HERO */}

        <section className="pp-hero">
          <div className="pp-hero-pattern" aria-hidden="true" />

          <div className="pp-container pp-hero-inner">
            <Link to="/players" className="pp-back-link">
              <span>←</span> Back to Players
            </Link>

            <div className="pp-hero-grid">
              <div className="pp-hero-copy">
                <span className="pp-kicker">BCCUC • PLAYER PROFILE</span>

                <h1 className="pp-player-name">{playerName}</h1>

                <div className="pp-player-meta">
                  <span className="pp-team-dot" />
                  <span>{teamName}</span>
                  <span className="pp-meta-divider" />
                  <span>{role}</span>
                </div>

                <div className="pp-player-tags">
                  <span>Career Statistics</span>
                  <span>Player ID: {String(player.id).slice(0, 8).toUpperCase()}</span>
                </div>

                <div className="pp-hero-team">
                  {team?.logo && (
                    <img
                      src={team.logo}
                      alt={`${team.name} logo`}
                      className="pp-team-logo"
                    />
                  )}
                  <div>
                    <small>REPRESENTING</small>
                    <strong>{teamName}</strong>
                  </div>
                </div>
              </div>

              <div className="pp-hero-visual">
                <CricketArtwork color={teamColor} />
                <div className="pp-hero-initials">{initials}</div>
              </div>
            </div>
          </div>
        </section>

        <div className="pp-container pp-content">
          {/* CAREER OVERVIEW */}

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">CAREER SUMMARY</span>
                <h2>Career Overview</h2>
                <p>Your overall performance across all tournaments and seasons.</p>
              </div>
              <span className="pp-section-index">01</span>
            </div>

            <div className="pp-stats-grid pp-overview-grid">
              {overviewStats.map((stat) => (
                <StatCard key={stat.label} {...stat} featured />
              ))}
            </div>
          </section>

          {/* BATTING STATISTICS */}

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">WITH THE BAT</span>
                <h2>Batting Statistics</h2>
                <p>A complete breakdown of the player's batting record.</p>
              </div>
              <span className="pp-section-index">02</span>
            </div>

            <div className="pp-stats-grid">
              {battingStats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </div>
          </section>

          {/* BOWLING STATISTICS */}

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">WITH THE BALL</span>
                <h2>Bowling Statistics</h2>
                <p>A complete breakdown of the player's bowling record.</p>
              </div>
              <span className="pp-section-index">03</span>
            </div>

            <div className="pp-stats-grid">
              {bowlingStats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </div>
          </section>

          {/* TOURNAMENT PERFORMANCE */}

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">TOURNAMENT RECORD</span>
                <h2>Tournament Performance</h2>
                <p>Performance across individual tournaments.</p>
              </div>
              <span className="pp-section-index">04</span>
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
                    profile.tournaments.map((item, index) => (
                      <tr key={item.tournament_id || index}>
                        <td>{item.tournament_name || '—'}</td>
                        <td>{item.season_name || '—'}</td>
                        <td>{formatStat(item.matches)}</td>
                        <td>{formatStat(item.runs)}</td>
                        <td>{formatStat(item.wickets)}</td>
                        <td>{formatDecimal(item.batting_average)}</td>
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

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">SEASON RECORD</span>
                <h2>Season Performance</h2>
                <p>Career performance grouped by season.</p>
              </div>
              <span className="pp-section-index">05</span>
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
                    profile.seasons.map((item, index) => (
                      <tr key={`${item.season_name}-${index}`}>
                        <td>{item.season_name || '—'}</td>
                        <td>{formatStat(item.matches)}</td>
                        <td>{formatStat(item.runs)}</td>
                        <td>{formatStat(item.wickets)}</td>
                        <td>{formatDecimal(item.batting_average)}</td>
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

          <section className="pp-section">
            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">CAREER HONOURS</span>
                <h2>Career Awards</h2>
                <p>Recognition earned throughout the player's career.</p>
              </div>
              <span className="pp-section-index">06</span>
            </div>

            <div className="pp-stats-grid pp-awards-grid">
              <StatCard
                label="Player of the Match"
                value={formatStat(awards.player_of_match)}
                note="Match awards"
              />
              <StatCard
                label="Player of the Series"
                value={formatStat(awards.player_of_series)}
                note="Tournament awards"
              />
              <StatCard
                label="Best Batsman"
                value={formatStat(awards.best_batsman)}
                note="Tournament awards"
              />
              <StatCard
                label="Best Bowler"
                value={formatStat(awards.best_bowler)}
                note="Tournament awards"
              />
            </div>

            <div className="pp-table-wrap pp-award-table">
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
                    profile.awardBreakdown.map((item, index) => (
                      <tr key={item.tournament_id || index}>
                        <td>{item.tournament_name || '—'}</td>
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

          {/* BOTTOM ACTIONS */}

          <div className="pp-bottom-actions">
            <Link to="/players" className="pp-button pp-button-outline">
              ← Back to Players
            </Link>
            <Link to="/live-scores" className="pp-button pp-button-primary">
              Explore Live Scores →
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default PlayerProfile
