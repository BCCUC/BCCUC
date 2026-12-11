import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { players } from '../data/players';
import './Players.css';

function Players() {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('az');

  const getPlayerName = (player) =>
    player.name || player.fullName || 'Unknown Player';

  const getTeamName = (player) =>
    typeof player.team === 'object'
      ? player.team?.name || 'Team'
      : player.team || 'Team';

  const getInitials = (name) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = players.filter((player) => {
      const name = getPlayerName(player).toLowerCase();
      const team = getTeamName(player).toLowerCase();

      return name.includes(query) || team.includes(query);
    });

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'za':
          return getPlayerName(b).localeCompare(getPlayerName(a));

        case 'runs':
          return (Number(b.runs) || 0) - (Number(a.runs) || 0);

        case 'wickets':
          return (Number(b.wickets) || 0) - (Number(a.wickets) || 0);

        case 'matches':
          return (Number(b.matches) || 0) - (Number(a.matches) || 0);

        case 'az':
        default:
          return getPlayerName(a).localeCompare(getPlayerName(b));
      }
    });

    return result;
  }, [search, sortBy]);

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
                {filteredPlayers.length} PLAYERS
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
          {filteredPlayers.length > 0 ? (
            <div className="players-list">
              {filteredPlayers.map((player, index) => {
                const name = getPlayerName(player);
                const team = getTeamName(player);

                return (
                  <article
                    className="players-list-card"
                    key={player.id}
                    style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
                  >
                    <div className="players-identity">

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

                    </div>

                    <Link
                      to={`/player-stats/${player.id}`}
                      className="players-view-stats"
                    >
                      VIEW STATS
                      <span className="players-view-arrow">↗</span>
                    </Link>

                  </article>
                );
              })}
            </div>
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

          <p className="players-footer-note">
            BCCUC • OFFICIAL PLAYER DIRECTORY
          </p>

        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Players;