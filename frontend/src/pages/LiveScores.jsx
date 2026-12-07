import { useEffect, useMemo, useState } from 'react'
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
  status: 'upcoming',
  format: 'T20',
  tournament: 'BCCUC Premier League',
  date: '08 Dec 2026',
  time: '10:00 AM',
  venue: 'Northside Cricket Arena',
  team1: {
    name: 'Harbour XI',
    short: 'HX',
  },
  team2: {
    name: 'Northside CC',
    short: 'NC',
  },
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

function ScoreboardCarousel({ matches }) {
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (matches.length < 2) return undefined

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % matches.length)
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [matches.length])

  const match = matches[activeIndex]

  if (!match) return null

  const isUpcoming = match.status === 'upcoming'

  const battingTeam = match.status === 'live'
    ? (match.team1.batting ? match.team1 : match.team2)
    : match.team2

  const opposingTeam = battingTeam === match.team1
    ? match.team2
    : match.team1

  const [runs = '--', wickets = '--'] =
    (battingTeam.score || '--/--').split('/')

  const firstBowler = match.bowlers?.[0]
  const topBatter = match.batsmen?.[0]

  const statusLabel = {
    live: 'Live innings',
    upcoming: 'Next fixture',
    completed: 'Match completed',
  }[match.status]

  return (
    <div className="ls-scoreboard-wrap" aria-live="polite">

      <div className="ls-scoreboard" key={match.id}>

        <div className="ls-scoreboard-top">
          <span className="ls-scoreboard-brand">
            BCCUC • MATCH CENTRE
          </span>

          <span className={`ls-board-status ls-board-status-${match.status}`}>
            {match.status === 'live' && <i />}
            {statusLabel}
          </span>
        </div>

        <div className="ls-board-team-strip">
          <span>
            <b>NO. 5</b>
            <strong>{match.team1.short}</strong>
          </span>

          <span className="ls-board-vs">VS</span>

          <span>
            <b>NO. 4</b>
            <strong>{match.team2.short}</strong>
          </span>
        </div>

        <div className="ls-board-total">

          <span className="ls-board-label">
            {isUpcoming ? 'NEXT MATCH' : 'TOTAL'}
          </span>

          {isUpcoming ? (
            <strong className="ls-board-fixture">
              FIXTURE
            </strong>
          ) : (
            <div className="ls-board-score-line">
              <ScoreDigits value={runs} />
              <span className="ls-board-wicket-divider">/</span>
              <ScoreDigits value={wickets} />
            </div>
          )}

          <span className="ls-board-innings">
            {isUpcoming
              ? `${match.team1.short} vs ${match.team2.short}`
              : `${battingTeam.name} • ${match.currentInnings || 'Innings'}`}
          </span>

        </div>

        <div className="ls-board-grid">

          <div className="ls-board-cell">
            <span className="ls-board-label">FOR</span>

            <div className="ls-board-cell-value">
              <ScoreDigits value={isUpcoming ? '--' : wickets} />
              <small>WKTS</small>
            </div>
          </div>

          <div className="ls-board-cell">
            <span className="ls-board-label">OVERS</span>

            <div className="ls-board-cell-value">
              <ScoreDigits value={
                isUpcoming ? '--' : battingTeam.overs || '0.0'
              } />
            </div>
          </div>

          <div className="ls-board-cell">
            <span className="ls-board-label">RUN RATE</span>

            <div className="ls-board-cell-value">
              <ScoreDigits value={
                isUpcoming ? '--' : match.runRate || '--'
              } />
            </div>
          </div>

          <div className="ls-board-cell">
            <span className="ls-board-label">
              {isUpcoming ? 'STARTS' : 'OPPONENT'}
            </span>

            <strong className="ls-board-detail-value">
              {isUpcoming
                ? (match.time || match.date)
                : opposingTeam.short}
            </strong>
          </div>

        </div>

        <div className="ls-board-bottom">

          <div>
            <span className="ls-board-label">
              {isUpcoming ? 'VENUE' : 'TOP BATTER'}
            </span>

            <strong>
              {isUpcoming
                ? match.venue
                : topBatter
                  ? `${topBatter.name}  ${topBatter.runs} (${topBatter.balls})`
                  : 'Score details unavailable'}
            </strong>
          </div>

          <div>
            <span className="ls-board-label">
              {isUpcoming ? 'DATE' : 'BOWLER'}
            </span>

            <strong>
              {isUpcoming
                ? match.date
                : firstBowler
                  ? `${firstBowler.name}  ${firstBowler.wickets}/${firstBowler.runs}`
                  : 'Details unavailable'}
            </strong>
          </div>

        </div>

        <div className="ls-board-footer">
          <span>{match.tournament}</span>
          <span>{match.format} • {match.venue}</span>
        </div>

      </div>

      <div className="ls-scoreboard-controls">

        <span>
          {String(activeIndex + 1).padStart(2, '0')} / {String(matches.length).padStart(2, '0')}
        </span>

        <div className="ls-scoreboard-dots">
          {matches.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={index === activeIndex ? 'is-active' : ''}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show ${item.team1.name} versus ${item.team2.name}`}
              aria-pressed={index === activeIndex}
            />
          ))}
        </div>

        <span className="ls-board-rotate-label">
          AUTO ROTATE · 5 SEC
        </span>

      </div>

    </div>
  )
}


function ScoreDigits({ value, className = '' }) {
  return (
    <span
      className={`ls-score-digits ${className}`}
      aria-label={String(value)}
    >
      {String(value ?? '--').split('').map((digit, index) => (
        <span
          className="ls-score-digit"
          key={`${index}-${digit}`}
        >
          {digit}
        </span>
      ))}
    </span>
  )
}

function LiveScoreboard({ match }) {
  if (!match) {
    return (
      <div className="ls-scoreboard ls-scoreboard-empty">
        <span className="ls-board-label">BCCUC MATCH CENTRE</span>
        <h2>No live match currently</h2>
        <p>The next fixture will appear here when available.</p>
      </div>
    )
  }

  const battingTeam = match.team1.batting
    ? match.team1
    : match.team2

  const bowlingTeam = battingTeam === match.team1
    ? match.team2
    : match.team1

  const [runs = '--', wickets = '--'] =
    (battingTeam.score || '--/--').split('/')

  const topBatter = match.batsmen?.[0]
  const currentBowler = match.bowlers?.[0]

  return (
    <div className="ls-scoreboard-wrap">
      <div className="ls-scoreboard">

        <div className="ls-scoreboard-header">
          <span>BCCUC CRICKET</span>
          <span className="ls-board-live">
            <i />
            LIVE
          </span>
        </div>

        <div className="ls-board-teams">
          <div>
            <span className="ls-board-team-number">NO. 5</span>
            <strong>{match.team1.short}</strong>
          </div>

          <span className="ls-board-vs">VS</span>

          <div>
            <span className="ls-board-team-number">NO. 4</span>
            <strong>{match.team2.short}</strong>
          </div>
        </div>

        <div className="ls-board-total">
          <span className="ls-board-heading">TOTAL</span>

          <div
            className="ls-board-main-score"
            key={`${match.id}-${battingTeam.score}-${battingTeam.overs}`}
          >
            <ScoreDigits value={runs} />
            <span className="ls-board-slash">/</span>
            <ScoreDigits value={wickets} />
          </div>

          <span className="ls-board-batting-team">
            {battingTeam.name} BATTING
          </span>
        </div>

        <div className="ls-board-details">

          <div className="ls-board-detail">
            <span className="ls-board-heading">FOR</span>
            <div>
              <ScoreDigits value={wickets} />
              <small>WKTS</small>
            </div>
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">OVERS</span>
            <ScoreDigits value={battingTeam.overs || '0.0'} />
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">RUN RATE</span>
            <ScoreDigits value={match.runRate || '--'} />
          </div>

          <div className="ls-board-detail">
            <span className="ls-board-heading">TARGET</span>
            <ScoreDigits value={match.target || '--'} />
          </div>

        </div>

        <div className="ls-board-player-details">

          <div>
            <span className="ls-board-heading">LAST MAN / BATTER</span>
            <strong>
              {topBatter
                ? `${topBatter.name} ${topBatter.runs} (${topBatter.balls})`
                : 'Details unavailable'}
            </strong>
          </div>

          <div>
            <span className="ls-board-heading">BOWLER</span>
            <strong>
              {currentBowler
                ? `${currentBowler.name} ${currentBowler.wickets}/${currentBowler.runs}`
                : 'Details unavailable'}
            </strong>
          </div>

        </div>

        <div className="ls-board-footer">
          <span>{match.tournament}</span>
          <span>{match.format} · {match.venue}</span>
        </div>

        <div className="ls-board-match-summary">
          {match.result}
        </div>

      </div>
    </div>
  )
}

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

  const liveMatch = matches.find(
  (match) => match.status === 'live'
)

  return (
    <div className="ls-page">
      <Navbar />

      <main>
        
<section className="ls-hero">
  <div className="ls-hero-glow" />

  <div className="ls-container ls-hero-content">

    <div className="ls-hero-copy">

      <span className="ls-kicker">
        BCCUC MATCH CENTRE
      </span>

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

    <LiveScoreboard match={liveMatch} />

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