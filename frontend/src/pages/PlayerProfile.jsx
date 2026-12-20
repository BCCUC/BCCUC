import { useEffect, useRef, useState } from 'react'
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

// Tabs scroll to these section ids
const TABS = [
  { id: 'pp-overview', label: 'Overview' },
  { id: 'pp-batting', label: 'Batting' },
  { id: 'pp-bowling', label: 'Bowling' },
  { id: 'pp-tournaments', label: 'Tournaments' },
  { id: 'pp-seasons', label: 'Seasons' },
  { id: 'pp-awards', label: 'Awards' },
]

// Team colours: `color` fills the hero, `accent` is the lighter/brighter
// version used on dark backgrounds (labels, lines, buttons).
const TEAM_THEMES = {
  unityvipers:        { color: '#D62828', accent: '#FF5A5F' }, // red
  unitylegends:       { color: '#F3F5F9', accent: '#FFFFFF' }, // white
  brotherhoodxi:      { color: '#8F99A6', accent: '#C3CAD4' }, // grey
  gladiators:         { color: '#7A1F2B', accent: '#E0566B' }, // maroon
  royalmavericks:     { color: '#F6C90E', accent: '#F6C90E' }, // yellow
  challengers:        { color: '#F57C00', accent: '#FF9A3D' }, // orange
  streetstars:        { color: '#1E5BD8', accent: '#5B8DFF' }, // blue
  friendshipwarriors: { color: '#5BC0F0', accent: '#5BC0F0' }, // sky blue
}

// Picks dark or white text for a given background colour
function readableOn(hex = '') {
  const value = String(hex).replace('#', '')
  if (value.length !== 6) return '#ffffff'

  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))

  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#0a1226' : '#ffffff'
}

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

function getTeamTheme(player, team) {
  const names = normalize(
    [player.team_name, player.team_short_name, team?.name, team?.id]
      .filter(Boolean)
      .join('')
  )

  const key = Object.keys(TEAM_THEMES).find((item) => names.includes(item))
  if (key) return TEAM_THEMES[key]

  const fallback = team?.primary || DEFAULT_TEAM_COLOR
  return { color: fallback, accent: fallback }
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
// SMALL COMPONENTS
// ============================================

function StatCard({ label, value, note, featured = false, index = 0 }) {
  return (
    <article
      className={`pp-stat-card pp-reveal ${featured ? 'pp-stat-card-featured' : ''}`}
      style={{ '--i': index }}
    >
      <div className="pp-stat-heading">
        <span className="pp-stat-label">{label}</span>
        <span className="pp-stat-dot" />
      </div>

      <strong className="pp-stat-value">{value ?? '—'}</strong>

      {note && <small className="pp-stat-note">{note}</small>}
    </article>
  )
}

function Section({ id, kicker, title, text, children }) {
  return (
    <section className="pp-section" id={id}>
      <div className="pp-section-heading">
        <div>
          <span className="pp-kicker">{kicker}</span>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
      </div>

      {children}
    </section>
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
  const [activeTab, setActiveTab] = useState(TABS[0].id)

  const pageRef = useRef(null)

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

  // Layout only: stat card reveal + active tab tracking
  useEffect(() => {
    const root = pageRef.current
    if (!root || loading || !profile) return undefined

    const cards = root.querySelectorAll('.pp-reveal')

    if (!('IntersectionObserver' in window)) {
      cards.forEach((el) => el.classList.add('is-visible'))
      return undefined
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.15 }
    )

    cards.forEach((el) => revealObserver.observe(el))

    const tabObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveTab(entry.target.id)
        })
      },
      { rootMargin: '-30% 0px -60% 0px' }
    )

    TABS.forEach((tab) => {
      const section = document.getElementById(tab.id)
      if (section) tabObserver.observe(section)
    })

    return () => {
      revealObserver.disconnect()
      tabObserver.disconnect()
    }
  }, [profile, loading])

  const goToSection = (sectionId) => {
    const section = document.getElementById(sectionId)
    if (!section) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    section.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })

    setActiveTab(sectionId)
  }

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

  // Team colour drives the left side of the hero
  const theme = getTeamTheme(player, team)
  const teamColor = theme.color
  const accentColor = theme.accent

  const teamName =
    player.team_name ||
    player.team_short_name ||
    'Unassigned'

  const playerName =
    player.full_name ||
    player.display_name ||
    'Player'

  const [firstName, ...otherNames] = playerName.trim().split(/\s+/)
  const lastName = otherNames.join(' ')

  const jerseyNumber =
    player.jersey_number ??
    player.jersey_no ??
    player.shirt_number ??
    player.number ??
    '—'

  const playerAge = player.age ?? null

  const bestBowling = career.best_bowling
    ? `${formatStat(career.best_bowling.wickets)}/${formatStat(career.best_bowling.runsConceded)}`
    : '—'

  // ============================================
  // STAT GROUPS
  // ============================================

  const overviewStats = [
    { label: 'Matches Played', value: formatStat(career.matches), note: 'Career appearances' },
    { label: 'Total Runs', value: formatStat(career.runs), note: 'Career runs scored' },
    { label: 'Total Wickets', value: formatStat(career.wickets), note: 'Career wickets taken' },
    { label: 'Batting Average', value: formatDecimal(career.batting_average), note: 'Runs per dismissal' },
    { label: 'Highest Score', value: formatStat(career.highest_score), note: 'Best batting score' },
    { label: 'Strike Rate', value: formatDecimal(career.strike_rate), note: 'Runs per 100 balls' },
  ]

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

  const awardStats = [
    { label: 'Player of the Match', value: formatStat(awards.player_of_match), note: 'Match awards' },
    { label: 'Player of the Series', value: formatStat(awards.player_of_series), note: 'Tournament awards' },
    { label: 'Best Batsman', value: formatStat(awards.best_batsman), note: 'Tournament awards' },
    { label: 'Best Bowler', value: formatStat(awards.best_bowler), note: 'Tournament awards' },
  ]

  // ============================================
  // RENDER
  // ============================================

  return (
    <div
      className="pp-page"
      ref={pageRef}
      style={{
        '--pp-team-color': teamColor,
        '--pp-accent': accentColor,
        '--pp-on-accent': readableOn(accentColor),
        '--pp-team-glow': `${accentColor}45`,
      }}
    >
      <Navbar />

      <main>

        {/* ======================================
            PLAYER HERO
        ====================================== */}

        <section className="pp-hero">

          {/* Stadium background */}
          <div className="pp-stadium" aria-hidden="true">
            <div className="pp-stadium-beams" />
            <div className="pp-stadium-lights" />
            <div className="pp-stadium-crowd" />
            <div className="pp-stadium-flashes" />
            <div className="pp-stadium-pitch" />
          </div>

          {/* Team colour wash on the left */}
          <div className="pp-hero-teambg" aria-hidden="true" />
          <div className="pp-hero-streaks" aria-hidden="true" />

          <div className="pp-container pp-hero-inner">

            <div className="pp-hero-topbar">
              <Link to="/players" className="pp-back-link">
                <span aria-hidden="true">←</span>
                Back to Players
              </Link>

              <span className="pp-hero-label">Player Profile</span>
            </div>

            <div className="pp-hero-grid">

              {/* LEFT: PLAYER IMAGE */}

              <div className="pp-hero-art">
                <div className="pp-art-glow" aria-hidden="true" />

                <PlayerImage
                  player={player}
                  className="pp-player-photo"
                />
              </div>

              {/* RIGHT: TEAM LOGO + NAME + DETAILS */}

              <div className="pp-hero-information">

                <div className="pp-name-row">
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

                  <h1 className="pp-player-name">
                    <span>{firstName}</span>
                    {lastName && <span>{lastName}</span>}
                  </h1>
                </div>

                <dl className="pp-meta">
                  {playerAge !== null && (
                    <div>
                      <dt>Age</dt>
                      <dd>{playerAge}</dd>
                    </div>
                  )}

                  <div>
                    <dt>Team</dt>
                    <dd>{teamName}</dd>
                  </div>

                  <div>
                    <dt>Jersey</dt>
                    <dd>{jerseyNumber}</dd>
                  </div>
                </dl>

              </div>

            </div>
          </div>

          {/* TABS */}

          <nav className="pp-tabs" aria-label="Profile sections">
            <div className="pp-container pp-tabs-inner">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={activeTab === tab.id ? 'active' : ''}
                  aria-current={activeTab === tab.id ? 'true' : undefined}
                  onClick={() => goToSection(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </nav>
        </section>

        {/* ======================================
            PAGE CONTENT
        ====================================== */}

        <div className="pp-container pp-content">

          <Section
            id="pp-overview"
            kicker="CAREER SUMMARY"
            title="Career Overview"
            text="Overall performance across all tournaments and seasons."
          >
            <div className="pp-stats-grid pp-overview-grid">
              {overviewStats.map((stat, index) => (
                <StatCard key={stat.label} {...stat} index={index} featured />
              ))}
            </div>
          </Section>

          <Section
            id="pp-batting"
            kicker="WITH THE BAT"
            title="Batting Statistics"
            text="A complete breakdown of the player's batting record."
          >
            <div className="pp-stats-grid">
              {battingStats.map((stat, index) => (
                <StatCard key={stat.label} {...stat} index={index % 4} />
              ))}
            </div>
          </Section>

          <Section
            id="pp-bowling"
            kicker="WITH THE BALL"
            title="Bowling Statistics"
            text="A complete breakdown of the player's bowling record."
          >
            <div className="pp-stats-grid">
              {bowlingStats.map((stat, index) => (
                <StatCard key={stat.label} {...stat} index={index % 4} />
              ))}
            </div>
          </Section>

          <Section
            id="pp-tournaments"
            kicker="TOURNAMENT RECORD"
            title="Tournament Performance"
            text="Performance across individual tournaments."
          >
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
          </Section>

          <Section
            id="pp-seasons"
            kicker="SEASON RECORD"
            title="Season Performance"
            text="Career performance grouped by season."
          >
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
          </Section>

          <Section
            id="pp-awards"
            kicker="CAREER HONOURS"
            title="Career Awards"
            text="Recognition earned throughout the player's career."
          >
            <div className="pp-stats-grid pp-awards-grid">
              {awardStats.map((stat, index) => (
                <StatCard key={stat.label} {...stat} index={index} />
              ))}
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
          </Section>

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
