import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './LiveScores.css'

// TEMPORARY SAMPLE DATA
// Live match data will later come from the backend and Socket.IO.
const matches = [
  {
    id: 'match-001',
    status: 'live',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '07 Dec 2026',
    venue: 'BCCUC Cricket Ground',
    team1: {
      name: 'Royal Strikers',
      short: 'RS',
      score: '164/5',
      overs: '18.2',
      batting: true,
    },
    team2: {
      name: 'City Blazers',
      short: 'CB',
      score: '142/7',
      overs: '20.0',
      batting: false,
    },
    result: 'Royal Strikers need 25 runs from 10 balls.',
    runRate: '8.95',
    target: '167',
    currentInnings: '2nd Innings',
    batsmen: [
      { name: 'A. Perera', runs: 64, balls: 38, fours: 6, sixes: 3 },
      { name: 'S. Mehta', runs: 28, balls: 17, fours: 2, sixes: 1 },
    ],
    bowlers: [
      { name: 'R. Khan', overs: '3.2', runs: 31, wickets: 1 },
      { name: 'D. Shah', overs: '4.0', runs: 29, wickets: 2 },
    ],
  },
  {
    id: 'match-002',
    status: 'live',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '07 Dec 2026',
    venue: 'Northside Cricket Arena',
    team1: {
      name: 'Harbour XI',
      short: 'HX',
      score: '118/3',
      overs: '14.0',
      batting: true,
    },
    team2: {
      name: 'Northside CC',
      short: 'NC',
      score: '0/0',
      overs: '0.0',
      batting: false,
    },
    result: 'Harbour XI are currently batting.',
    runRate: '8.42',
    target: null,
    currentInnings: '1st Innings',
    batsmen: [
      { name: 'M. Silva', runs: 47, balls: 29, fours: 5, sixes: 2 },
      { name: 'T. Rao', runs: 21, balls: 14, fours: 2, sixes: 0 },
    ],
    bowlers: [
      { name: 'D. Fernando', overs: '3.0', runs: 26, wickets: 1 },
      { name: 'K. Patel', overs: '3.0', runs: 32, wickets: 1 },
    ],
  },
  {
    id: 'match-003',
    status: 'upcoming',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '08 Dec 2026',
    time: '10:00 AM',
    venue: 'BCCUC Cricket Ground',
    team1: { name: 'Royal Strikers', short: 'RS' },
    team2: { name: 'Harbour XI', short: 'HX' },
  },
  {
    id: 'match-004',
    status: 'upcoming',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '08 Dec 2026',
    time: '02:30 PM',
    venue: 'City Sports Stadium',
    team1: { name: 'City Blazers', short: 'CB' },
    team2: { name: 'Northside CC', short: 'NC' },
  },
  {
    id: 'match-005',
    status: 'completed',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '06 Dec 2026',
    venue: 'BCCUC Cricket Ground',
    team1: {
      name: 'Royal Strikers',
      short: 'RS',
      score: '182/6',
      overs: '20.0',
    },
    team2: {
      name: 'Northside CC',
      short: 'NC',
      score: '156/9',
      overs: '20.0',
    },
    result: 'Royal Strikers won by 26 runs.',
  },
  {
    id: 'match-006',
    status: 'completed',
    format: 'T20',
    tournament: 'BCCUC Premier League',
    date: '05 Dec 2026',
    venue: 'Harbour Cricket Ground',
    team1: {
      name: 'City Blazers',
      short: 'CB',
      score: '147/8',
      overs: '20.0',
    },
    team2: {
      name: 'Harbour XI',
      short: 'HX',
      score: '148/5',
      overs: '18.4',
    },
    result: 'Harbour XI won by 5 wickets.',
  },
]

const filters = [
  { label: 'All matches', value: 'all' },
  { label: 'Live', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
]

function MatchCard({ match, onViewDetails }) {
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const isCompleted = match.status === 'completed'

  return (
    <article className="ls-match-card">
      <div className="ls-match-top">
        <div className="ls-match-tournament">
          <span className="ls-tournament-dot" />
          {match.tournament}
        </div>

        <div className={`ls-status ls-status-${match.status}`}>
          {isLive && <span className="ls-live-pulse" />}
          {match.status}
        </div>
      </div>

      <div className="ls-match-meta">
        <span>{match.format}</span>
        <span>{match.date}</span>
        {isUpcoming && <span>{match.time}</span>}
      </div>

      <div className="ls-teams">
        {[match.team1, match.team2].map((team) => (
          <div className="ls-team-row" key={team.short}>
            <div className="ls-team-identity">
              <div className="ls-team-badge">{team.short}</div>
              <strong>{team.name}</strong>
            </div>

            {isUpcoming ? (
              <span className="ls-team-pending">VS</span>
            ) : (
              <div className="ls-team-score">
                <strong>{team.score}</strong>
                <span>{team.overs} overs</span>
              </div>
            )}

            {isLive && team.batting && (
              <span className="ls-batting-indicator">
                Batting
              </span>
            )}
          </div>
        ))}
      </div>

      {isLive && (
        <div className="ls-live-summary">
          <div>
            <span>Current run rate</span>
            <strong>{match.runRate}</strong>
          </div>

          <div>
            <span>Innings</span>
            <strong>{match.currentInnings}</strong>
          </div>
        </div>
      )}

      <div className="ls-match-footer">
        <p>
          {isLive || isCompleted
            ? match.result
            : `Match starts at ${match.time}`}
        </p>

        <button
          type="button"
          className="ls-details-btn"
          onClick={() => onViewDetails(match)}
        >
          {isLive || isCompleted
            ? 'View scorecard'
            : 'Match details'}
          <span>→</span>
        </button>
      </div>
    </article>
  )
}

function MatchDetails({ match, onClose }) {
  if (!match) return null

  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'

  return (
    <div
      className="ls-modal-backdrop"
      onClick={onClose}
    >
      <section
        className="ls-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ls-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ls-modal-header">
          <div>
            <span className="ls-kicker">MATCH CENTRE</span>
            <h2 id="ls-detail-title">Match details</h2>
          </div>

          <button
            type="button"
            className="ls-close-btn"
            onClick={onClose}
            aria-label="Close match details"
          >
            ×
          </button>
        </div>

        <div className="ls-modal-meta">
          {match.tournament} · {match.date} · {match.format}
        </div>

        <div className="ls-modal-score">
          {[match.team1, match.team2].map((team) => (
            <div className="ls-modal-team" key={team.short}>
              <div className="ls-team-badge">{team.short}</div>
              <strong>{team.name}</strong>

              {team.score ? (
                <>
                  <b>{team.score}</b>
                  <span>{team.overs} overs</span>
                </>
              ) : (
                <span>Yet to bat</span>
              )}
            </div>
          ))}
        </div>

        {isUpcoming ? (
          <div className="ls-detail-message">
            <span className="ls-kicker">UPCOMING FIXTURE</span>
            <h3>{match.time}</h3>
            <p>{match.venue}</p>
            <p>
              Full scorecard will be available when the match begins.
            </p>
          </div>
        ) : (
          <>
            <div className="ls-detail-result">
              {isLive ? 'LIVE MATCH' : 'MATCH RESULT'}
              <strong>{match.result}</strong>
            </div>

            {match.batsmen && (
              <div className="ls-detail-section">
                <h3>Batting</h3>

                <div className="ls-detail-table-wrap">
                  <table className="ls-detail-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>R</th>
                        <th>B</th>
                        <th>4s</th>
                        <th>6s</th>
                      </tr>
                    </thead>

                    <tbody>
                      {match.batsmen.map((player) => (
                        <tr key={player.name}>
                          <td>{player.name}</td>
                          <td>{player.runs}</td>
                          <td>{player.balls}</td>
                          <td>{player.fours}</td>
                          <td>{player.sixes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {match.bowlers && (
              <div className="ls-detail-section">
                <h3>Bowling</h3>

                <div className="ls-detail-table-wrap">
                  <table className="ls-detail-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Overs</th>
                        <th>Runs</th>
                        <th>Wickets</th>
                      </tr>
                    </thead>

                    <tbody>
                      {match.bowlers.map((player) => (
                        <tr key={player.name}>
                          <td>{player.name}</td>
                          <td>{player.overs}</td>
                          <td>{player.runs}</td>
                          <td>{player.wickets}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        <div className="ls-modal-venue">
          <span>VENUE</span>
          <strong>{match.venue}</strong>
        </div>

        <p className="ls-sample-note">
          Sample match data — live database integration will be added
          later.
        </p>
      </section>
    </div>
  )
}

function LiveScores() {
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedMatch, setSelectedMatch] = useState(null)

  const filteredMatches = useMemo(() => {
    if (activeFilter === 'all') return matches

    return matches.filter(
      (match) => match.status === activeFilter
    )
  }, [activeFilter])

  const liveCount = matches.filter(
    (match) => match.status === 'live'
  ).length

  const upcomingCount = matches.filter(
    (match) => match.status === 'upcoming'
  ).length

  const completedCount = matches.filter(
    (match) => match.status === 'completed'
  ).length

  return (
    <div className="ls-page">
      <Navbar />

      <main>
        <section className="ls-hero">
          <div className="ls-hero-glow" />

          <div className="ls-container ls-hero-content">
            <span className="ls-kicker">BCCUC MATCH CENTRE</span>

            <h1>
              Every match.
              <br />
              <span>Every moment.</span>
            </h1>

            <p>
              Follow the action, track match scores and stay connected
              with every game in the BCCUC cricket community.
            </p>

            <div className="ls-hero-stats">
              <div>
                <strong>{liveCount}</strong>
                <span>Live matches</span>
              </div>

              <div>
                <strong>{upcomingCount}</strong>
                <span>Upcoming</span>
              </div>

              <div>
                <strong>{completedCount}</strong>
                <span>Completed</span>
              </div>
            </div>
          </div>
        </section>

        <section className="ls-container ls-content">
          <div className="ls-section-heading">
            <div>
              <span className="ls-kicker">FOLLOW THE ACTION</span>
              <h2>Match centre.</h2>
              <p>
                Scores, fixtures and results from across the competition.
              </p>
            </div>

            <span className="ls-data-label">
              <span />
              Sample data
            </span>
          </div>

          <div
            className="ls-filter-bar"
            role="tablist"
            aria-label="Filter matches"
          >
            {filters.map((filter) => {
              const count =
                filter.value === 'all'
                  ? matches.length
                  : matches.filter(
                      (match) => match.status === filter.value
                    ).length

              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === filter.value}
                  className={
                    activeFilter === filter.value ? 'is-active' : ''
                  }
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                >
                  {filter.label}
                  <span>{count}</span>
                </button>
              )
            })}
          </div>

          {filteredMatches.length > 0 ? (
            <div className="ls-match-grid">
              {filteredMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onViewDetails={setSelectedMatch}
                />
              ))}
            </div>
          ) : (
            <div className="ls-empty-state">
              <h3>No matches found</h3>
              <p>
                There are no matches in this category right now.
              </p>
            </div>
          )}

          <div className="ls-bottom-banner">
            <div>
              <span className="ls-kicker">BE PART OF THE GAME</span>
              <h2>More than just watching cricket.</h2>
              <p>
                Become a BCCUC member and take part in tournament
                management and live score updates.
              </p>
            </div>

            <Link to="/register" className="ls-bottom-btn">
              Become a member <span>→</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      <MatchDetails
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
      />
    </div>
  )
}

export default LiveScores