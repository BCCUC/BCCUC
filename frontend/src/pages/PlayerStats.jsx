import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './PlayerStats.css'

// TEMPORARY SAMPLE DATA
// Later, this will be replaced with data fetched from the BCCUC backend API.
const samplePlayers = [
  {
    id: 'player-001',
    name: 'A. Perera',
    fullName: 'Amal Perera',
    role: 'Batter',
    team: 'Royal Strikers',
    season: '2026',
    batting: { matches: 12, runs: 1248, average: 48.2, strikeRate: 136.0, highest: 112, fifties: 9, hundreds: 2 },
    bowling: { wickets: 2, economy: 8.4, average: 31.5, best: '1/18' },
  },
  {
    id: 'player-002',
    name: 'R. Khan',
    fullName: 'Rizwan Khan',
    role: 'Batter',
    team: 'City Blazers',
    season: '2026',
    batting: { matches: 11, runs: 934, average: 39.1, strikeRate: 151.0, highest: 98, fifties: 6, hundreds: 0 },
    bowling: { wickets: 1, economy: 9.2, average: 42.0, best: '1/24' },
  },
  {
    id: 'player-003',
    name: 'S. Mehta',
    fullName: 'Sanjay Mehta',
    role: 'All-rounder',
    team: 'Royal Strikers',
    season: '2026',
    batting: { matches: 10, runs: 612, average: 31.4, strikeRate: 128.0, highest: 76, fifties: 3, hundreds: 0 },
    bowling: { wickets: 23, economy: 7.4, average: 24.6, best: '3/19' },
  },
  {
    id: 'player-004',
    name: 'D. Fernando',
    fullName: 'Dilan Fernando',
    role: 'Bowler',
    team: 'Harbour XI',
    season: '2026',
    batting: { matches: 12, runs: 156, average: 15.6, strikeRate: 105.4, highest: 32, fifties: 0, hundreds: 0 },
    bowling: { wickets: 54, economy: 6.8, average: 17.3, best: '5/21' },
  },
  {
    id: 'player-005',
    name: 'T. Rao',
    fullName: 'Tarun Rao',
    role: 'Bowler',
    team: 'Northside CC',
    season: '2026',
    batting: { matches: 9, runs: 84, average: 12.0, strikeRate: 96.5, highest: 21, fifties: 0, hundreds: 0 },
    bowling: { wickets: 41, economy: 5.9, average: 19.8, best: '4/16' },
  },
  {
    id: 'player-006',
    name: 'M. Silva',
    fullName: 'Milan Silva',
    role: 'All-rounder',
    team: 'City Blazers',
    season: '2025',
    batting: { matches: 8, runs: 428, average: 35.7, strikeRate: 132.5, highest: 81, fifties: 4, hundreds: 0 },
    bowling: { wickets: 18, economy: 7.1, average: 22.4, best: '3/22' },
  },
]

const formatNumber = (value) => Number(value).toLocaleString('en-IN')

function PlayerStats() {
  const [search, setSearch] = useState('')
  const [team, setTeam] = useState('All teams')
  const [season, setSeason] = useState('All seasons')
  const [role, setRole] = useState('All roles')
  const [category, setCategory] = useState('batting')

  const teams = [...new Set(samplePlayers.map((player) => player.team))]
  const seasons = [...new Set(samplePlayers.map((player) => player.season))]
  const roles = [...new Set(samplePlayers.map((player) => player.role))]

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return samplePlayers.filter((player) => {
      const matchesSearch =
        !query ||
        player.name.toLowerCase().includes(query) ||
        player.fullName.toLowerCase().includes(query) ||
        player.team.toLowerCase().includes(query)

      return (
        matchesSearch &&
        (team === 'All teams' || player.team === team) &&
        (season === 'All seasons' || player.season === season) &&
        (role === 'All roles' || player.role === role)
      )
    })
  }, [search, team, season, role])

  const totals = useMemo(() => {
    const runs = filteredPlayers.reduce((sum, player) => sum + player.batting.runs, 0)
    const wickets = filteredPlayers.reduce((sum, player) => sum + player.bowling.wickets, 0)
    const highestAverage = filteredPlayers.length
      ? Math.max(...filteredPlayers.map((player) => player.batting.average))
      : 0
    const highestStrikeRate = filteredPlayers.length
      ? Math.max(...filteredPlayers.map((player) => player.batting.strikeRate))
      : 0

    return { runs, wickets, highestAverage, highestStrikeRate }
  }, [filteredPlayers])

  const runLeaders = [...filteredPlayers]
    .sort((a, b) => b.batting.runs - a.batting.runs)
    .slice(0, 5)

  const wicketLeaders = [...filteredPlayers]
    .sort((a, b) => b.bowling.wickets - a.bowling.wickets)
    .slice(0, 5)

  const resetFilters = () => {
    setSearch('')
    setTeam('All teams')
    setSeason('All seasons')
    setRole('All roles')
  }

  return (
    <main className="ps-page">
      <header className="ps-header">
        <div className="ps-header-inner">
          <Link to="/" className="ps-brand">
            <span className="ps-brand-mark" aria-hidden="true" />
            BCCUC
          </Link>

          <nav className="ps-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/player-stats" className="active">Player stats</Link>
            <Link to="/live-scores">Live scores</Link>
            <Link to="/tournaments">Tournaments</Link>
          </nav>

          <Link to="/login" className="ps-member-link">Member login</Link>
        </div>
      </header>

      <section className="ps-hero">
        <div className="ps-container">
          <div className="ps-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Player statistics</span>
          </div>

          <p className="ps-eyebrow"><span /> THE NUMBERS BEHIND THE GAME</p>
          <h1>Player <span>statistics.</span></h1>
          <p className="ps-hero-description">
            Explore player performances, compare season records and follow
            the numbers that make every innings count.
          </p>

          <div className="ps-hero-meta">
            <span><i /> Public player records</span>
            <span>Sample season data · 2025–2026</span>
          </div>
        </div>
      </section>

      <section className="ps-container ps-content">
        <div className="ps-section-heading">
          <div>
            <p className="ps-section-kicker">THE BIG PICTURE</p>
            <h2>Performance overview</h2>
          </div>
          <span className="ps-data-note">Illustrative sample data</span>
        </div>

        <div className="ps-summary-grid">
          <article className="ps-summary-card">
            <span className="ps-summary-icon red">R</span>
            <p>Total runs</p>
            <strong>{formatNumber(totals.runs)}</strong>
            <small>Across filtered players</small>
          </article>

          <article className="ps-summary-card">
            <span className="ps-summary-icon green">W</span>
            <p>Total wickets</p>
            <strong>{formatNumber(totals.wickets)}</strong>
            <small>Across filtered players</small>
          </article>

          <article className="ps-summary-card">
            <span className="ps-summary-icon navy">A</span>
            <p>Highest average</p>
            <strong>{totals.highestAverage.toFixed(1)}</strong>
            <small>Batting average</small>
          </article>

          <article className="ps-summary-card">
            <span className="ps-summary-icon gold">S</span>
            <p>Highest strike rate</p>
            <strong>{totals.highestStrikeRate.toFixed(1)}</strong>
            <small>Batting strike rate</small>
          </article>
        </div>

        <section className="ps-directory">
          <div className="ps-section-heading ps-directory-heading">
            <div>
              <p className="ps-section-kicker">PLAYER DIRECTORY</p>
              <h2>Find your player</h2>
              <p className="ps-muted">
                Search and filter player records to explore individual performances.
              </p>
            </div>
            <span className="ps-result-count">
              {filteredPlayers.length} {filteredPlayers.length === 1 ? 'player' : 'players'}
            </span>
          </div>

          <div className="ps-filters">
            <label className="ps-search">
              <span className="ps-search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search player or team..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search players or teams"
              />
            </label>

            <label className="ps-filter">
              <span>Team</span>
              <select value={team} onChange={(event) => setTeam(event.target.value)}>
                <option>All teams</option>
                {teams.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>

            <label className="ps-filter">
              <span>Season</span>
              <select value={season} onChange={(event) => setSeason(event.target.value)}>
                <option>All seasons</option>
                {seasons.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>

            <label className="ps-filter">
              <span>Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option>All roles</option>
                {roles.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>

            <button type="button" className="ps-reset" onClick={resetFilters}>
              Reset
            </button>
          </div>

          <div className="ps-category-tabs" role="tablist" aria-label="Player statistics category">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'batting'}
              className={category === 'batting' ? 'active' : ''}
              onClick={() => setCategory('batting')}
            >
              Batting
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === 'bowling'}
              className={category === 'bowling' ? 'active' : ''}
              onClick={() => setCategory('bowling')}
            >
              Bowling
            </button>
          </div>

          {filteredPlayers.length > 0 ? (
            <div className="ps-player-grid">
              {filteredPlayers.map((player) => (
                <article className="ps-player-card" key={player.id}>
                  <div className="ps-player-top">
                    <div className="ps-player-avatar">
                      {player.name.split(' ').map((part) => part[0]).join('').replace('.', '')}
                    </div>
                    <div className="ps-player-identity">
                      <h3>{player.name}</h3>
                      <p>{player.team}</p>
                    </div>
                    <span className="ps-role">{player.role}</span>
                  </div>

                  {category === 'batting' ? (
                    <div className="ps-player-metrics">
                      <div className="ps-primary-metric">
                        <strong>{formatNumber(player.batting.runs)}</strong>
                        <span>Runs</span>
                      </div>
                      <div><strong>{player.batting.average}</strong><span>Average</span></div>
                      <div><strong>{player.batting.strikeRate}</strong><span>Strike rate</span></div>
                      <div><strong>{player.batting.highest}</strong><span>High score</span></div>
                    </div>
                  ) : (
                    <div className="ps-player-metrics">
                      <div className="ps-primary-metric">
                        <strong>{player.bowling.wickets}</strong>
                        <span>Wickets</span>
                      </div>
                      <div><strong>{player.bowling.economy}</strong><span>Economy</span></div>
                      <div><strong>{player.bowling.average}</strong><span>Average</span></div>
                      <div><strong>{player.bowling.best}</strong><span>Best</span></div>
                    </div>
                  )}

                  <div className="ps-player-footer">
                    <span>{player.batting.matches} matches · {player.season}</span>
                    <Link to={`/players/${player.id}`}>View profile <span aria-hidden="true">→</span></Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="ps-empty">
              <strong>No players found</strong>
              <p>Try changing your search or filters.</p>
              <button type="button" onClick={resetFilters}>Clear filters</button>
            </div>
          )}
        </section>

        <section className="ps-leaderboards">
          <div className="ps-section-heading">
            <div>
              <p className="ps-section-kicker">SEASON STANDOUTS</p>
              <h2>Leaderboards</h2>
            </div>
            <span className="ps-data-note">Based on current filters</span>
          </div>

          <div className="ps-leader-grid">
            <article className="ps-leader-card">
              <div className="ps-leader-heading">
                <span className="ps-leader-icon red">R</span>
                <div><h3>Most runs</h3><p>Leading run scorers</p></div>
              </div>
              {runLeaders.map((player, index) => (
                <div className="ps-leader-row" key={player.id}>
                  <span className="ps-rank">{String(index + 1).padStart(2, '0')}</span>
                  <div className="ps-leader-person">
                    <strong>{player.name}</strong>
                    <small>{player.team}</small>
                  </div>
                  <strong className="ps-leader-value">{formatNumber(player.batting.runs)}</strong>
                </div>
              ))}
              {runLeaders.length === 0 && <p className="ps-leader-empty">No records to display.</p>}
            </article>

            <article className="ps-leader-card">
              <div className="ps-leader-heading">
                <span className="ps-leader-icon green">W</span>
                <div><h3>Most wickets</h3><p>Leading wicket takers</p></div>
              </div>
              {wicketLeaders.map((player, index) => (
                <div className="ps-leader-row" key={player.id}>
                  <span className="ps-rank">{String(index + 1).padStart(2, '0')}</span>
                  <div className="ps-leader-person">
                    <strong>{player.name}</strong>
                    <small>{player.team}</small>
                  </div>
                  <strong className="ps-leader-value">{player.bowling.wickets}</strong>
                </div>
              ))}
              {wicketLeaders.length === 0 && <p className="ps-leader-empty">No records to display.</p>}
            </article>
          </div>
        </section>
      </section>

      <footer className="ps-footer">
        <div className="ps-container ps-footer-inner">
          <Link to="/" className="ps-brand">
            <span className="ps-brand-mark" aria-hidden="true" />
            BCCUC
          </Link>
          <p>Cricket. Statistics. Competition.</p>
          <span>© {new Date().getFullYear()} BCCUC. All rights reserved.</span>
        </div>
      </footer>
    </main>
  )
}

export default PlayerStats