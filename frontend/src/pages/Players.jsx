import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { getPlayers } from '../services/playerService';
import './Players.css';

function Players() {
  const [players, setPlayers] = useState([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('az');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const [page, setPage] = useState(1);
  const [totalPlayers, setTotalPlayers] = useState(0);

  const getPlayerName = (player) =>
    player.full_name ||
    player.display_name ||
    player.name ||
    player.fullName ||
    'Unknown Player';

  const getTeamName = (player) =>
    typeof player.team === 'object'
      ? player.team?.name || player.team_name || 'Team'
      : player.team || player.team_name || 'Team';

  const getInitials = (name) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();

  // FETCH PLAYERS FROM BACKEND
  useEffect(() => {
    let isActive = true;

    const loadPlayers = async () => {
      setLoading(true);
      setError('');
      setLoadMoreError('');
      setPlayers([]);
      setPage(1);
      setTotalPlayers(0);

      try {
        const result = await getPlayers({
          search: search.trim(),
          page: 1,
          limit: 20,
        });

        if (isActive) {
          setPlayers(result.data || []);
          setTotalPlayers(result.pagination?.total || 0);
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load players.');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadPlayers();

    return () => {
      isActive = false;
    };
  }, [search, retryCount]);

  // LOAD MORE PLAYERS
  const loadMorePlayers = async () => {
    if (loadingMore || players.length >= totalPlayers) return;

    const nextPage = page + 1;

    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const result = await getPlayers({
        search: search.trim(),
        page: nextPage,
        limit: 20,
      });

      setPlayers((currentPlayers) => [
        ...currentPlayers,
        ...(result.data || []),
      ]);

      setPage(nextPage);
    } catch (err) {
      setLoadMoreError(
        err.message || 'Unable to load more players.'
      );
    } finally {
      setLoadingMore(false);
    }
  };

  // SEARCH AND SORT
  const filteredPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      const nameA = getPlayerName(a);
      const nameB = getPlayerName(b);

      switch (sortBy) {
        case 'za':
          return nameB.localeCompare(nameA);

        case 'runs':
          return (Number(b.runs) || 0) - (Number(a.runs) || 0);

        case 'wickets':
          return (Number(b.wickets) || 0) - (Number(a.wickets) || 0);

        case 'matches':
          return (Number(b.matches) || 0) - (Number(a.matches) || 0);

        case 'az':
        default:
          return nameA.localeCompare(nameB);
      }
    });
  }, [players, sortBy]);

  return (
    <div className="players-page">
      <Navbar />

      <main className="players-main">

        {/* ANIMATED WHITE BACKGROUND */}
        <div className="players-ambient-bg" aria-hidden="true">
          <div className="ambient-glow ambient-glow-one" />
          <div className="ambient-glow ambient-glow-two" />
          <div className="ambient-glow ambient-glow-three" />

          <div className="ambient-orbit ambient-orbit-one" />
          <div className="ambient-orbit ambient-orbit-two" />
          <div className="ambient-orbit ambient-orbit-three" />

          <div className="ambient-particles">
            {Array.from({ length: 24 }, (_, i) => (
              <span
                key={i}
                className={`ambient-particle particle-${i % 8}`}
                style={{ '--particle-index': i }}
              />
            ))}
          </div>

          <div className="ambient-light-line ambient-line-one" />
          <div className="ambient-light-line ambient-line-two" />
          <div className="ambient-light-line ambient-line-three" />
        </div>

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
              BCCUC • PLAYER DIRECTORY
            </span>

            <h1>PLAYERS</h1>
          </div>
        </section>

        {/* PLAYER CONTENT */}
        <section className="pp-container pp-content players-content">

          <h2 className="players-search-heading">
            Search Your Player
          </h2>

          {/* SEARCH AND SORT */}
          <div className="players-controls">

            <div className="players-search">
              <span className="players-search-icon" aria-hidden="true">
                ⌕
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search players or teams..."
                aria-label="Search players or teams"
              />

              {search && (
                <button
                  type="button"
                  className="players-clear-search"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="players-sort-control">
              <label htmlFor="players-sort">SORT BY</label>

              <select
                id="players-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="az">Name: A–Z</option>
                <option value="za">Name: Z–A</option>
                <option value="runs">Most Runs</option>
                <option value="wickets">Most Wickets</option>
                <option value="matches">Most Matches</option>
              </select>
            </div>

          </div>

          {/* RESULTS HEADING */}
          <div className="players-results-heading">
            <div>
              PLAYER DIRECTORY

              <span className="players-results-count">
                {loading
                  ? 'LOADING...'
                  : `${filteredPlayers.length} PLAYERS`}
              </span>
            </div>

            {(search || sortBy !== 'az') && (
              <button
                type="button"
                className="players-reset-btn"
                onClick={() => {
                  setSearch('');
                  setSortBy('az');
                }}
              >
                RESET
              </button>
            )}
          </div>

          {/* PLAYER LIST */}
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
                const name = getPlayerName(player);
                const team = getTeamName(player);

                return (
                  <article
                    className="players-list-card"
                    key={player.id}
                    style={{
                      animationDelay: `${Math.min(index, 12) * 35}ms`,
                    }}
                  >
                    <Link
                      to={`/players/${player.id}`}
                      className="players-identity"
                    >
                      <span className="players-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="players-avatar">
                        {getInitials(name)}
                      </div>

                      <div className="players-details">
                        <h3>{name}</h3>
                        <p>{team}</p>
                      </div>
                    </Link>

                    <Link
                      to={`/player-stats/${player.id}`}
                      className="players-view-stats"
                    >
                      VIEW STATS
                      <span className="players-view-arrow">↗</span>
                    </Link>
                  </article>
                );
              })
            ) : (
              <div className="players-empty">
                <div className="players-empty-icon">?</div>
                <h3>No Players Found</h3>

                <p>
                  We couldn't find any players matching "{search}".
                </p>

                <button
                  type="button"
                  className="players-reset-btn"
                  onClick={() => setSearch('')}
                >
                  CLEAR SEARCH
                </button>
              </div>
            )}

          </div>

          {/* LOAD MORE ERROR */}
          {loadMoreError && (
            <div className="players-empty">
              <p>{loadMoreError}</p>
            </div>
          )}

          {/* LOAD MORE */}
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

          {/* FOOTER NOTE */}
          <div className="players-footer-note">
            {loading
              ? 'Loading player directory...'
              : `Showing ${players.length} of ${totalPlayers} players`}
          </div>

        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Players;