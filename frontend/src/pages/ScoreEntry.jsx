import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './ScoreEntry.css'

const teams = ['Royal Strikers', 'City Blazers']
const competitions = ['Unity Complex Premier League', 'BCCUC Interface Series']
const oversOptions = [5, 10, 15, 20, 25, 30, 40, 50]

const teamPlayers = {
  'Royal Strikers': [
    'Ashen Perera', 'Rahul Khan', 'Sahil Mehta', 'Dasun Fernando',
    'Tarun Rao', 'Milan Silva', 'Nuwan Jay', 'K. Perera',
    'A. Fernando', 'R. Sharma', 'M. Jayasuriya',
  ],
  'City Blazers': [
    'Arjun Patel', 'Vikram Singh', 'Nikhil Rao', 'Karan Mehta',
    'Rohan Das', 'Dev Silva', 'Amit Kumar', 'S. Fernando',
    'P. Jay', 'D. Kumar', 'M. Shah',
  ],
}

const clone = (value) => JSON.parse(JSON.stringify(value))

function createInnings(battingTeam, bowlingTeam, overs) {
  return {
    battingTeam,
    bowlingTeam,
    oversLimit: Number(overs),
    total: 0,
    wickets: 0,
    legalBalls: 0,
    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: 2,
    batsmen: teamPlayers[battingTeam].map((name) => ({
      name,
      runs: 0,
      balls: 0,
      out: false,
    })),
    bowler: {
      name: teamPlayers[bowlingTeam][7],
      runs: 0,
      wickets: 0,
      balls: 0,
    },
    deliveries: [],
  }
}

function getOvers(balls) {
  return `${Math.floor(balls / 6)}.${balls % 6}`
}

function getStrikeRate(runs, balls) {
  return balls ? ((runs / balls) * 100).toFixed(1) : '0.0'
}

function getEconomy(runs, balls) {
  return balls ? ((runs / balls) * 6).toFixed(1) : '0.0'
}

function getRunRate(total, balls) {
  return balls ? ((total / balls) * 6).toFixed(2) : '0.00'
}

function getResult(first, second) {
  if (second.total === first.total) {
    return {
      winner: null,
      text: 'Match tied',
      type: 'tie',
    }
  }

  if (second.total > first.total) {
    const wicketsLeft = Math.max(0, second.batsmen.length - 1 - second.wickets)
    return {
      winner: second.battingTeam,
      text: `${second.battingTeam} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}`,
      type: 'win',
    }
  }

  const margin = first.total - second.total
  return {
    winner: first.battingTeam,
    text: `${first.battingTeam} won by ${margin} run${margin === 1 ? '' : 's'}`,
    type: 'win',
  }
}

function ScoreEntry() {
  const [competition, setCompetition] = useState(competitions[0])
  const [homeTeam, setHomeTeam] = useState(teams[0])
  const [awayTeam, setAwayTeam] = useState(teams[1])
  const [oversLimit, setOversLimit] = useState('20')
  const [customOvers, setCustomOvers] = useState('')
  const [tossWinner, setTossWinner] = useState('')
  const [tossDecision, setTossDecision] = useState('bat')

  const [match, setMatch] = useState({
    status: 'setup',
    currentInnings: 0,
    innings: [],
    result: null,
  })
  const [history, setHistory] = useState([])
  const [notice, setNotice] = useState('Complete the match setup to begin.')
  const [showChangeBatter, setShowChangeBatter] = useState(false)
  const [changeEnd, setChangeEnd] = useState('striker')
  const [selectedBatterIndex, setSelectedBatterIndex] = useState('')
  const [bowlerName, setBowlerName] = useState('')

  const innings = match.innings[match.currentInnings - 1] || null
  const firstInnings = match.innings[0] || null
  const secondInnings = match.innings[1] || null

  const inningsComplete = innings
    ? innings.wickets >= innings.batsmen.length - 1 ||
      innings.legalBalls >= innings.oversLimit * 6
    : false

  const target = firstInnings ? firstInnings.total + 1 : null
  const chasing = match.currentInnings === 2
  const striker = innings?.batsmen[innings.strikerIndex]
  const nonStriker = innings?.batsmen[innings.nonStrikerIndex]
  const wicketsRemaining = innings
    ? Math.max(0, innings.batsmen.length - 1 - innings.wickets)
    : 0

  const battingFirst = tossDecision === 'bat' ? tossWinner : (
    tossWinner === homeTeam ? awayTeam : homeTeam
  )
  const bowlingFirst = battingFirst === homeTeam ? awayTeam : homeTeam

  function saveHistory() {
    setHistory((previous) => [...previous, clone(match)])
  }

  function startFirstInnings() {
    if (!tossWinner) {
      setNotice('Please select the toss-winning team.')
      return
    }

    if (homeTeam === awayTeam) {
      setNotice('Please select two different teams.')
      return
    }

    const selectedOvers = Number(customOvers || oversLimit)
    if (!selectedOvers || selectedOvers < 1 || selectedOvers > 50) {
      setNotice('Enter a valid overs limit between 1 and 50.')
      return
    }

    const battingTeam = tossDecision === 'bat'
      ? tossWinner
      : tossWinner === homeTeam ? awayTeam : homeTeam
    const bowlingTeam = battingTeam === homeTeam ? awayTeam : homeTeam

    setHistory([])
    setMatch({
      status: 'live',
      currentInnings: 1,
      innings: [createInnings(battingTeam, bowlingTeam, selectedOvers)],
      result: null,
    })
    setBowlerName(teamPlayers[bowlingTeam][7])
    setNotice(`${battingTeam} will bat first.`)
  }

  function startSecondInnings() {
    if (!firstInnings || !inningsComplete || match.currentInnings !== 1) return

    const nextInnings = createInnings(
      firstInnings.bowlingTeam,
      firstInnings.battingTeam,
      firstInnings.oversLimit,
    )

    saveHistory()
    setMatch((previous) => ({
      ...previous,
      status: 'live',
      currentInnings: 2,
      innings: [previous.innings[0], nextInnings],
      result: null,
    }))
    setBowlerName(nextInnings.bowler.name)
    setNotice(`${nextInnings.battingTeam} need ${firstInnings.total + 1} runs to win.`)
  }

  function completeMatch(updatedMatch) {
    const first = updatedMatch.innings[0]
    const second = updatedMatch.innings[1]
    const result = getResult(first, second)

    return {
      ...updatedMatch,
      status: 'completed',
      result,
    }
  }

  function applyInningsUpdate(updatedInnings) {
    setMatch((previous) => {
      const updatedInningsList = [...previous.innings]
      updatedInningsList[previous.currentInnings - 1] = updatedInnings

      const updatedMatch = {
        ...previous,
        innings: updatedInningsList,
      }

      if (previous.currentInnings === 2) {
        const chasedTarget = updatedInnings.total >= target
        const allOut = updatedInnings.wickets >= updatedInnings.batsmen.length - 1
        const oversFinished = updatedInnings.legalBalls >= updatedInnings.oversLimit * 6

        if (chasedTarget || allOut || oversFinished) {
          return completeMatch(updatedMatch)
        }
      }

      return updatedMatch
    })
  }

  function saveDelivery({
  id: deliveryId,
  label,
  batterRuns = 0,
  extraRuns = 0,
  legal = true,
  wicket = false,
  bowlerRuns = batterRuns + extraRuns,
  rotateOnOdd = true,
}) {
    if (!innings || inningsComplete || match.status !== 'live') {
      setNotice('This innings is complete.')
      return
    }

    if (chasing && innings.total + batterRuns + extraRuns >= target) {
      // The delivery is still recorded below; match completion is evaluated afterwards.
    }

    saveHistory()

    const next = clone(innings)
    const currentStriker = next.batsmen[next.strikerIndex]
    const ballLabel = `${Math.floor(innings.legalBalls / 6)}.${(innings.legalBalls % 6) + 1}`

    next.total += batterRuns + extraRuns
    currentStriker.runs += batterRuns
    next.bowler.runs += bowlerRuns

    if (legal || label === 'No ball') currentStriker.balls += 1

    if (legal) {
      next.legalBalls += 1
      next.bowler.balls += 1
    }

    if (wicket) {
      currentStriker.out = true
      next.wickets += 1
      next.bowler.wickets += 1

      const nextAvailable = next.batsmen.findIndex(
        (batter, index) =>
          !batter.out &&
          index !== next.strikerIndex &&
          index !== next.nonStrikerIndex,
      )

      if (nextAvailable !== -1) {
        next.strikerIndex = nextAvailable
        next.nextBatterIndex = nextAvailable + 1
      }
    } else if (rotateOnOdd && (batterRuns + extraRuns) % 2 === 1) {
      const previousStriker = next.strikerIndex
      next.strikerIndex = next.nonStrikerIndex
      next.nonStrikerIndex = previousStriker
    }

    if (legal && next.legalBalls > 0 && next.legalBalls % 6 === 0) {
      const previousStriker = next.strikerIndex
      next.strikerIndex = next.nonStrikerIndex
      next.nonStrikerIndex = previousStriker
    }

    next.deliveries = [
      {
        id: deliveryId,
        over: ballLabel,
        overIndex: Math.floor(innings.legalBalls / 6),
        label,
        runs: batterRuns + extraRuns,
        wicket,
      },
      ...next.deliveries,
    ].slice(0, 100)

    applyInningsUpdate(next)
    setNotice(`${label} recorded`)
  }

  function recordRuns(runs) {
    saveDelivery({
  id: crypto.randomUUID(),
  label: runs === 0 ? 'Dot ball' : `${runs} run${runs === 1 ? '' : 's'}`,
  batterRuns: runs,
})
  }

  function recordExtra(type) {
  const extras = {
    Wide: { extraRuns: 1, legal: false, bowlerRuns: 1, rotateOnOdd: false },
    'No ball': { extraRuns: 1, legal: false, bowlerRuns: 1, rotateOnOdd: false },
    Bye: { extraRuns: 1, legal: true, bowlerRuns: 0 },
    'Leg bye': { extraRuns: 1, legal: true, bowlerRuns: 0 },
  }

  saveDelivery({
    id: crypto.randomUUID(),
    label: type,
    ...extras[type],
  })
}

  function recordWicket() {
    saveDelivery({
      id: crypto.randomUUID(),
      label: 'Wicket',
      legal: true,
      wicket: true,
      bowlerRuns: 0,
    })
  }

  function changeBowler(name) {
    if (!innings || name === innings.bowler.name) return

    saveHistory()
    const previousBowler = innings.bowler.name
    const next = clone(innings)

    next.bowler = { name, runs: 0, wickets: 0, balls: 0 }
    next.deliveries = [
      {
        id: `${Date.now()}-${Math.random()}`,
        eventType: 'bowler-change',
        over: getOvers(next.legalBalls),
        overIndex: Math.floor(next.legalBalls / 6),
        label: `${previousBowler} → ${name}`,
        runs: 0,
        wicket: false,
      },
      ...next.deliveries,
    ].slice(0, 100)

    applyInningsUpdate(next)
    setBowlerName(name)
    setNotice(`Bowler changed to ${name}`)
  }

  function swapBatters() {
    if (!innings) return
    saveHistory()

    const next = clone(innings)
    const previousStriker = next.strikerIndex
    next.strikerIndex = next.nonStrikerIndex
    next.nonStrikerIndex = previousStriker

    applyInningsUpdate(next)
    setNotice('Batters swapped.')
  }

  function changeBatter() {
    const newIndex = Number(selectedBatterIndex)

    if (!innings || selectedBatterIndex === '' || !innings.batsmen[newIndex]) {
      setNotice('Please select an available batter.')
      return
    }

    if (
      innings.batsmen[newIndex].out ||
      newIndex === innings.strikerIndex ||
      newIndex === innings.nonStrikerIndex
    ) {
      setNotice('Please select an available batter.')
      return
    }

    saveHistory()
    const next = clone(innings)

    if (changeEnd === 'striker') next.strikerIndex = newIndex
    else next.nonStrikerIndex = newIndex

    applyInningsUpdate(next)
    setNotice(`${next.batsmen[newIndex].name} moved to the ${changeEnd} end.`)
    setSelectedBatterIndex('')
    setShowChangeBatter(false)
  }

  function undoLastAction() {
    if (!history.length) return

    const previous = history[history.length - 1]
    setMatch(previous)
    setHistory((items) => items.slice(0, -1))

    const previousInnings = previous.innings[previous.currentInnings - 1]
    setBowlerName(previousInnings?.bowler.name || '')
    setNotice('Last action undone.')
  }

  function resetMatch() {
    setMatch({
      status: 'setup',
      currentInnings: 0,
      innings: [],
      result: null,
    })
    setHistory([])
    setBowlerName('')
    setNotice('Match setup reset.')
  }

  const currentOverIndex = innings
    ? innings.legalBalls > 0 && innings.legalBalls % 6 === 0
      ? Math.max(0, Math.floor(innings.legalBalls / 6) - 1)
      : Math.floor(innings.legalBalls / 6)
    : 0

  const currentOverDeliveries = innings
    ? innings.deliveries
        .filter((delivery) => delivery.eventType !== 'bowler-change' && delivery.overIndex === currentOverIndex)
        .reverse()
    : []

  const bowlingOptions = innings
    ? teamPlayers[innings.bowlingTeam]
    : []

  return (
    <div className="score-entry-page">
      <Navbar />

      <main className="score-entry-main">
        <div className="score-entry-container">
          <div className="score-entry-heading">
            <div>
              <span className="score-entry-eyebrow">MEMBER WORKSPACE</span>
              <h1>Live Score Entry</h1>
              <p>Set up the match, manage both innings and record every delivery.</p>
            </div>
            <Link to="/dashboard" className="score-back-link">
              ← Back to dashboard
            </Link>
          </div>

          {match.status === 'setup' && (
            <section className="score-panel score-setup-panel">
              <div className="score-panel-heading">
                <div>
                  <span className="score-panel-eyebrow">MATCH CONFIGURATION</span>
                  <h3>Set up your match</h3>
                </div>
                <span className="score-setup-step">STEP 1 OF 3</span>
              </div>

              <div className="score-setup-grid">
                <label>
                  Competition
                  <select value={competition} onChange={(event) => setCompetition(event.target.value)}>
                    {competitions.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>

                <label>
                  Team 1
                  <select value={homeTeam} onChange={(event) => {
                    setHomeTeam(event.target.value)
                    setAwayTeam(event.target.value === teams[0] ? teams[1] : teams[0])
                    setTossWinner('')
                  }}>
                    {teams.map((team) => <option key={team}>{team}</option>)}
                  </select>
                </label>

                <label>
                  Team 2
                  <select value={awayTeam} onChange={(event) => {
                    setAwayTeam(event.target.value)
                    setHomeTeam(event.target.value === teams[0] ? teams[1] : teams[0])
                    setTossWinner('')
                  }}>
                    {teams.map((team) => <option key={team}>{team}</option>)}
                  </select>
                </label>

                <label>
                  Overs per innings
                  <select value={oversLimit} onChange={(event) => {
                    setOversLimit(event.target.value)
                    setCustomOvers('')
                  }}>
                    {oversOptions.map((over) => <option key={over} value={over}>{over} overs</option>)}
                    <option value="custom">Custom</option>
                  </select>
                </label>

                {oversLimit === 'custom' && (
                  <label>
                    Enter overs
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={customOvers}
                      onChange={(event) => setCustomOvers(event.target.value)}
                      placeholder="For example, 12"
                    />
                  </label>
                )}
              </div>

              <div className="score-toss-section">
                <span className="score-panel-eyebrow">TOSS DETAILS</span>
                <h4>Which team won the toss?</h4>
                <div className="score-choice-row">
                  {[homeTeam, awayTeam].map((team) => (
                    <button
                      type="button"
                      key={team}
                      className={tossWinner === team ? 'score-choice active' : 'score-choice'}
                      onClick={() => setTossWinner(team)}
                    >
                      {team}
                    </button>
                  ))}
                </div>

                <h4>What did the toss-winning team choose?</h4>
                <div className="score-choice-row">
                  <button
                    type="button"
                    className={tossDecision === 'bat' ? 'score-choice active' : 'score-choice'}
                    onClick={() => setTossDecision('bat')}
                  >
                    🏏 Bat first
                  </button>
                  <button
                    type="button"
                    className={tossDecision === 'bowl' ? 'score-choice active' : 'score-choice'}
                    onClick={() => setTossDecision('bowl')}
                  >
                    🥎 Bowl first
                  </button>
                </div>

                {tossWinner && (
                  <div className="score-toss-preview">
                    <strong>{tossWinner}</strong> won the toss and chose to {tossDecision}.
                    <span>{battingFirst} will bat first · {bowlingFirst} will bowl first.</span>
                  </div>
                )}
              </div>

              <div className="score-setup-footer">
                <p>{notice}</p>
                <button type="button" className="score-primary-button" onClick={startFirstInnings}>
                  Start 1st innings →
                </button>
              </div>
            </section>
          )}

          {match.status !== 'setup' && innings && (
            <>
              <section className="score-match-banner">
                <div className="score-match-info">
                  <span className={match.status === 'completed' ? 'score-match-state completed' : 'score-match-state'}>
                    <span /> {match.status === 'completed' ? 'MATCH COMPLETED' : 'LIVE SCORING'}
                  </span>
                  <h2>{homeTeam} <span>vs</span> {awayTeam}</h2>
                  <p>{competition} · {oversLimit === 'custom' ? customOvers : oversLimit} overs · Demo match</p>
                  <p className="score-toss-summary">
                    Toss: {tossWinner} elected to {tossDecision}
                  </p>
                </div>
                <div className="score-innings-label">
                  <span>NOW DISPLAYING</span>
                  <strong>{match.currentInnings === 1 ? '1st Innings' : '2nd Innings'}</strong>
                  <small>{innings.battingTeam} batting</small>
                </div>
              </section>

              <div className="score-innings-tabs">
                {[1, 2].map((number) => {
                  const item = match.innings[number - 1]
                  return (
                    <div className={item ? 'score-innings-tab available' : 'score-innings-tab'} key={number}>
                      <span>{number === 1 ? '1ST INNINGS' : '2ND INNINGS'}</span>
                      <strong>{item ? `${item.battingTeam} · ${item.total}/${item.wickets}` : 'Not started'}</strong>
                      {item && <small>{getOvers(item.legalBalls)} / {item.oversLimit} overs</small>}
                    </div>
                  )
                })}
              </div>

              {match.status === 'completed' && match.result && (
                <section className="score-result-card">
                  <span className="score-panel-eyebrow">MATCH RESULT</span>
                  <h2>{match.result.text}</h2>
                  <p>
                    {match.result.type === 'tie'
                      ? 'Both teams finished on the same score.'
                      : `${match.result.winner} are the winners.`}
                  </p>
                  <div className="score-result-scores">
                    {match.innings.map((item, index) => (
                      <div key={item.battingTeam}>
                        <span>{index === 0 ? '1ST INNINGS' : '2ND INNINGS'}</span>
                        <strong>{item.battingTeam}</strong>
                        <b>{item.total}/{item.wickets}</b>
                        <small>{getOvers(item.legalBalls)} overs</small>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="score-summary-card">
                <div className="score-summary-top">
                  <div>
                    <span className="score-team-label">{innings.battingTeam.toUpperCase()}</span>
                    <div className="score-main-number">
                      {innings.total}<span>/{innings.wickets}</span>
                    </div>
                    <p className="score-overs">
                      Overs: {getOvers(innings.legalBalls)} / {innings.oversLimit}
                      <span>·</span> Run rate: {getRunRate(innings.total, innings.legalBalls)}
                    </p>
                  </div>
                  <div className={match.status === 'completed' ? 'score-summary-status finished' : 'score-summary-status'}>
                    <span className="score-status-dot" />
                    {match.status === 'completed' ? 'MATCH FINISHED' : inningsComplete ? 'INNINGS COMPLETE' : 'SCORING IN PROGRESS'}
                  </div>
                </div>

                <div className="score-summary-bottom">
                  <div><span>{chasing ? 'Target' : 'Target to chase'}</span><strong>{chasing ? target : '—'}</strong></div>
                  <div><span>Wickets remaining</span><strong>{wicketsRemaining}</strong></div>
                  <div><span>Legal deliveries</span><strong>{innings.legalBalls}</strong></div>
                  {chasing && match.status !== 'completed' && (
                    <div><span>Runs required</span><strong>{Math.max(0, target - innings.total)}</strong></div>
                  )}
                </div>
              </section>

              <div className="score-entry-grid">
                <div className="score-entry-left">
                  <section className="score-panel">
                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">CURRENT BATTERS</span>
                        <h3>Batting at the crease</h3>
                      </div>
                      {match.status === 'live' && !inningsComplete && (
                        <div className="score-batter-actions">
                          <button type="button" className="score-text-button" onClick={swapBatters}>⇄ Swap ends</button>
                          <button type="button" className="score-text-button" onClick={() => setShowChangeBatter((value) => !value)}>+ Change batter</button>
                        </div>
                      )}
                    </div>

                    <div className="score-batter-table">
                      <div className="score-table-row score-table-header">
                        <span>Batter</span><span>R</span><span>B</span><span>SR</span>
                      </div>
                      {[striker, nonStriker].filter(Boolean).map((batter, index) => (
                        <div className="score-table-row" key={batter.name}>
                          <span className="score-batter-name">
                            <span className={index === 0 ? 'strike-marker active' : 'strike-marker'} />
                            <strong>{batter.name}</strong>
                            {index === 0 && <small>STRIKER</small>}
                          </span>
                          <strong>{batter.runs}</strong>
                          <span>{batter.balls}</span>
                          <span>{getStrikeRate(batter.runs, batter.balls)}</span>
                        </div>
                      ))}
                    </div>

                    {showChangeBatter && (
                      <div className="score-change-batter">
                        <strong>Change batter</strong>
                        <div className="score-change-batter-fields">
                          <select value={changeEnd} onChange={(event) => setChangeEnd(event.target.value)}>
                            <option value="striker">Replace striker</option>
                            <option value="non-striker">Replace non-striker</option>
                          </select>
                          <select value={selectedBatterIndex} onChange={(event) => setSelectedBatterIndex(event.target.value)}>
                            <option value="">Select available batter</option>
                            {innings.batsmen.map((batter, index) => {
                              if (batter.out || index === innings.strikerIndex || index === innings.nonStrikerIndex) return null
                              return <option key={batter.name} value={index}>{batter.name}</option>
                            })}
                          </select>
                          <button type="button" onClick={changeBatter}>Update</button>
                        </div>
                      </div>
                    )}
                  </section>

                  <section className="score-panel">
                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">CURRENT BOWLER</span>
                        <h3>Bowling figures</h3>
                      </div>
                      {match.status === 'live' && !inningsComplete && (
                        <select className="score-bowler-select" value={bowlerName} onChange={(event) => changeBowler(event.target.value)}>
                          {bowlingOptions.map((name) => <option key={name}>{name}</option>)}
                        </select>
                      )}
                    </div>
                    <div className="score-bowler-stats">
                      <div><strong>{innings.bowler.name}</strong><span>Bowler</span></div>
                      <div><strong>{innings.bowler.wickets}/{innings.bowler.runs}</strong><span>Wickets / Runs</span></div>
                      <div><strong>{getOvers(innings.bowler.balls)}</strong><span>Overs</span></div>
                      <div><strong>{getEconomy(innings.bowler.runs, innings.bowler.balls)}</strong><span>Economy</span></div>
                    </div>
                  </section>

                  {match.status === 'live' && !inningsComplete && (
                    <section className="score-panel score-controls-panel">
                      <div className="score-panel-heading">
                        <div>
                          <span className="score-panel-eyebrow">SCORING CONTROLS</span>
                          <h3>Record a delivery</h3>
                        </div>
                        <span className="score-control-hint">Select the outcome</span>
                      </div>

                      <div className="score-run-buttons">
                        {[0, 1, 2, 3, 4, 6].map((runs) => (
                          <button type="button" key={runs} className={`score-run-button ${runs === 4 || runs === 6 ? 'boundary' : ''}`} onClick={() => recordRuns(runs)}>
                            {runs}<small>{runs === 0 ? 'DOT' : runs === 4 ? 'FOUR' : runs === 6 ? 'SIX' : 'RUNS'}</small>
                          </button>
                        ))}
                      </div>

                      <div className="score-extras-buttons">
                        {['Wide', 'No ball', 'Bye', 'Leg bye'].map((type) => (
                          <button type="button" key={type} onClick={() => recordExtra(type)}>+1 {type}</button>
                        ))}
                      </div>

                      <button type="button" className="score-wicket-button" onClick={recordWicket}>
                        <span>✕</span> WICKET
                      </button>

                      <div className="score-control-footer">
                        <p>{notice}</p>
                        <button type="button" className="score-undo-button" disabled={!history.length} onClick={undoLastAction}>
                          ↶ Undo last action
                        </button>
                      </div>
                    </section>
                  )}
                </div>

                <aside className="score-entry-right">
                  <section className="score-panel score-over-panel">
                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">MATCH PROGRESS</span>
                        <h3>Current over</h3>
                      </div>
                      <strong className="score-over-number">{currentOverIndex + 1}</strong>
                    </div>
                    <div className="score-current-over">
                      {currentOverDeliveries.map((delivery) => (
                        <span key={delivery.id} className={delivery.wicket ? 'over-ball wicket' : delivery.runs >= 4 ? 'over-ball boundary' : 'over-ball'}>
                          {delivery.wicket ? 'W' : delivery.runs}
                        </span>
                      ))}
                      {!currentOverDeliveries.length && <span className="score-no-balls">No deliveries recorded</span>}
                    </div>
                    {innings.legalBalls > 0 && innings.legalBalls % 6 === 0 && (
                      <p className="score-over-complete">Over complete — strike has changed ends.</p>
                    )}
                  </section>

                  <section className="score-panel score-recent-panel">
                    <div className="score-panel-heading">
                      <div><span className="score-panel-eyebrow">DELIVERY LOG</span><h3>Recent deliveries</h3></div>
                    </div>
                    {innings.deliveries.length ? (
                      <div className="score-delivery-list">
                        {innings.deliveries.map((delivery) => (
                          <div className="score-delivery-item" key={delivery.id}>
                            <span className="delivery-over">{delivery.over}</span>
                            <strong className={delivery.eventType === 'bowler-change' ? 'delivery-result bowler-change' : delivery.wicket ? 'delivery-result wicket' : delivery.runs >= 4 ? 'delivery-result boundary' : 'delivery-result'}>
                              {delivery.eventType === 'bowler-change' ? `Bowler: ${delivery.label}` : delivery.wicket ? 'WICKET' : delivery.label}
                            </strong>
                            <span className="delivery-total">{delivery.eventType === 'bowler-change' ? 'Changed' : `${delivery.runs} runs`}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className="score-empty-deliveries">The delivery log will appear here as you score.</p>}
                  </section>

                  <section className="score-panel score-admin-note">
                    <span className="score-note-icon">i</span>
                    <div>
                      <strong>Frontend demo mode</strong>
                      <p>Scores are currently held in this page only. Database saving and public live updates will be added after the frontend is complete.</p>
                    </div>
                  </section>

                  <button type="button" className="score-reset-button" onClick={resetMatch}>Reset match</button>
                </aside>
              </div>

              {match.status === 'live' && inningsComplete && match.currentInnings === 1 && (
                <section className="score-next-innings">
                  <div>
                    <span className="score-panel-eyebrow">FIRST INNINGS COMPLETE</span>
                    <h3>{firstInnings.battingTeam} finished on {firstInnings.total}/{firstInnings.wickets}</h3>
                    <p>{secondInnings?.battingTeam || firstInnings.bowlingTeam} will need {target} runs to win.</p>
                  </div>
                  <button type="button" className="score-primary-button" onClick={startSecondInnings}>
                    Start 2nd innings →
                  </button>
                </section>
              )}

              {match.status === 'live' && inningsComplete && match.currentInnings === 2 && (
                <section className="score-next-innings">
                  <div>
                    <span className="score-panel-eyebrow">SECOND INNINGS COMPLETE</span>
                    <h3>Both innings have been completed.</h3>
                    <p>The match result is ready.</p>
                  </div>
                  <button type="button" className="score-primary-button" onClick={() => {
                    const finalMatch = completeMatch(match)
                    setMatch(finalMatch)
                    setNotice(finalMatch.result.text)
                  }}>
                    Complete match →
                  </button>
                </section>
              )}
            </>
          )}

          {match.status === 'completed' && (
            <div className="score-completed-footer">
              <p>{match.result?.text}</p>
              <button type="button" className="score-primary-button" onClick={resetMatch}>Set up another match</button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ScoreEntry