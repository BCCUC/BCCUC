import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import teamsTheme from '../data/teams'
import { getTeamDetails } from '../services/teamService'
import './TeamDetails.css'

function getPlayerName(player) {
  return player?.display_name || player?.full_name || 'Not announced'
}

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function TeamDetails() {
  const { id } = useParams()

  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isActive = true

    const loadTeam = async () => {
      setLoading(true)
      setError('')
      setTeam(null)

      try {
        const result = await getTeamDetails(id)

        if (isActive) {
          setTeam(result.data || null)
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load team details.')
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    loadTeam()

    return () => {
      isActive = false
    }
  }, [id, retryCount])

  const theme = teamsTheme.find(
    (item) =>
      item.name.trim().toLowerCase() ===
      (team?.name || '').trim().toLowerCase()
  ) || {}

  const captain = team?.captain
  const players = team?.players || []
  const logo = team?.logo_url || theme.logo

  if (loading) {
    return (
      <div className="team-details-page">
        <Navbar />
        <div className="team-not-found">
          <h2>Loading team...</h2>
          <p>Please wait while we retrieve the team profile.</p>
        </div>
        <Footer />
      </div>
    )
  }

  if (error || !team) {
    return (
      <div className="team-details-page">
        <Navbar />
        <div className="team-not-found">
          <h2>{error ? 'Unable to Load Team' : 'Team Not Found'}</h2>
          {error && <p>{error}</p>}

          {error && (
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try Again
            </button>
          )}

          <Link to="/teams">Back to Teams</Link>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="team-details-page">
      <Navbar />

      <section
        className="team-details-hero"
        style={{
          '--team-primary': theme.primary || '#0879D1',
          '--team-banner': theme.banner || '#13224a',
        }}
      >
        <Link to="/teams" className="team-back-link">
          ← Back to Teams
        </Link>

        {logo && <img src={logo} alt={`${team.name} logo`} />}

        <h1>{team.name}</h1>
        <p>Unity Cricket League</p>
      </section>

      <section className="team-details-content">
        <div className="team-info-card">
          <span>TEAM PROFILE</span>
          <h2>{team.name}</h2>
          <p>
            {team.description ||
              `Welcome to the official team profile of ${team.name}.`}
          </p>
        </div>

        <div className="team-info-grid">
          <div className="team-info-card">
            <span>TEAM CAPTAIN</span>

            {captain ? (
              <>
                {captain.profile_image_url ? (
                  <img
                    src={captain.profile_image_url}
                    alt={getPlayerName(captain)}
                    className="team-captain-image"
                  />
                ) : (
                  <div className="team-captain-initials">
                    {getInitials(getPlayerName(captain))}
                  </div>
                )}

                <h3>{getPlayerName(captain)}</h3>
<span className="team-registered-badge">
  <span className="team-registered-dot"></span>
  REGISTERED
</span>
{captain.role && captain.role.trim().toLowerCase() !== 'unassigned' && (
  <p>{captain.role}</p>
)}
                {captain.jersey_number && (
                  <p>Jersey No. {captain.jersey_number}</p>
                )}
              </>
            ) : (
              <h3>To be announced</h3>
            )}
          </div>

          <div className="team-info-card">
            <span>PLAYING SQUAD</span>
            <h3>{players.length} Active Players</h3>
            <p>Registered players in this team.</p>
          </div>

          <div className="team-info-card">
            <span>TEAM INFORMATION</span>
            <h3>{team.short_name || team.name}</h3>
            <p>Official Unity Cricket League team.</p>
          </div>
        </div>

        <section className="team-squad-section">
          <div className="team-squad-heading">
            <div>
              <span>THE TEAM</span>
              <h2>Playing Squad</h2>
            </div>

            <span>{players.length} PLAYERS</span>
          </div>

          {players.length > 0 ? (
            <div className="team-squad-grid">
              {players.map((player, index) => {
                const playerName = getPlayerName(player)

                return (
                  <Link
                    to={`/players/${player.id}`}
                    className="team-player-card"
                    key={player.id}
                  >
                    <div className="team-player-avatar">
                      {player.profile_image_url ? (
                        <img
                          src={player.profile_image_url}
                          alt={playerName}
                          loading="lazy"
                        />
                      ) : (
                        <span>{getInitials(playerName)}</span>
                      )}
                    </div>

                    <div className="team-player-info">
                      <span className="team-player-number">
                        {player.jersey_number
                          ? `#${player.jersey_number}`
                          : `PLAYER ${String(index + 1).padStart(2, '0')}`}
                      </span>

                      <h3>{playerName}</h3>

<span className="team-registered-badge">
  <span className="team-registered-dot"></span>
  REGISTERED
</span>

{player.role && player.role.trim().toLowerCase() !== 'unassigned' && (
  <p>{player.role}</p>
)}
                    </div>

                    <span className="team-player-arrow">→</span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="team-squad-empty">
              <h3>No active players registered.</h3>
              <p>The playing squad will appear here when players are assigned to this team.</p>
            </div>
          )}
        </section>
      </section>

      <Footer />
    </div>
  )
}

export default TeamDetails