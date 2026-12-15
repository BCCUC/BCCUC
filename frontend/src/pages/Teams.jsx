import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import teamsTheme from '../data/teams'
import { getTeams } from '../services/teamService'
import './Teams.css'

function getTeamTheme(team) {
  return teamsTheme.find(
    (item) => item.id === team.id ||
      item.name.trim().toLowerCase() ===
      (team.name || '').trim().toLowerCase()
  ) || {}
}

function getPlayerName(player) {
  return player?.display_name || player?.full_name || 'Not announced'
}

function Teams() {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isActive = true

    const loadTeams = async () => {
      setLoading(true)
      setError('')

      try {
        const result = await getTeams()

        if (isActive) {
          setTeams(result.data || [])
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load teams.')
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    loadTeams()

    return () => {
      isActive = false
    }
  }, [retryCount])

  return (
    <div className="teams-page">
      <Navbar />

      <section className="teams-hero">
        <div className="teams-hero-bg">
          <div className="hero-glow hero-glow-left"></div>
          <div className="hero-glow hero-glow-right"></div>

          <div className="hero-orbit hero-orbit-one"></div>
          <div className="hero-orbit hero-orbit-two"></div>
          <div className="hero-orbit hero-orbit-three"></div>

          <div className="hero-shape hero-shape-one"></div>
          <div className="hero-shape hero-shape-two"></div>
          <div className="hero-shape hero-shape-three"></div>

          <div className="hero-line hero-line-left"></div>
          <div className="hero-line hero-line-right"></div>
        </div>

        <div className="teams-hero-content">
          <h1>TEAMS</h1>
          <p>Eight Teams. Eight Passions. One Unity.</p>
        </div>
      </section>

      <section className="teams-section">
        <div className="teams-section-heading">
          <div>
            <span className="teams-label">
              MEET THE COMPETITORS
            </span>
            <h2>Meet Our Teams</h2>
          </div>

          <span className="teams-count">
            {loading ? 'LOADING...' : `${String(teams.length).padStart(2, '0')} TEAMS`}
          </span>
        </div>

        {loading ? (
          <div className="teams-data-state">
            <h3>Loading teams...</h3>
            <p>Please wait while we retrieve the team directory.</p>
          </div>
        ) : error ? (
          <div className="teams-data-state">
            <h3>Unable to load teams.</h3>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try Again
            </button>
          </div>
        ) : teams.length > 0 ? (
          <div className="teams-grid">
            {teams.map((team) => {
              const theme = getTeamTheme(team)
              const captainName = getPlayerName(team.captain)
              const logo = theme.logo || team.logo_url || team.logo

              console.log(team.name, theme.logo, logo)

              return (
                <Link
                  to={`/teams/${team.id}`}
                  className="team-card"
                  key={team.id}
                  style={{
                    '--team-primary': theme.primary || '#0879D1',
                    '--team-banner': theme.banner || '#13224a',
                    '--team-accent': theme.accent || '#e5bd5c',
                    '--team-text': theme.text || '#FFFFFF',
                  }}
                >
                  <div className="team-card-banner">
                    <div className="team-pattern team-pattern-left"></div>
                    <div className="team-pattern team-pattern-right"></div>

                    <div className="team-logo-wrap">
                      {logo ? (
                        <img
                          src={logo}
                          alt={`${team.name} logo`}
                          className="team-logo"
                          loading="lazy"
                        />
                      ) : (
                        <span className="team-logo-placeholder">
                          {(team.short_name || team.name || 'T')
                            .slice(0, 3)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="team-card-footer">
                    <h3>{team.name}</h3>
                    <p className="team-card-captain">
                      Captain: {captainName}
                    </p>
                    <p className="team-card-player-count">
                      {(team.players || []).length} Active Players
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="teams-data-state">
            <h3>No active teams found.</h3>
            <p>Team information will appear here once teams are available.</p>
          </div>
        )}
      </section>

      <Footer />
    </div>
  )
}

export default Teams