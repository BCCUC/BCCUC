import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { getPlayers } from '../services/playerService'
import './Players.css'

function Players() {
  const [players, setPlayers] = useState([])
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('az')
  const [showFilters, setShowFilters] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [error, setError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPlayers, setTotalPlayers] = useState(0)

    useEffect(() => {
    let isActive = true

    const loadPlayers = async () => {
      setLoading(true)
      setError('')
      setPlayers([])
      setPage(1)
      setTotalPlayers(0)

      try {
        const result = await getPlayers({
          search: search.trim(),
          page: 1,
          limit: 20,
        })

        if (isActive) {
          setPlayers(result.data || [])
          setTotalPlayers(result.pagination?.total || 0)
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load players.')
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    loadPlayers()

    return () => {
      isActive = false
    }
  }, [search, retryCount])

    const loadMorePlayers = async () => {
    if (loadingMore || players.length >= totalPlayers) return

    const nextPage = page + 1

    setLoadingMore(true)
    setLoadMoreError('')

    try {
      const result = await getPlayers({
        search: search.trim(),
        page: nextPage,
        limit: 20,
      })

      setPlayers((currentPlayers) => [
        ...currentPlayers,
        ...(result.data || []),
      ])

      setPage(nextPage)
    } catch (err) {
      setLoadMoreError(
        err.message || 'Unable to load more players.',
      )
    } finally {
      setLoadingMore(false)
    }
  }

  const filteredPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      const nameA = a.full_name || a.display_name || ''
      const nameB = b.full_name || b.display_name || ''

      if (sortBy === 'za') {
        return nameB.localeCompare(nameA)
      }

      return nameA.localeCompare(nameB)
    })
  }, [players, sortBy])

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

            <span>{players.length} / {totalPlayers} PLAYERS</span>
          </div>

                   {/* PLAYER CARDS */}

          <div className="players-list">

            {loading ? (
              <div className="players-empty">
                <span>PLAYER DIRECTORY</span>
                <h3>Loading players...</h3>
                <p>Please wait while we retrieve player information.</p>
              </div>
            ) : error ? (
              <div className="players-empty">
                <span>UNABLE TO LOAD PLAYERS</span>
                <h3>Something went wrong.</h3>
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Try Again
                </button>
              </div>
            ) : filteredPlayers.length > 0 ? (
              filteredPlayers.map((player, index) => {
                const playerName =
                  player.full_name || player.display_name || 'Player'

                const initials = playerName
                  .split(' ')
                  .filter(Boolean)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()

                return (
                  <Link
                    to={`/players/${player.id}`}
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
                        <p>{player.team_name || 'UCPL Player'}</p>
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

                    {loadMoreError && (
            <div className="players-empty">
              <p>{loadMoreError}</p>
            </div>
          )}

          {players.length < totalPlayers && !loading && !error && (
            <div className="players-load-more">
              <button
                type="button"
                onClick={loadMorePlayers}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading...' : 'View More Players'}
              </button>
            </div>
          )}

                   <div className="players-footer-note">
            {loading
              ? 'Loading player directory...'
              : `Showing ${players.length} of ${totalPlayers} players`}
          </div>
        </section>

      </main>

      <Footer />

    </div>
  )
}

export default Players