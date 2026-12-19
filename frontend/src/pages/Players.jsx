import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { getPlayers } from '../services/playerService';
import './Players.css';

const TEAM_THEMES = [
  { match: 'unity street stars', start: '#1456c0', end: '#48a5ff', accent: '#9bd0ff', ink: '#ffffff' },
  { match: 'unity challengers', start: '#c94b0b', end: '#ff9b38', accent: '#ffd09b', ink: '#ffffff' },
  { match: 'unity royal mavericks', start: '#b77a08', end: '#f5ca42', accent: '#fff0a8', ink: '#17213a' },
  { match: 'unity vipers', start: '#a9162a', end: '#f04452', accent: '#ffb2b9', ink: '#ffffff' },
  { match: 'unity friendship warriors', start: '#087b9c', end: '#5bc9e8', accent: '#c2f4ff', ink: '#082b3b' },
  { match: 'unity legends', start: '#d8dde5', end: '#ffffff', accent: '#ffffff', ink: '#17213a' },
  { match: 'unity gladiators', start: '#641b35', end: '#a83c5d', accent: '#e9a0b5', ink: '#ffffff' },
  { match: 'unity brotherhood xi', start: '#17613d', end: '#47a875', accent: '#b3f0ce', ink: '#ffffff' },
];

const DEFAULT_THEME = {
  start: '#14284f',
  end: '#294b7e',
  accent: '#8eb8ff',
  ink: '#ffffff',
};

function getPlayerName(player) {
  return player.full_name || player.display_name || player.name || player.fullName || 'Unknown Player';
}

function getTeamName(player) {
  return typeof player.team === 'object'
    ? player.team?.name || player.team_name || 'Team'
    : player.team || player.team_name || 'Team';
}

function getTeamTheme(teamName) {
  const normalized = String(teamName || '').trim().toLowerCase();
  return TEAM_THEMES.find(({ match }) => normalized.includes(match)) || DEFAULT_THEME;
}

function getInitials(name) {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function Players() {
  const [players, setPlayers] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('az');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const [page, setPage] = useState(1);
  const [totalPlayers, setTotalPlayers] = useState(0);

  // Debounce typing so the existing server-side search is not called on every keystroke.
  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  // FETCH PLAYERS — endpoint and request parameters remain unchanged.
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
        if (isActive) setError(err.message || 'Unable to load players.');
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadPlayers();
    return () => {
      isActive = false;
    };
  }, [search, retryCount]);

  // LOAD MORE — same service call and pagination contract.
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

      setPlayers((currentPlayers) => [...currentPlayers, ...(result.data || [])]);
      setPage(nextPage);
    } catch (err) {
      setLoadMoreError(err.message || 'Unable to load more players.');
    } finally {
      setLoadingMore(false);
    }
  };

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

  const clearSearch = () => setSearchInput('');

  const handleCardPointer = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
  };

  return (
    <div className="players-page">
      <Navbar />

      <main className="players-main">
        <div className="players-ambient-bg" aria-hidden="true">
          <div className="ambient-glow ambient-glow-one" />
          <div className="ambient-glow ambient-glow-two" />
          <div className="ambient-glow ambient-glow-three" />
          <div className="ambient-orbit ambient-orbit-one" />
          <div className="ambient-orbit ambient-orbit-two" />
          <div className="ambient-particles">
            {Array.from({ length: 18 }, (_, i) => (
              <span key={i} className={`ambient-particle particle-${i % 8}`} />
            ))}
          </div>
        </div>

        <section className="players-hero">
          <div className="players-hero-bg" />
          <div className="players-hero-grid" />
          <div className="players-hero-orb players-orb-one" />
          <div className="players-hero-orb players-orb-two" />
          <div className="players-hero-ring players-ring-one" />
          <div className="players-hero-ring players-ring-two" />
          <div className="players-hero-inner">
            <span className="players-hero-intro">BCCUC • PLAYER DIRECTORY</span>
            <h1>PLAYERS</h1>
            <p>Meet the players. Explore the teams. Follow every journey.</p>
          </div>
        </section>

        <section className="pp-container pp-content players-content">
          <div className="players-section-intro">
            <h2 className="players-search-heading">Find Your Player</h2>
          </div>

          <div className="players-controls">
            <div className={`players-search ${searchInput ? 'has-value' : ''}`}>
              <span className="players-search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') clearSearch();
                }}
                placeholder="Search players, teams..."
                aria-label="Search players or teams"
                autoComplete="off"
              />
              <span className="players-search-shortcut" aria-hidden="true">ESC</span>
              {searchInput && (
                <button
                  type="button"
                  className="players-clear-search"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="players-sort-control">
              <label htmlFor="players-sort">SORT PLAYERS</label>
              <select id="players-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="az">Name: A–Z</option>
                <option value="za">Name: Z–A</option>
                <option value="runs">Most Runs</option>
                <option value="wickets">Most Wickets</option>
                <option value="matches">Most Matches</option>
              </select>
            </div>
          </div>

          <div className="players-results-heading">
            <div>
              <span className="players-results-label">PLAYER DIRECTORY</span>
              <span className="players-results-count">
                {loading ? 'Searching...' : `${filteredPlayers.length} PLAYERS`}
              </span>
            </div>
            {(searchInput || sortBy !== 'az') && (
              <button
                type="button"
                className="players-reset-btn"
                onClick={() => {
                  clearSearch();
                  setSortBy('az');
                }}
              >
                RESET FILTERS <span aria-hidden="true">↺</span>
              </button>
            )}
          </div>

          <div className="players-list">
            {loading ? (
              <div className="players-empty">
                <span className="players-loader" />
                <h3>Finding your players...</h3>
                <p>Loading the latest player directory.</p>
              </div>
            ) : error ? (
              <div className="players-empty">
                <span className="players-empty-kicker">PLAYER DIRECTORY</span>
                <h3>Something went wrong.</h3>
                <p>{error}</p>
                <button type="button" className="players-action-btn" onClick={() => setRetryCount((count) => count + 1)}>
                  TRY AGAIN
                </button>
              </div>
            ) : filteredPlayers.length > 0 ? (
              filteredPlayers.map((player, index) => {
                const name = getPlayerName(player);
                const team = getTeamName(player);
                const theme = getTeamTheme(team);

                return (
                  <article
                    className="players-list-card"
                    key={player.id}
                    onMouseMove={handleCardPointer}
                    style={{
                      '--team-start': theme.start,
                      '--team-end': theme.end,
                      '--team-accent': theme.accent,
                      '--team-ink': theme.ink,
                      animationDelay: `${Math.min(index, 12) * 35}ms`,
                    }}
                  >
                    <Link to={`/players/${player.id}`} className="players-identity">
                      <span className="players-index">{String(index + 1).padStart(2, '0')}</span>
                      <div className="players-avatar">{getInitials(name)}</div>
                      <div className="players-details">
                        <h3>{name}</h3>
                        <p><span className="players-team-dot" />{team}</p>
                      </div>
                    </Link>

                    <Link to={`/player-stats/${player.id}`} className="players-view-stats">
                      VIEW STATS <span className="players-view-arrow">↗</span>
                    </Link>
                  </article>
                );
              })
            ) : (
              <div className="players-empty">
                <div className="players-empty-icon">⌕</div>
                <h3>No Players Found</h3>
                <p>We couldn't find any players matching “{searchInput}”. Try another name or team.</p>
                <button type="button" className="players-action-btn" onClick={clearSearch}>CLEAR SEARCH</button>
              </div>
            )}
          </div>

          {loadMoreError && <div className="players-inline-error">{loadMoreError}</div>}

          {players.length < totalPlayers && !loading && !error && (
            <div className="players-load-more">
              <button type="button" onClick={loadMorePlayers} disabled={loadingMore}>
                {loadingMore ? 'LOADING...' : 'LOAD MORE PLAYERS'}
                {!loadingMore && <span aria-hidden="true">↓</span>}
              </button>
            </div>
          )}

          <div className="players-footer-note">
            {loading ? 'Loading player directory...' : `Showing ${players.length} of ${totalPlayers} players`}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Players;
