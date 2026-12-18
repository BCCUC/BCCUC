
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import teams from '../data/teams'
import { getPlayerProfile } from '../services/playerService'
import './PlayerProfile.css'
import PlayerImage from '../components/PlayerImage'
// ============================================
// HELPERS
// ============================================

const DEFAULT_TEAM_COLOR = '#0878C9'

function normalize(value = '') {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, '')
}

function getPlayerTeam(player) {
  return teams.find((team) => (
    normalize(team.name) === normalize(player.team_name) ||
    normalize(team.id) === normalize(player.team_name) ||
    normalize(team.name) === normalize(player.team_short_name)
  ))
}

function formatStat(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  return Number(value).toLocaleString('en-IN')
}

function formatDecimal(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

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

// ============================================
// STATIC CRICKET PLAYER SILHOUETTE
// ============================================

function PlayerSilhouette({ color }) {
  return (
    <div className="pp-silhouette-wrap" aria-hidden="true">
      <div className="pp-silhouette-light" />

      <svg
        className="pp-silhouette"
        viewBox="0 0 500 620"
        preserveAspectRatio="xMidYMax meet"
      >
        <defs>
          <linearGradient id="pp-shirt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="#170D19" />
          </linearGradient>

          <linearGradient id="pp-body-shadow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#050811" />
            <stop offset="50%" stopColor="#111827" />
            <stop offset="100%" stopColor="#030711" />
          </linearGradient>

          <linearGradient id="pp-bat-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1D7A3" />
            <stop offset="100%" stopColor="#92643B" />
          </linearGradient>
        </defs>

        {/* Bat behind player */}
        <g transform="rotate(18 365 260)">
          <rect
            x="354"
            y="65"
            width="25"
            height="330"
            rx="7"
            fill="url(#pp-bat-gradient)"
          />
          <rect
            x="354"
            y="42"
            width="25"
            height="65"
            rx="8"
            fill="#171B27"
          />
        </g>

        {/* Head */}
        <path
          d="
            M183 115
            C183 55 214 24 253 24
            C295 24 326 59 326 115
            L317 187
            C309 218 283 240 253 240
            C220 240 195 215 189 184Z
          "
          fill="#050810"
          stroke="#AAB4C4"
          strokeOpacity=".35"
          strokeWidth="3"
        />

        {/* Helmet */}
        <path
          d="
            M174 118
            C165 40 205 5 254 5
            C310 5 339 50 333 119
            L310 123
            C310 73 286 49 253 49
            C218 49 194 77 194 123Z
          "
          fill="#111827"
        />

        <path
          d="M174 110 L334 110 L359 137 L329 147 L190 137Z"
          fill="#A9B8CD"
          stroke="#E7EDF5"
          strokeWidth="3"
        />

        {/* Neck */}
        <path
          d="M218 210 L292 210 L300 270 L210 270Z"
          fill="#080C16"
        />

        {/* Torso */}
        <path
          d="
            M167 245
            C193 224 218 222 253 230
            C290 221 320 231 345 250
            L393 414
            C355 460 301 481 253 481
            C203 481 148 459 112 414Z
          "
          fill="url(#pp-shirt)"
          stroke="rgba(255,255,255,.22)"
          strokeWidth="4"
        />

        {/* Jersey collar */}
        <path
          d="M216 237 L253 278 L291 237"
          fill="none"
          stroke="#E6C47A"
          strokeWidth="8"
          strokeLinejoin="round"
        />

        {/* Left arm */}
        <path
          d="
            M169 257
            C130 256 109 287 96 332
            L56 423
            C48 448 66 465 88 454
            L127 426
            L201 326Z
          "
          fill="#070B14"
          stroke="#8793A6"
          strokeOpacity=".2"
          strokeWidth="3"
        />

        {/* Right arm */}
        <path
          d="
            M344 260
            C383 267 400 306 408 349
            L438 419
            C447 443 427 463 407 451
            L373 423
            L316 328Z
          "
          fill="#070B14"
          stroke="#8793A6"
          strokeOpacity=".2"
          strokeWidth="3"
        />

        {/* Gloves */}
        <path
          d="M49 414 Q74 396 103 419 L112 446 Q92 476 64 463 Q43 450 49 414Z"
          fill="#E8EDF4"
        />

        <path
          d="M404 412 Q428 397 451 420 L455 449 Q432 474 409 456 Q394 442 404 412Z"
          fill="#E8EDF4"
        />

        {/* Legs */}
        <path
          d="M142 445 L253 470 L249 579 L171 579 L125 513Z"
          fill="#101B30"
          stroke="#68768C"
          strokeOpacity=".2"
          strokeWidth="3"
        />

        <path
          d="M253 470 L360 444 L389 513 L344 580 L256 580Z"
          fill="#16243C"
          stroke="#68768C"
          strokeOpacity=".2"
          strokeWidth="3"
        />

        {/* Shoes */}
        <path
          d="M170 560 L248 560 L252 600 L113 600 Q116 579 170 560Z"
          fill="#E9EDF4"
        />

        <path
          d="M260 560 L345 559 L398 600 L260 600Z"
          fill="#E9EDF4"
        />

        {/* Ground shadow */}
        <ellipse
          cx="255"
          cy="607"
          rx="185"
          ry="10"
          fill="#000"
          opacity=".45"
        />
      </svg>

      <span className="pp-silhouette-caption">BCCUC • CRICKET</span>
    </div>
  )
}

// ============================================
// STATISTICS CARD
// ============================================

function StatCard({ label, value, note, featured = false }) {
  return (
    <article
      className={`pp-stat-card ${featured ? 'pp-stat-card-featured' : ''}`}
    >
      <div className="pp-stat-heading">
        <span className="pp-stat-label">{label}</span>
        <span className="pp-stat-dot" />
      </div>

      <strong className="pp-stat-value">{value ?? '—'}</strong>

      {note && (
        <small className="pp-stat-note">{note}</small>
      )}
    </article>
  )
}

// ============================================
// MAIN PLAYER PROFILE
// ============================================

function PlayerProfile() {
  const { id } = useParams()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Existing API request - unchanged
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

  // Loading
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

  // Error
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

  // ============================================
  // PLAYER DATA
  // ============================================

  const player = profile.player
  const career = profile.career || {}
  const awards = profile.awards || {}

  const team = getPlayerTeam(player)

  const teamColor =
    team?.id === 'brotherhood-xi'
      ? '#228B22'
      : team?.primary || DEFAULT_TEAM_COLOR

  const teamName =
    player.team_name ||
    player.team_short_name ||
    'Unassigned'

  const playerName =
    player.full_name ||
    player.display_name ||
    'Player'

  const role = player.role || 'Player'

  const initials = getInitials(playerName)

  // These are optional field-name fallbacks.
  // They do not affect the API request.
  const jerseyNumber =
    player.jersey_number ??
    player.jersey_no ??
    player.shirt_number ??
    player.number ??
    '—'

  const bestBowling = career.best_bowling
    ? `${formatStat(career.best_bowling.wickets)}/${formatStat(career.best_bowling.runsConceded)}`
    : '—'

  // ============================================
  // CAREER OVERVIEW
  // ============================================

  const overviewStats = [
    {
      label: 'Matches Played',
      value: formatStat(career.matches),
      note: 'Career appearances',
    },
    {
      label: 'Total Runs',
      value: formatStat(career.runs),
      note: 'Career runs scored',
    },
    {
      label: 'Total Wickets',
      value: formatStat(career.wickets),
      note: 'Career wickets taken',
    },
    {
      label: 'Batting Average',
      value: formatDecimal(career.batting_average),
      note: 'Runs per dismissal',
    },
    {
      label: 'Highest Score',
      value: formatStat(career.highest_score),
      note: 'Best batting score',
    },
    {
      label: 'Strike Rate',
      value: formatDecimal(career.strike_rate),
      note: 'Runs per 100 balls',
    },
  ]

  // ============================================
  // BATTING STATISTICS
  // ============================================

  const battingStats = [
    { label: 'Batting Innings', value: formatStat(career.batting_innings), note: 'Innings played' },
    { label: 'Total Runs', value: formatStat(career.runs), note: 'Runs scored' },
    { label: 'Balls Faced', value: formatStat(career.balls_faced), note: 'Deliveries faced' },
    { label: 'Highest Score', value: formatStat(career.highest_score), note: 'Best individual score' },
    { label: 'Batting Average', value: formatDecimal(career.batting_average), note: 'Runs per dismissal' },
    { label: 'Strike Rate', value: formatDecimal(career.strike_rate), note: 'Runs per 100 balls' },
    { label: 'Fours', value: formatStat(career.fours), note: 'Boundaries' },
    { label: 'Sixes', value: formatStat(career.sixes), note: 'Maximums' },
    { label: 'Half-centuries', value: formatStat(career.fifties), note: '50-run scores' },
    { label: 'Centuries', value: formatStat(career.hundreds), note: '100-run scores' },
    { label: 'Dismissals', value: formatStat(career.dismissals), note: 'Times dismissed' },
  ]

  // ============================================
  // BOWLING STATISTICS
  // ============================================

  const bowlingStats = [
    { label: 'Bowling Innings', value: formatStat(career.bowling_innings), note: 'Innings bowled' },
    { label: 'Overs Bowled', value: career.bowling_overs ?? '—', note: `${formatStat(career.bowling_legal_balls)} legal balls` },
    { label: 'Wickets', value: formatStat(career.wickets), note: 'Wickets taken' },
    { label: 'Runs Conceded', value: formatStat(career.runs_conceded), note: 'Runs given away' },
    { label: 'Economy Rate', value: formatDecimal(career.economy), note: 'Runs per over' },
    { label: 'Bowling Average', value: formatDecimal(career.bowling_average), note: 'Runs per wicket' },
    { label: 'Maidens', value: formatStat(career.maidens), note: 'Maiden overs' },
    { label: 'Best Bowling', value: bestBowling, note: 'Wickets / runs conceded' },
  ]

  // ============================================
  // RENDER
  // ============================================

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

        {/* ======================================
            PLAYER HERO
        ====================================== */}

        <section className="pp-hero">
          <div className="pp-hero-pattern" />

          <div className="pp-container pp-hero-inner">

            <Link to="/players" className="pp-back-link">
              <span>←</span>
              Back to Players
            </Link>

            <div className="pp-hero-grid">

              {/* LEFT: PLAYER SILHOUETTE */}

              <div className="pp-hero-art">
                <div className="pp-art-circle" />
                <div className="pp-art-ring" />

                <PlayerImage
                   player={player}
                  className="pp-player-photo"
                />
              </div>

              {/* RIGHT: PLAYER INFORMATION */}

              <div className="pp-hero-information">

                <div className="pp-brand-line">
                  <span className="pp-bccuc-tag">BCCUC</span>
                  <span className="pp-brand-label">PLAYER PROFILE</span>
                </div>

                <h1 className="pp-player-name">{playerName}</h1>

                <div className="pp-player-id">
                  <span>PLAYER ID</span>
                  <strong>{String(player.id).slice(0, 8).toUpperCase()}</strong>
                </div>

                <div className="pp-hero-details">

                  <div className="pp-jersey-box">
                    <span>JERSEY NO.</span>
                    <strong>{jerseyNumber}</strong>
                  </div>

                  <div className="pp-role-box">
                    <span>PLAYER ROLE</span>
                    <strong>{role}</strong>
                    <small>{initials}</small>
                  </div>

                </div>

                <div className="pp-hero-team">

                  <div className="pp-team-logo-wrap">
                    {team?.logo ? (
                      <img
                        src={team.logo}
                        alt={`${team.name} logo`}
                        className="pp-team-logo"
                      />
                    ) : (
                      <span className="pp-team-placeholder">
                        {getInitials(teamName)}
                      </span>
                    )}
                  </div>

                  <div className="pp-team-info">
                    <small>REPRESENTING</small>
                    <strong>{teamName}</strong>
                  </div>

                </div>

              </div>
            </div>
          </div>
        </section>

        {/* ======================================
            PAGE CONTENT
        ====================================== */}

        <div className="pp-container pp-content">

          {/* CAREER OVERVIEW */}

          <section className="pp-section">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">CAREER SUMMARY</span>
                <h2>Career Overview</h2>
                <p>
                  Overall performance across all tournaments and seasons.
                </p>
              </div>

              <span className="pp-section-index">01</span>
            </div>

            <div className="pp-stats-grid pp-overview-grid">
              {overviewStats.map((stat) => (
                <StatCard
                  key={stat.label}
                  {...stat}
                  featured
                />
              ))}
            </div>

          </section>

          {/* BATTING */}

          <section className="pp-section">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">WITH THE BAT</span>
                <h2>Batting Statistics</h2>
                <p>
                  A complete breakdown of the player's batting record.
                </p>
              </div>

              <span className="pp-section-index">02</span>
            </div>

            <div className="pp-stats-grid">
              {battingStats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </div>

          </section>

          {/* BOWLING */}

          <section className="pp-section">

            <div className="pp-section-heading">
              <div>
                <span className="pp-kicker">WITH THE BALL</span>
                <h2>Bowling Statistics</h2>
                <p>
                  A complete breakdown of the player's bowling record.
                </p>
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
                <p>
                  Performance across individual tournaments.
                </p>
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
                      <td colSpan="6">
                        No tournament statistics available yet.
                      </td>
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
                      <td colSpan="5">
                        No season statistics available yet.
                      </td>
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
                <p>
                  Recognition earned throughout the player's career.
                </p>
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
                      <td colSpan="5">
                        No awards recorded yet.
                      </td>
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
