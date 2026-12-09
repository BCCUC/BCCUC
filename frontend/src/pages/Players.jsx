
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { players } from '../data/players'
import './Players.css'

function Players() {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('az')
  const [showFilters, setShowFilters] = useState(false)

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase()

    const result = players.filter((player) => {
      return [
        player.name,
        player.fullName,
        player.team,
      ].some((value) =>
        String(value || '').toLowerCase().includes(query)
      )
    })

    return [...result].sort((a, b) => {
      const nameA = a.fullName || a.name || ''
      const nameB = b.fullName || b.name || ''

      switch (sortBy) {
        case 'za':
          return nameB.localeCompare(nameA)

        case 'runs':
          return (b.batting?.runs || 0) - (a.batting?.runs || 0)

        case 'wickets':
          return (b.bowling?.wickets || 0) - (a.bowling?.wickets || 0)

        case 'matches':
          return (b.batting?.matches || 0) - (a.batting?.matches || 0)

        default:
          return nameA.localeCompare(nameB)
      }
    })
  }, [search, sortBy])

  return (
    <div className="pp-page players-page">

      <Navbar />

      <main>

        {/* HERO SECTION */}

        <section className="players-hero">

          <div className="players-hero-bg" />
          <div className="players-hero-grid" />

          <div className="players-hero-orb players-orb-one" />
          <div className="players-hero-orb players-orb-two" />
          <div className="players-hero-orb players-orb-three" />

          <div className="players-hero-ring players-ring-one" />
          <div className="players-hero-ring players-ring-two" />

          <div className="players-hero-streak players-streak-one" />
          <div className="players-hero-streak players-streak-two" />

          <div className="players-hero-inner">

            <span className="players-hero-intro">
              INTRODUCING OUR PLAYERS
            </span>

            <span className="players-hero-subtitle">
              UCPL
            </span>

            <h1>PLAYERS</h1>

          </div>

        </section>

        {/* PLAYER DIRECTORY */}

        <section className="pp-container pp-content players-content">

          <div className="players-search-heading">

            <span className="pp-kicker">
              PLAYER DIRECTORY
            </span>

            <h2>Search Your Player</h2>

          </div>

          {/* SEARCH */}

          <div className="players-search-area">

            <div className="players-search">

              <span className="players-search-icon">⌕</span>

              <input
                type="search"
                placeholder="Search by player name or team..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search players"
              />

              {search && (
                <button
                  type="button"
                  className="players-clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}

            </div>

            <button
              type="button"
              className={`players-filter-btn ${
                showFilters ? 'active' : ''
              }`}
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              <span className="players-filter-icon">☷</span>
              Filter
              <span className="players-filter-arrow">
                {showFilters ? '−' : '+'}
              </span>
            </button>

          </div>

          {/* FILTER OPTIONS */}

          {showFilters && (

            <div className="players-filter-panel">

              <div className="players-filter-select">

                <label htmlFor="player-sort">
                  SORT PLAYERS BY
                </label>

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

              <button
                type="button"
                className="players-reset-btn"
                onClick={() => {
                  setSortBy('az')
                  setSearch('')
                }}
              >
                Reset Filters
              </button>

            </div>

          )}

          {/* RESULTS HEADER */}

          <div className="players-results-heading">

            <span>ALL PLAYERS</span>

            <span>{filteredPlayers.length} PLAYERS</span>

          </div>

          {/* PLAYER CARDS */}

          <div className="players-list">

            {filteredPlayers.length > 0 ? (

              filteredPlayers.map((player, index) => {

                const playerName = player.fullName || player.name || 'Player'

                const initials = playerName
                  .split(' ')
                  .filter(Boolean)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()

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

                        <h3>{playerName}</h3>

                        <p>{player.team || 'UCPL Player'}</p>

                      </div>

                    </div>

                    <span className="players-view-stats">
                      VIEW STATS
                      <span className="players-view-arrow">↗</span>
                    </span>

                  </Link>

                )
              })

            ) : (

              <div className="players-empty">

                <span>NO PLAYERS FOUND</span>

                <h3>No matching players.</h3>

                <p>Try searching with another name or team.</p>

                <button
                  type="button"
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
