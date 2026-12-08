
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { players } from '../data/players'
import './Players.css'

function Players() {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('az')

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase()

    const result = players.filter((player) => {
      return [
        player.name,
        player.fullName,
        player.team,
        player.role,
      ].some((value) =>
        value.toLowerCase().includes(query)
      )
    })

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case 'za':
          return b.fullName.localeCompare(a.fullName)

        case 'runs':
          return b.batting.runs - a.batting.runs

        case 'wickets':
          return b.bowling.wickets - a.bowling.wickets

        case 'matches':
          return b.batting.matches - a.batting.matches

        default:
          return a.fullName.localeCompare(b.fullName)
      }
    })
  }, [search, sortBy])

  return (
    <div className="pp-page players-page">
      <Navbar />

      <main>
        <section className="pp-hero">
          <div className="pp-hero-glow" aria-hidden="true" />

          <div className="pp-container pp-hero-content">
            <Link to="/" className="pp-back-link">
              ← Back to home
            </Link>

            <div className="players-hero-heading">
              <div>
                <span className="pp-kicker">BCCUC DIRECTORY</span>
                <h1>Our <span>Players.</span></h1>
                <p>
                  Every player. Every performance.
                  One place.
                </p>
              </div>

              <div className="players-total">
                <strong>{players.length.toString().padStart(2, '0')}</strong>
                <span>REGISTERED PLAYERS</span>
              </div>
            </div>
          </div>
        </section>

        <section className="pp-container pp-content">
          <div className="pp-section-heading players-section-heading">
            <div>
              <span className="pp-kicker">PLAYER DIRECTORY</span>
              <h2>Find your player.</h2>
            </div>

            <span className="pp-season">
              {filteredPlayers.length} Players Found
            </span>
          </div>

          <div className="players-controls">
            <div className="players-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search players, teams or roles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search players"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="players-sort">
              <label htmlFor="player-sort">Sort by</label>
              <select
                id="player-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="az">Name: A – Z</option>
                <option value="za">Name: Z – A</option>
                <option value="runs">Most Runs</option>
                <option value="wickets">Most Wickets</option>
                <option value="matches">Most Matches</option>
              </select>
            </div>
          </div>

          <div className="players-list-heading">
            <span>PLAYER INFORMATION</span>
            <span>PERFORMANCE</span>
          </div>

          <div className="players-list">
            {filteredPlayers.length > 0 ? (
              filteredPlayers.map((player, index) => {
                const initials = player.fullName
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)

                return (
                  <Link
                    to={`/player-stats/${player.id}`}
                    className="players-list-card"
                    key={player.id}
                  >
                    <div className="players-identity">
                      <span className="players-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="players-avatar">
                        {initials}
                      </div>

                      <div className="players-details">
                        <h3>{player.fullName}</h3>
                        <p>{player.team}</p>
                        <span>{player.role}</span>
                      </div>
                    </div>

                    <div className="players-performance">
                      <div>
                        <strong>
                          {player.batting.runs.toLocaleString('en-IN')}
                        </strong>
                        <span>RUNS</span>
                      </div>

                      <div>
                        <strong>{player.bowling.wickets}</strong>
                        <span>WICKETS</span>
                      </div>

                      <div>
                        <strong>{player.batting.matches}</strong>
                        <span>MATCHES</span>
                      </div>

                      <span className="players-arrow">↗</span>
                    </div>
                  </Link>
                )
              })
            ) : (
              <div className="players-empty">
                <span>NO PLAYERS FOUND</span>
                <h3>No matching players.</h3>
                <p>Try another name, team or role.</p>
                <button
                  type="button"
                  className="lp-btn lp-btn-red"
                  onClick={() => setSearch('')}
                >
                  Clear Search
                </button>
              </div>
            )}
          </div>

          <div className="players-footer-note">
            Showing {filteredPlayers.length} of {players.length} players
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Players
