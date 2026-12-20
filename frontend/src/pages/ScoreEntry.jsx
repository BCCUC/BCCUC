import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './ScoreEntry.css'

import {
  getTournamentDetails,
  getTournaments,
} from '../services/tournamentService'

import {
  getInningsState,
  getMatchScorecard,
  startScoringInnings,
  addScoringDelivery,
  changeScoringBowler,
  changeScoringBatter,
  swapScoringEnds,
  undoScoringEvent,
  redoScoringEvent,
  activateScoringPowerPlay,
  connectScoreSocket,
  getInningsDeliveries,
  getOpeningBatterEligibility,
  getBowlerEligibility,
  getPlayerOfMatchRecommendations,
  selectPlayerOfMatch,
} from '../services/liveScoreService'

function getOvers(balls) {
  const legalBalls = Number(balls || 0)
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
}

function getStrikeRate(runs, balls) {
  return balls ? ((runs / balls) * 100).toFixed(1) : '0.0'
}

function getDeliveryDisplay(delivery) {
  const dismissalType =
    delivery.dismissalType || delivery.dismissal_type

  const batterRuns = Number(
    delivery.batterRuns ?? delivery.batter_runs ?? 0
  )

  if (dismissalType === 'run_out') {
    return `W+${batterRuns}`
  }

  if (dismissalType) {
    return 'W'
  }

  if (Number(delivery.wides || 0) > 0) {
    return `Wd ${delivery.totalRuns ?? delivery.total_runs}`
  }

  if (Number(delivery.noBalls ?? delivery.no_balls ?? 0) > 0) {
    return `Nb ${delivery.totalRuns ?? delivery.total_runs}`
  }

  if (Number(delivery.byes || 0) > 0) {
    return `B ${delivery.byes}`
  }

  if (Number(delivery.legByes ?? delivery.leg_byes ?? 0) > 0) {
    return `Lb ${delivery.legByes ?? delivery.leg_byes}`
  }

  return batterRuns
}

function getEconomy(runs, balls) {
  return balls ? ((runs / balls) * 6).toFixed(1) : '0.0'
}

function getRunRate(total, balls) {
  return balls ? ((total / balls) * 6).toFixed(2) : '0.00'
}

function getPlayerName(player) {
  return player?.display_name || player?.full_name || ''
}

function ScoreEntry() {
  const [searchParams] = useSearchParams()
  const resumeMatchId = searchParams.get('matchId')
  const shouldResume = searchParams.get('resume') === '1'

  const [fixtures, setFixtures] = useState([])
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [fixturesLoading, setFixturesLoading] = useState(false)

  const [tournaments, setTournaments] = useState([])
  const [selectedTournamentId, setSelectedTournamentId] = useState('')
  const [tournamentsLoading, setTournamentsLoading] = useState(true)

  const [scorecard, setScorecard] = useState(null)
  const [scorecardLoading, setScorecardLoading] = useState(false)
  const [scorecardError, setScorecardError] = useState('')

  const [activeInningsId, setActiveInningsId] = useState(null)
  const [backendInningsState, setBackendInningsState] = useState(null)
  const [backendStateLoading, setBackendStateLoading] = useState(false)

  const [openingStrikerId, setOpeningStrikerId] = useState('')
  const [openingNonStrikerId, setOpeningNonStrikerId] = useState('')
  const [openingBowlerId, setOpeningBowlerId] = useState('')
  const [openingCorrection, setOpeningCorrection] = useState(null)
  const [openingCorrectionTarget, setOpeningCorrectionTarget] = useState('first')
  const [correctedOpeningNewId, setCorrectedOpeningNewId] = useState('')
  const [correctedOpeningOtherId, setCorrectedOpeningOtherId] = useState('')

  const [secondStrikerId, setSecondStrikerId] = useState('')
  const [secondNonStrikerId, setSecondNonStrikerId] = useState('')
  const [secondBowlerId, setSecondBowlerId] = useState('')

  const [tossWinner, setTossWinner] = useState('')
  const [tossDecision, setTossDecision] = useState('bat')

  const [match, setMatch] = useState({
    status: 'setup',
    currentInnings: 0,
    innings: [],
    result: null,
  })

  const [scoringBusy, setScoringBusy] = useState(false)

  const [notice, setNotice] = useState(
    'Complete the match setup to begin.'
  )

  const [showChangeBatter, setShowChangeBatter] = useState(false)
  const [changeEnd, setChangeEnd] = useState('striker')
  const [replacementBatterId, setReplacementBatterId] = useState('')

  const [dismissalType, setDismissalType] = useState('bowled')
  const [dismissedPlayerId, setDismissedPlayerId] = useState('')
  const [incomingBatterId, setIncomingBatterId] = useState('')
  const [fielderId, setFielderId] = useState('')

  const [runsCompleted, setRunsCompleted] = useState('1')

  const [selectedOversPerInnings, setSelectedOversPerInnings] = useState('4')

  const [deliveryHistory, setDeliveryHistory] = useState([]);
  const [showAllDeliveries, setShowAllDeliveries] = useState(false)

  const [isResumeLoading, setIsResumeLoading] = useState(false)
  const [resumeError, setResumeError] = useState('')

  const [showNoBallPrompt, setShowNoBallPrompt] = useState(false)
  const [noBallRunsCompleted, setNoBallRunsCompleted] = useState('0')

  const [showRunOutPrompt, setShowRunOutPrompt] = useState(false)
  const [runOutRunsCompleted, setRunOutRunsCompleted] = useState('0')

  const [nextBowlerId, setNextBowlerId] = useState('')
  const [bowlerEligibility, setBowlerEligibility] = useState(null)
  const [bowlerEligibilityLoading, setBowlerEligibilityLoading] = useState(false)
  const [bowlerEligibilityError, setBowlerEligibilityError] = useState('')

  const [awardRecommendations, setAwardRecommendations] = useState([]);
  const [showPlayerOfMatch, setShowPlayerOfMatch] = useState(false);
  const [awardSelectionMode, setAwardSelectionMode] = useState('recommended');
  const [selectedPlayerOfMatch, setSelectedPlayerOfMatch] = useState("");
  const [awardLoading, setAwardLoading] = useState(false);
  const [awardSaving, setAwardSaving] = useState(false);
  const [awardError, setAwardError] = useState("");
  const [playerOfMatchSaved, setPlayerOfMatchSaved] = useState(false);
  const [awardPromptedMatchId, setAwardPromptedMatchId] = useState('');

 function getAwardRecommendationPlayerId(player) {
  return player?.playerId || player?.player_id || player?.id || ''
}

function getAwardRecommendationName(player) {
  return (
    player?.displayName ||
    player?.fullName ||
    player?.display_name ||
    player?.full_name ||
    player?.name ||
    'Unknown player'
  )
}

function getAwardRecommendationTeam(player) {
  return (
    player?.teamName ||
    player?.team_name ||
    player?.team?.name ||
    player?.team?.short_name ||
    ''
  )
}

function getMatchSquadPlayerId(player) {
  return String(player?.player_id || player?.playerId || player?.id || '')
}

function getAwardRecommendationRuns(player) {
  return Number(player?.batting?.runs ?? 0)
}

function getAwardRecommendationWickets(player) {
  return Number(player?.bowling?.wickets ?? 0)
}

function getAwardRecommendationExplanation(player) {
  return Array.isArray(player?.reasons)
    ? player.reasons.join(' ')
    : ''
}

  async function loadPlayerOfMatchRecommendations(matchId = selectedMatchId) {
    if (!matchId) return

    setAwardLoading(true)
    setAwardError('')
    setShowPlayerOfMatch(true)

    try {
      const response = await getPlayerOfMatchRecommendations(matchId)
      const payload = response?.data?.data ?? response?.data ?? response
      const recommendations = Array.isArray(payload)
        ? payload
        : payload?.recommendations || payload?.data?.recommendations || []

      setAwardRecommendations(recommendations)
      setAwardSelectionMode('recommended')
      setSelectedPlayerOfMatch((current) => {
        const currentExists = recommendations.some(
          (player) => getAwardRecommendationPlayerId(player) === String(current)
        )
        return currentExists
          ? current
          : getAwardRecommendationPlayerId(recommendations[0])
      })
      setPlayerOfMatchSaved(false)
      setAwardPromptedMatchId(String(matchId))
    } catch (error) {
      setAwardRecommendations([])
      setAwardError(
        error.message || 'Unable to load Player of the Match recommendations.'
      )
    } finally {
      setAwardLoading(false)
    }
  }

  async function handleSelectPlayerOfMatch() {
    if (!selectedMatchId || !selectedPlayerOfMatch) {
      setAwardError('Please select a Player of the Match.')
      return
    }

    setAwardSaving(true)
    setAwardError('')

    try {
      await selectPlayerOfMatch(selectedMatchId, selectedPlayerOfMatch)
      const updatedScorecard = await getMatchScorecard(selectedMatchId)
      setScorecard(updatedScorecard)
      setMatch((previous) => ({ ...previous, status: 'completed' }))
      setPlayerOfMatchSaved(true)
      setShowPlayerOfMatch(false)
      setNotice(
        updatedScorecard?.match?.status === 'completed' ||
        updatedScorecard?.match?.match_status === 'completed'
          ? 'Player of the Match saved. The match is now completed.'
          : 'Player of the Match saved successfully.'
      )
    } catch (error) {
      setAwardError(
        error.message || 'Unable to save Player of the Match.'
      )
    } finally {
      setAwardSaving(false)
    }
  }

  function matchHasCompleted(matchScorecard) {
    const matchDetails = matchScorecard?.match || {}
    const status = String(
      matchDetails.status ||
      matchDetails.match_status ||
      matchScorecard?.status ||
      ''
    ).toLowerCase()
    const secondInnings = (matchScorecard?.innings || []).find(
      (item) => Number(item.inningsNumber) === 2
    )

    return (
      ['completed', 'complete', 'finished'].includes(status) ||
      Boolean(secondInnings?.isCompleted && status !== 'live')
    )
  }

  function handleCompletedMatchAward(matchScorecard, matchId = selectedMatchId) {
    if (!matchId || !matchHasCompleted(matchScorecard)) return

    const savedAward =
      matchScorecard?.playerOfMatch ||
      matchScorecard?.player_of_match ||
      matchScorecard?.match?.playerOfMatch ||
      matchScorecard?.match?.player_of_match

    if (savedAward) {
      setPlayerOfMatchSaved(true)
      setShowPlayerOfMatch(false)
      return
    }

    if (String(awardPromptedMatchId) !== String(matchId)) {
      loadPlayerOfMatchRecommendations(matchId)
    }
  }

  // --------------------------------------------------
  // LOAD TOURNAMENTS
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadTournaments() {
      try {
        const response = await getTournaments({
          page: 1,
          limit: 100,
        })

        if (active) {
          setTournaments(response.data || [])
        }
      } catch (error) {
        if (active) {
          setNotice(error.message || 'Unable to load tournaments.')
        }
      } finally {
        if (active) {
          setTournamentsLoading(false)
        }
      }
    }

    loadTournaments()

    return () => {
      active = false
    }
  }, [])

  // --------------------------------------------------
  // LOAD FIXTURES
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadFixtures() {
      if (!selectedTournamentId) {
        setFixtures([])
        setSelectedMatchId('')
        return
      }

      setFixturesLoading(true)
      setFixtures([])

      try {
        const response = await getTournamentDetails(
          selectedTournamentId
        )

        if (active) {
          setFixtures(response.data?.matches || [])
        }
      } catch (error) {
        if (active) {
          setNotice(
            error.message || 'Unable to load tournament fixtures.'
          )
        }
      } finally {
        if (active) {
          setFixturesLoading(false)
        }
      }
    }

    loadFixtures()

    return () => {
      active = false
    }
  }, [selectedTournamentId])

  // --------------------------------------------------
  // LOAD MATCH SCORECARD
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadMatchScorecard() {
      if (!selectedMatchId) {
  setScorecard(null)
  setScorecardError('')
  setActiveInningsId(null)
  setBackendInningsState(null)
  setSelectedOversPerInnings('4')
  return
}

      setScorecardLoading(true)
      setScorecard(null)
      setScorecardError('')

      try {
        const data = await getMatchScorecard(selectedMatchId)

        if (active) {
          setScorecard(data)
          setSelectedOversPerInnings(
            String(data.match?.match_overs_per_innings ?? 4)
          )
          handleCompletedMatchAward(data, selectedMatchId)
        }
      } catch (error) {
        if (active) {
          setScorecardError(
            error.message || 'Unable to load match squads.'
          )
        }
      } finally {
        if (active) {
          setScorecardLoading(false)
        }
      }
    }

    loadMatchScorecard()

    return () => {
      active = false
    }
  }, [selectedMatchId])

  // --------------------------------------------------
  // RESUME EXISTING MATCH
  // --------------------------------------------------

  useEffect(() => {
    if (!shouldResume || !resumeMatchId) return

    let active = true

    async function resumeExistingMatch() {
      setIsResumeLoading(true)
      setResumeError('')

      try {
        // Load the existing match scorecard.
        const existingScorecard = await getMatchScorecard(resumeMatchId)

        if (!active) return

        // Find the unfinished innings. Never create a new innings here.
        const unfinishedInnings = [
          ...(existingScorecard.innings || []),
        ]
          .filter((item) => !item.isCompleted)
          .sort(
            (a, b) =>
              Number(b.inningsNumber) - Number(a.inningsNumber)
          )

        if (unfinishedInnings.length === 0) {
          throw new Error(
            'No unfinished innings was found for this match.'
          )
        }

        const existingInnings = unfinishedInnings[0]
        const inningsId = existingInnings.inningsId

        if (!inningsId) {
          throw new Error(
            'The existing innings ID could not be found.'
          )
        }

        // Restore the existing innings state and delivery history.
        const [state, deliveries] = await Promise.all([
          getInningsState(inningsId),
          getInningsDeliveries(inningsId),
        ])

        if (!active) return

        // Restore the tournament selection if the match provides it.
        const tournamentId =
          existingScorecard.match?.tournament_id ||
          existingScorecard.match?.tournamentId

        if (tournamentId) {
          setSelectedTournamentId(String(tournamentId))
        }

        // Restore the selected match and its existing scorecard.
        setSelectedMatchId(String(resumeMatchId))
        setScorecard(existingScorecard)

        setSelectedOversPerInnings(
          String(
            existingScorecard.match?.match_overs_per_innings || 4
          )
        )

        // Restore the active innings. This does not start a new innings.
        setActiveInningsId(inningsId)
        setBackendInningsState(state)
        setDeliveryHistory(deliveries || [])

        // Switch the page from setup mode to live scoring mode.
        setMatch({
          status: 'live',
          currentInnings: Number(state.innings_number),
          innings: [],
          result: null,
        })

        setNotice('Existing match restored. You can continue scoring.')
      } catch (error) {
  console.error('RESUME MATCH ERROR:', error)

  if (active) {
    setResumeError(
      error?.response?.data?.message ||
      error.message ||
      'Unable to resume this match.'
    )
  }
} finally {
  if (active) {
    setIsResumeLoading(false)
  }
}
    }

    resumeExistingMatch()

    return () => {
      active = false
    }
  }, [shouldResume, resumeMatchId])

  // --------------------------------------------------
  // REFRESH BACKEND SCORING DATA
  // --------------------------------------------------

  async function refreshScoringData(inningsId = activeInningsId) {
    if (!inningsId || !selectedMatchId) return null

    const [state, updatedScorecard, deliveries] = await Promise.all([
      getInningsState(inningsId),
      getMatchScorecard(selectedMatchId),
      getInningsDeliveries(inningsId),
    ])

    setBackendInningsState(state)
    setScorecard(updatedScorecard)
    setDeliveryHistory(deliveries)
    handleCompletedMatchAward(updatedScorecard, selectedMatchId)

    return updatedScorecard
  }

// Apply the authoritative delivery result without waiting for a scorecard refresh.
function applyDeliveryResult(result) {
  if (!result?.score || !result?.state) return false

  const { score, state } = result

  setBackendInningsState((current) => {
    if (!current) return current

    return {
      ...current,

      total_runs: score.totalRuns,
      wickets: score.wickets,
      legal_balls: score.legalBalls,
      overs: score.overs,
      balls: score.balls,
      overs_limit: score.oversLimit,

      striker_id: state.strikerId,
      non_striker_id: state.nonStrikerId,
      current_bowler_id: state.currentBowlerId,
      next_batting_position: state.nextBattingPosition,
      is_completed: state.isCompleted,

      canUndo: true,
      canRedo: false,
      can_undo: true,
      can_redo: false,
      latest_event_type: 'delivery',
    }
  })

  return true
}

  // --------------------------------------------------
  // LOAD ACTIVE INNINGS
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadBackendInnings() {
      if (!activeInningsId || !selectedMatchId) {
        setBackendInningsState(null)
        return
      }

      setBackendStateLoading(true)

      try {
        const [state, updatedScorecard] = await Promise.all([
          getInningsState(activeInningsId),
          getMatchScorecard(selectedMatchId),
        ])

        if (active) {
          setBackendInningsState(state)
          setScorecard(updatedScorecard)
        }
      } catch (error) {
        if (active) {
          setNotice(
            error.message || 'Unable to load the live innings state.'
          )
        }
      } finally {
        if (active) {
          setBackendStateLoading(false)
        }
      }
    }

    loadBackendInnings()

    return () => {
      active = false
    }
  }, [activeInningsId, selectedMatchId])

  // --------------------------------------------------
  // SOCKET.IO LIVE UPDATES
  // --------------------------------------------------

useEffect(() => {
  if (!activeInningsId) return undefined

  const socket = connectScoreSocket((update) => {
    if (
      String(update?.inningsId) !== String(activeInningsId)
    ) {
      return
    }

    // Delivery events already contain the authoritative updated state.
    // Apply it directly instead of fetching the entire scorecard.
    if (
      update?.action === 'record_delivery' &&
      applyDeliveryResult(update?.result)
    ) {
      getInningsDeliveries(activeInningsId)
        .then((deliveries) => {
          setDeliveryHistory(deliveries)
        })
        .catch((error) => {
          setNotice(
            error.message || 'Unable to refresh delivery history.'
          )
        })

      return
    }

    // Keep the full refresh for other scoring operations.
    refreshScoringData(activeInningsId).catch((error) => {
      setNotice(
        error.message || 'Unable to refresh the live score.'
      )
    })
  })

  return () => {
    socket.disconnect()
  }
}, [activeInningsId, selectedMatchId])

  // --------------------------------------------------
  // TOURNAMENT AND MATCH DETAILS
  // --------------------------------------------------

  const selectedTournament = tournaments.find(
    (tournament) =>
      String(tournament.id) === String(selectedTournamentId)
  )

  const competition =
    selectedTournament?.name ||
    selectedTournament?.season_name ||
    ''

  const matchOvers = Number(
  scorecard?.match?.match_overs_per_innings ??
  selectedOversPerInnings ??
  4
)

const hasExistingInnings = (scorecard?.innings || []).length > 0

  const selectedFixture = fixtures.find(
    (fixture) =>
      String(fixture.id) === String(selectedMatchId)
  )

  const team1 = selectedFixture?.teams?.[0] || null
  const team2 = selectedFixture?.teams?.[1] || null

  const team1Name =
    team1?.short_name || team1?.name || ''

  const team2Name =
    team2?.short_name || team2?.name || ''

  const battingFirst =
    tossDecision === 'bat'
      ? tossWinner
      : tossWinner === team1Name
        ? team2Name
        : team1Name

  const bowlingFirst =
    battingFirst === team1Name
      ? team2Name
      : team1Name

  const battingFirstTeamId =
    battingFirst === team1Name ? team1?.id : team2?.id

  const bowlingFirstTeamId =
    battingFirst === team1Name ? team2?.id : team1?.id

  const battingSquad = (scorecard?.squads || []).filter(
    (player) =>
      String(player.team_id) === String(battingFirstTeamId)
  )

  const bowlingSquad = (scorecard?.squads || []).filter(
    (player) =>
      String(player.team_id) === String(bowlingFirstTeamId)
  )

  // --------------------------------------------------
  // BACKEND SCORECARD DATA
  // --------------------------------------------------

  const firstInnings =
    (scorecard?.innings || []).find(
      (item) => Number(item.inningsNumber) === 1
    ) || null

  const secondInnings =
    (scorecard?.innings || []).find(
      (item) => Number(item.inningsNumber) === 2
    ) || null

  const backendScorecardInnings =
    (scorecard?.innings || []).find(
      (item) =>
        String(item.inningsId) === String(activeInningsId)
    ) || null

  const battingTeamId =
    backendInningsState?.batting_team_id

  const bowlingTeamId =
    backendInningsState?.bowling_team_id

  const battingTeamSquad = (scorecard?.squads || []).filter(
    (player) =>
      String(player.team_id) === String(battingTeamId)
  )

  const bowlingOptions = (scorecard?.squads || []).filter(
    (player) =>
      String(player.team_id) === String(bowlingTeamId)
  )

  const innings =
    backendInningsState && backendScorecardInnings
      ? {
          battingTeam:
            backendScorecardInnings.battingTeamName,
          bowlingTeam:
            backendScorecardInnings.bowlingTeamName,

          battingTeamId:
            backendScorecardInnings.battingTeamId,

          bowlingTeamId:
            backendScorecardInnings.bowlingTeamId,

          total: Number(
            backendInningsState.total_runs || 0
          ),

          wickets: Number(
            backendInningsState.wickets || 0
          ),

          legalBalls: Number(
            backendInningsState.legal_balls || 0
          ),

          oversLimit: Number(
  backendInningsState.overs_limit ||
  matchOvers ||
  4
),

          strikerId: backendInningsState.striker_id,
          nonStrikerId: backendInningsState.non_striker_id,
          currentBowlerId:
            backendInningsState.current_bowler_id,

          isCompleted: Boolean(
            backendInningsState.is_completed
          ),

          batsmen: (
            backendScorecardInnings.batting || []
          ).map((player) => ({
            id: player.player_id,
            name: getPlayerName(player),
            runs: Number(player.runs_scored || 0),
            balls: Number(player.balls_faced || 0),
            out: Boolean(player.dismissal_type),
            dismissalType: player.dismissal_type,
          })),

          bowler: (() => {
            const player = (
              backendScorecardInnings.bowling || []
            ).find(
              (item) =>
                String(item.player_id) ===
                String(backendInningsState.current_bowler_id)
            )

            return {
              id: backendInningsState.current_bowler_id,
              name: getPlayerName(player),
              runs: Number(player?.runs_conceded || 0),
              wickets: Number(player?.wickets_taken || 0),
              balls: Number(
                player?.bowling_legal_balls || 0
              ),
            }
          })(),

          deliveries: [],
        }
      : null

  const striker = innings?.batsmen.find(
    (player) =>
      String(player.id) === String(innings.strikerId)
  )

  const nonStriker = innings?.batsmen.find(
    (player) =>
      String(player.id) === String(innings.nonStrikerId)
  )

  const inningsComplete = Boolean(
    backendInningsState?.is_completed
  )

  const overNeedsNewBowler = Boolean(
  innings &&
  innings.legalBalls > 0 &&
  innings.legalBalls % 6 === 0 &&
  innings.legalBalls < innings.oversLimit * 6 &&
  !inningsComplete
)

const upcomingOverNumber = innings
  ? Math.floor(innings.legalBalls / 6) + 1
  : 1

const mustUseNewLeagueBowler = Boolean(
  upcomingOverNumber === 4 &&
  bowlerEligibility?.requirementApplies &&
  !bowlerEligibility.requirementSatisfied
)

const eligibleNewBowlerIds = new Set(
  (bowlerEligibility?.eligibleNewBowlers || []).map(
    (player) => String(player.playerId)
  )
)

const nextBowlerOptions = bowlingOptions.filter((player) => {
  const isDifferentBowler =
    String(player.player_id) !==
    String(backendInningsState?.current_bowler_id)

  const meetsLeagueParticipationRule =
    !mustUseNewLeagueBowler ||
    eligibleNewBowlerIds.has(String(player.player_id))

  return isDifferentBowler && meetsLeagueParticipationRule
})

  const target = firstInnings
    ? Number(firstInnings.score?.runs || 0) + 1
    : null

  const chasing =
    Number(backendInningsState?.innings_number) === 2

  const wicketsRemaining = innings
    ? Math.max(
        0,
        battingTeamSquad.length - 1 - innings.wickets
      )
    : 0

  const currentOverIndex = innings
  ? Math.floor(innings.legalBalls / 6)
  : 0

const currentOverDisplayNumber =
  deliveryHistory.length > 0
    ? Number(
        deliveryHistory[deliveryHistory.length - 1].overNumber
      )
    : 1

  // --------------------------------------------------
// DOUBLE-TROUBLE / POWER PLAY
// --------------------------------------------------

const powerPlayOverNumber =
  backendInningsState?.power_play_over_number == null
    ? null
    : Number(backendInningsState.power_play_over_number)

const nextOverNumber = innings
  ? Math.floor(innings.legalBalls / 6) + 1
  : 1

const shouldCheckFourthOverEligibility = Boolean(
  activeInningsId &&
  overNeedsNewBowler &&
  nextOverNumber === 4
)

useEffect(() => {
  let active = true

  if (!shouldCheckFourthOverEligibility) {
    setBowlerEligibility(null)
    setBowlerEligibilityLoading(false)
    setBowlerEligibilityError('')
    return () => {
      active = false
    }
  }

  setBowlerEligibilityLoading(true)
  setBowlerEligibilityError('')

  getBowlerEligibility(activeInningsId)
    .then((result) => {
      if (active) {
        setBowlerEligibility(result)
      }
    })
    .catch((error) => {
      if (active) {
        setBowlerEligibility(null)
        setBowlerEligibilityError(
          error.message || 'Unable to check fourth-over bowler eligibility.'
        )
      }
    })
    .finally(() => {
      if (active) {
        setBowlerEligibilityLoading(false)
      }
    })

  return () => {
    active = false
  }
}, [
  activeInningsId,
  shouldCheckFourthOverEligibility,
  nextOverNumber,
])

const hasDeliveryInCurrentOver = deliveryHistory.some(
  (delivery) =>
    Number(delivery.overNumber) === nextOverNumber
)

const showDoubleTroubleButton = Boolean(
  innings &&
  !inningsComplete &&
  powerPlayOverNumber === null
)

const canActivateDoubleTrouble = Boolean(
  innings &&
  !inningsComplete &&
  powerPlayOverNumber === null &&
  innings.legalBalls % 6 === 0 &&
  !hasDeliveryInCurrentOver
)

  const secondBattingSquad = firstInnings
    ? (scorecard?.squads || []).filter(
        (player) =>
          String(player.team_id) ===
          String(firstInnings.bowlingTeamId)
      )
    : []

  const secondBowlingSquad = firstInnings
    ? (scorecard?.squads || []).filter(
        (player) =>
          String(player.team_id) ===
          String(firstInnings.battingTeamId)
      )
    : []

  // --------------------------------------------------
  // START FIRST INNINGS
  // --------------------------------------------------

  async function startFirstInnings(openingOverride = null) {
    if (!selectedFixture || !team1 || !team2) {
      setNotice('Please select a valid tournament fixture.')
      return
    }

    if (!scorecard || scorecardLoading) {
      setNotice('Please wait for the match squads to load.')
      return
    }

    if (![2, 3, 4].includes(Number(selectedOversPerInnings))) {
      setNotice('Select 2, 3, or 4 overs per innings.')
      return
    }

    const strikerToUse =
      openingOverride?.strikerId || openingStrikerId
    const nonStrikerToUse =
      openingOverride?.nonStrikerId || openingNonStrikerId

    if (!strikerToUse || !nonStrikerToUse || !openingBowlerId) {
      setNotice(
        'Please select both opening batters and the opening bowler.'
      )
      return
    }

    if (strikerToUse === nonStrikerToUse) {
      setNotice('The opening batters must be different players.')
      return
    }

    try {
      setScoringBusy(true)
      setNotice('Checking opening-batter participation...')

      const eligibility = await getOpeningBatterEligibility(
        selectedMatchId,
        battingFirstTeamId
      )

      const previousOpenerIds = new Set(
        (eligibility.previousOpeners || []).map(
          (player) => String(player.playerId)
        )
      )

      const bothOpenersPreviouslyUsed =
        eligibility.requirementApplies &&
        previousOpenerIds.has(String(strikerToUse)) &&
        previousOpenerIds.has(String(nonStrikerToUse))

      if (bothOpenersPreviouslyUsed) {
        const firstNewOpener = eligibility.eligibleNewOpeners?.[0]
        const secondNewOpener = eligibility.eligibleNewOpeners?.find(
          (player) =>
            String(player.playerId) !== String(firstNewOpener?.playerId)
        )
        const returningOpener = eligibility.previousOpeners?.[0]

        setOpeningCorrection(eligibility)
        setOpeningCorrectionTarget('first')
        setCorrectedOpeningNewId(
          firstNewOpener ? String(firstNewOpener.playerId) : ''
        )
        setCorrectedOpeningOtherId(
          secondNewOpener
            ? String(secondNewOpener.playerId)
            : returningOpener
              ? String(returningOpener.playerId)
              : ''
        )
        setNotice(
          'Both selected batters have opened before. Choose at least one first-time opener.'
        )
        return
      }

      setNotice('Starting the first innings...')

      const response = await startScoringInnings({
        matchId: selectedMatchId,
        inningsNumber: 1,
        oversPerInnings: Number(selectedOversPerInnings),
        battingTeamId: battingFirstTeamId,
        bowlingTeamId: bowlingFirstTeamId,
        strikerId: strikerToUse,
        nonStrikerId: nonStrikerToUse,
        bowlerId: openingBowlerId,
      })

      const startedInnings = response.data?.innings

      if (!startedInnings?.id) {
        throw new Error(
          'The backend did not return the new innings ID.'
        )
      }

      setOpeningStrikerId(strikerToUse)
      setOpeningNonStrikerId(nonStrikerToUse)
      setOpeningCorrection(null)

      setMatch({
        status: 'live',
        currentInnings: 1,
        innings: [],
        result: null,
      })

      setActiveInningsId(startedInnings.id)
      setNotice('First innings started successfully.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to start the first innings.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

  function confirmOpeningCorrection() {
    if (!correctedOpeningNewId || !correctedOpeningOtherId) {
      setNotice('Choose both corrected opening batters.')
      return
    }

    if (
      String(correctedOpeningNewId) ===
      String(correctedOpeningOtherId)
    ) {
      setNotice('The corrected opening batters must be different.')
      return
    }

    const correctedPair = {
      strikerId: correctedOpeningNewId,
      nonStrikerId: correctedOpeningOtherId,
    }

    if (openingCorrectionTarget === 'second') {
      startSecondInnings(correctedPair)
    } else {
      startFirstInnings(correctedPair)
    }
  }

  // --------------------------------------------------
  // START SECOND INNINGS
  // --------------------------------------------------

  async function startSecondInnings(openingOverride = null) {
    if (
      !firstInnings ||
      !inningsComplete ||
      match.currentInnings !== 1
    ) {
      return
    }

    const strikerToUse =
      openingOverride?.strikerId || secondStrikerId
    const nonStrikerToUse =
      openingOverride?.nonStrikerId || secondNonStrikerId

    if (!strikerToUse || !nonStrikerToUse || !secondBowlerId) {
      setNotice(
        'Select both opening batters and the opening bowler for the second innings.'
      )
      return
    }

    if (strikerToUse === nonStrikerToUse) {
      setNotice(
        'The second-innings opening batters must be different.'
      )
      return
    }

    try {
      setScoringBusy(true)
      setNotice('Checking second-innings opening-batter participation...')

      const eligibility = await getOpeningBatterEligibility(
        selectedMatchId,
        firstInnings.bowlingTeamId
      )

      const previousOpenerIds = new Set(
        (eligibility.previousOpeners || []).map(
          (player) => String(player.playerId)
        )
      )

      const bothOpenersPreviouslyUsed =
        eligibility.requirementApplies &&
        previousOpenerIds.has(String(strikerToUse)) &&
        previousOpenerIds.has(String(nonStrikerToUse))

      if (bothOpenersPreviouslyUsed) {
        const firstNewOpener = eligibility.eligibleNewOpeners?.[0]
        const secondNewOpener = eligibility.eligibleNewOpeners?.find(
          (player) =>
            String(player.playerId) !== String(firstNewOpener?.playerId)
        )
        const returningOpener = eligibility.previousOpeners?.[0]

        setOpeningCorrection(eligibility)
        setOpeningCorrectionTarget('second')
        setCorrectedOpeningNewId(
          firstNewOpener ? String(firstNewOpener.playerId) : ''
        )
        setCorrectedOpeningOtherId(
          secondNewOpener
            ? String(secondNewOpener.playerId)
            : returningOpener
              ? String(returningOpener.playerId)
              : ''
        )
        setNotice(
          'Both selected second-innings batters have opened before. Choose at least one first-time opener.'
        )
        return
      }

      setNotice('Starting the second innings...')

      const response = await startScoringInnings({
        matchId: selectedMatchId,
        inningsNumber: 2,
        battingTeamId: firstInnings.bowlingTeamId,
        bowlingTeamId: firstInnings.battingTeamId,
        strikerId: strikerToUse,
        nonStrikerId: nonStrikerToUse,
        bowlerId: secondBowlerId,
      })

      const startedInnings = response.data?.innings

      if (!startedInnings?.id) {
        throw new Error(
          'The backend did not return the second innings ID.'
        )
      }

      setSecondStrikerId(strikerToUse)
      setSecondNonStrikerId(nonStrikerToUse)
      setOpeningCorrection(null)

      setMatch((previous) => ({
        ...previous,
        status: 'live',
        currentInnings: 2,
        result: null,
      }))

      setActiveInningsId(startedInnings.id)
      setNotice('Second innings started successfully.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to start the second innings.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

  // --------------------------------------------------
// ACTIVATE DOUBLE-TROUBLE / POWER PLAY
// --------------------------------------------------

async function activateDoubleTrouble() {
  if (
    !activeInningsId ||
    scoringBusy ||
    !canActivateDoubleTrouble
  ) {
    return
  }

  try {
    setScoringBusy(true)
    setNotice('Activating Double-Trouble...')

    await activateScoringPowerPlay(
      activeInningsId,
      nextOverNumber
    )

    await refreshScoringData()

    setNotice(
      `Double-Trouble activated for over ${nextOverNumber}.`
    )
  } catch (error) {
    setNotice(
      error.message || 'Unable to activate Double-Trouble.'
    )
  } finally {
    setScoringBusy(false)
  }
}

  // --------------------------------------------------
  // RECORD DELIVERY
  // --------------------------------------------------

  async function recordBackendDelivery(payload) {
    if (
      !activeInningsId ||
      !backendInningsState ||
      inningsComplete
    ) {
      setNotice('No active innings is available for scoring.')
      return false
    }

    if (scoringBusy) return false

    setScoringBusy(true)
    setNotice('Saving delivery...')

    try {
      // Save delivery using the existing API.
      await addScoringDelivery(activeInningsId, {
        strikerId: backendInningsState.striker_id,
        nonStrikerId: backendInningsState.non_striker_id,
        bowlerId: backendInningsState.current_bowler_id,

        batterRuns: 0,
        byes: 0,
        legByes: 0,
        wides: 0,
        noBalls: 0,
        penaltyRuns: 0,

        runsCompleted: 0,
        battersCrossed: false,

        dismissalType: null,
        dismissedPlayerId: null,
        fielderId: null,
        incomingBatterId: null,

        ...payload,
      })
    } catch (error) {
      setNotice(error.message || 'Unable to save the delivery.')
      setScoringBusy(false)
      return false
    }

    try {
      // Refresh innings state, scorecard and delivery history.
      await refreshScoringData(activeInningsId)

      setNotice('Delivery saved successfully.')
      return true
    } catch (error) {
      setNotice(
        'Delivery saved, but score refresh failed. Please refresh the score.'
      )
      console.error('Score refresh error:', error)
      return true
    } finally {
      setScoringBusy(false)
    }
  }

  function recordRuns(runs) {
    return recordBackendDelivery({
      batterRuns: runs,
      runsCompleted:
        runs === 4 || runs === 6 ? 0 : runs,
    })
  }

   function recordExtra(type, runs = 1, scoringMode = 'running') {
    if (type === 'Wide') {
      return recordBackendDelivery({
        wides: runs,
        runsCompleted: 0,
      })
    }

    if (type === 'No ball') {
      const batterRuns = Number(runs)

      return recordBackendDelivery({
        noBalls: 1,
        batterRuns,
        runsCompleted:
          scoringMode === 'boundary' ? 0 : batterRuns,
      })
    }

    if (type === 'Bye') {
      return recordBackendDelivery({
        byes: runs,
        runsCompleted: Number(runsCompleted),
      })
    }

    if (type === 'Leg bye') {
      return recordBackendDelivery({
        legByes: runs,
        runsCompleted: Number(runsCompleted),
      })
    }
  }

  // --------------------------------------------------
  // RECORD WICKET
  // --------------------------------------------------

  async function recordWicket() {
  // Run outs need additional scoring details.
  if (dismissalType === 'run_out') {
    setRunOutRunsCompleted('0')
    setDismissedPlayerId('')
    setShowRunOutPrompt(true)
    return
  }

  if (!dismissedPlayerId) {
    setNotice('Select the dismissed batter.')
    return
  }

  if (
    wicketsRemaining > 1 &&
    !incomingBatterId
  ) {
    setNotice('Select the incoming batter.')
    return
  }

  await recordBackendDelivery({
    dismissalType,
    dismissedPlayerId,
    incomingBatterId: incomingBatterId || null,
    fielderId: fielderId || null,
  })

  setDismissedPlayerId('')
  setIncomingBatterId('')
  setFielderId('')
}

async function confirmRunOut() {
  if (!dismissedPlayerId) {
    setNotice('Select the dismissed batter.')
    return
  }

  if (
    wicketsRemaining > 1 &&
    !incomingBatterId
  ) {
    setNotice('Select the incoming batter.')
    return
  }

  const completedRuns = Number(runOutRunsCompleted)

  const saved = await recordBackendDelivery({
    batterRuns: completedRuns,
    runsCompleted: completedRuns,
    battersCrossed: false,

    dismissalType: 'run_out',
    dismissedPlayerId,
    incomingBatterId: incomingBatterId || null,
    fielderId: fielderId || null,
  })

  if (!saved) return

  setShowRunOutPrompt(false)
  setDismissedPlayerId('')
  setIncomingBatterId('')
  setFielderId('')
}

  // --------------------------------------------------
  // CHANGE BOWLER
  // --------------------------------------------------

  async function changeBowler(newBowlerId) {
  if (
    !activeInningsId ||
    !newBowlerId ||
    scoringBusy ||
    !overNeedsNewBowler
  ) {
    return
  }

  if (
    String(newBowlerId) ===
    String(backendInningsState?.current_bowler_id)
  ) {
    setNotice('The previous bowler cannot bowl the next over.')
    return
  }

  try {
    setScoringBusy(true)
    setNotice('Updating the next bowler...')

    await changeScoringBowler(
      activeInningsId,
      newBowlerId
    )

    await refreshScoringData()

    setNextBowlerId('')
    setNotice('New bowler selected. Scoring can continue.')
  } catch (error) {
    setNotice(
      error.message || 'Unable to change the bowler.'
    )
  } finally {
    setScoringBusy(false)
  }
}

  // --------------------------------------------------
  // SWAP BATTERS
  // --------------------------------------------------

  async function swapBatters() {
    if (!activeInningsId || scoringBusy) return

    try {
      setScoringBusy(true)

      await swapScoringEnds(activeInningsId)
      await refreshScoringData()

      setNotice('Batters swapped successfully.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to swap the batters.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

  // --------------------------------------------------
  // CHANGE BATTER
  // --------------------------------------------------

  async function changeBatter() {
    if (
      !activeInningsId ||
      !replacementBatterId ||
      scoringBusy
    ) {
      setNotice('Select an available replacement batter.')
      return
    }

    try {
      setScoringBusy(true)

      await changeScoringBatter(activeInningsId, {
        slot: changeEnd,
        incomingBatterId: replacementBatterId,
        reason: 'manual_change',
      })

      await refreshScoringData()

      setReplacementBatterId('')
      setShowChangeBatter(false)

      setNotice('Batter changed successfully.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to change the batter.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

    // --------------------------------------------------
  // UNDO
  // --------------------------------------------------

  async function undoLastAction() {
    if (
      !activeInningsId ||
      scoringBusy ||
      !backendInningsState?.canUndo
    ) {
      return
    }

    try {
      setScoringBusy(true)

      await undoScoringEvent(activeInningsId)
      await refreshScoringData()

      setNotice('Last scoring action undone.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to undo the last action.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

  // --------------------------------------------------
  // REDO
  // --------------------------------------------------

  async function redoLastAction() {
    if (
      !activeInningsId ||
      scoringBusy ||
      !backendInningsState?.canRedo
    ) {
      return
    }

    try {
      setScoringBusy(true)

      await redoScoringEvent(activeInningsId)
      await refreshScoringData()

      setNotice('Last undone action restored successfully.')
    } catch (error) {
      setNotice(
        error.message || 'Unable to redo the last action.'
      )
    } finally {
      setScoringBusy(false)
    }
  }

  // --------------------------------------------------
  // RESET LOCAL VIEW
  // --------------------------------------------------

  function resetMatch() {
    setActiveInningsId(null)
    setBackendInningsState(null)

    setMatch({
      status: 'setup',
      currentInnings: 0,
      innings: [],
      result: null,
    })

    setNotice('Match setup reset.')
  }

  // --------------------------------------------------
  // AVAILABLE BATTERS
  // --------------------------------------------------

  const availableBatters = battingTeamSquad.filter(
    (player) =>
      !backendScorecardInnings?.batting?.some(
        (batter) =>
          String(batter.player_id) ===
          String(player.player_id)
      )
  )

  // --------------------------------------------------
  // PLAYER OF THE MATCH MANUAL SELECTION
  // --------------------------------------------------

  const manualAwardPlayers = (scorecard?.squads || [])
    .filter((player) => getMatchSquadPlayerId(player))
    .slice()
    .sort((a, b) =>
      getPlayerName(a).localeCompare(getPlayerName(b))
    )

  function getAwardPlayerTeamName(player) {
    const directName =
      player?.team_name ||
      player?.teamName ||
      player?.team_short_name ||
      player?.team?.name ||
      player?.team?.short_name

    if (directName) return directName

    const fixtureTeam = selectedFixture?.teams?.find(
      (team) => String(team.id) === String(player?.team_id || player?.teamId)
    )

    return fixtureTeam?.short_name || fixtureTeam?.name || 'Match squad'
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="score-entry-page">
      <Navbar />

      <main className="score-entry-main">
        <div className="score-entry-container">

          <div className="score-entry-heading">
            <div>
              <span className="score-entry-eyebrow">
                MEMBER WORKSPACE
              </span>
              <h1>Live Score Entry</h1>
              <p>
                Set up the match, manage both innings and record every delivery.
              </p>
            </div>

            <Link to="/dashboard" className="score-back-link">
              ← Back to dashboard
            </Link>
          </div>

          {/* MATCH SETUP */}

                    {isResumeLoading && (
            <section className="score-panel">
              <h3>Restoring existing match...</h3>
              <p>
                Loading the saved innings, players, score and delivery history.
              </p>
            </section>
          )}

          {resumeError && (
            <section className="score-panel">
              <p className="score-error">{resumeError}</p>
            </section>
          )}

          {match.status === 'setup' && !isResumeLoading && (
            <section className="score-panel score-setup-panel">

              <div className="score-panel-heading">
                <div>
                  <span className="score-panel-eyebrow">
                    MATCH CONFIGURATION
                  </span>
                  <h3>Set up your match</h3>
                </div>
                <span className="score-setup-step">
                  STEP 1 OF 3
                </span>
              </div>

              <div className="score-setup-grid">

                <label>
                  Competition
                  <select
                    value={selectedTournamentId}
                    onChange={(event) => {
  setSelectedTournamentId(event.target.value)
  setSelectedMatchId('')
  setOpeningStrikerId('')
                      setOpeningNonStrikerId('')
                      setOpeningBowlerId('')
                      setTossWinner('')
                    }}
                    disabled={tournamentsLoading}
                  >
                    <option value="">
                      {tournamentsLoading
                        ? 'Loading tournaments...'
                        : 'Select tournament'}
                    </option>

                    {tournaments.map((tournament) => (
                      <option
                        key={tournament.id}
                        value={tournament.id}
                      >
                        {tournament.name || tournament.season_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Match fixture
                  <select
                    value={selectedMatchId}
                    onChange={(event) => {
                      setSelectedMatchId(event.target.value)
                      setAwardPromptedMatchId('')
                      setAwardRecommendations([])
                      setShowPlayerOfMatch(false)
                      setAwardSelectionMode('recommended')
                      setSelectedPlayerOfMatch('')
                      setPlayerOfMatchSaved(false)
                      setOpeningStrikerId('')
                      setOpeningNonStrikerId('')
                      setOpeningBowlerId('')
                      setTossWinner('')
                    }}
                    disabled={!selectedTournamentId || fixturesLoading}
                  >
                    <option value="">
                      {!selectedTournamentId
                        ? 'Select a tournament first'
                        : fixturesLoading
                          ? 'Loading fixtures...'
                          : 'Select a match'}
                    </option>

                    {fixtures.map((fixture) => (
                      <option
                        key={fixture.id}
                        value={fixture.id}
                      >
                        Match {fixture.match_number}:{' '}
                        {fixture.teams
                          ?.map((team) => team.short_name || team.name)
                          .join(' vs ')}{' '}
                        ({fixture.status})
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Team 1
                  <input
                    type="text"
                    value={team1Name}
                    readOnly
                    placeholder="Select a match fixture first"
                  />
                </label>

                <label>
                  Team 2
                  <input
                    type="text"
                    value={team2Name}
                    readOnly
                    placeholder="Select a match fixture first"
                  />
                </label>

                <label>
  Overs per innings
  <select
    value={selectedOversPerInnings}
    onChange={(event) =>
      setSelectedOversPerInnings(event.target.value)
    }
    disabled={
      !selectedMatchId ||
      scorecardLoading ||
      hasExistingInnings
    }
  >
    <option value="2">2 overs</option>
    <option value="3">3 overs</option>
    <option value="4">4 overs</option>
  </select>
  {hasExistingInnings && (
    <small>
      Locked because an innings has already been created.
    </small>
  )}
</label>

              </div>

              {/* TOSS */}

              <div className="score-toss-section">
                <span className="score-panel-eyebrow">
                  TOSS DETAILS
                </span>

                <h4>Which team won the toss?</h4>

                <div className="score-choice-row">
                  {[team1Name, team2Name]
                    .filter(Boolean)
                    .map((team) => (
                      <button
                        type="button"
                        key={team}
                        disabled={!team1 || !team2}
                        className={
                          tossWinner === team
                            ? 'score-choice active'
                            : 'score-choice'
                        }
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
                    className={
                      tossDecision === 'bat'
                        ? 'score-choice active'
                        : 'score-choice'
                    }
                    onClick={() => setTossDecision('bat')}
                  >
                    🏏 Bat first
                  </button>

                  <button
                    type="button"
                    className={
                      tossDecision === 'bowl'
                        ? 'score-choice active'
                        : 'score-choice'
                    }
                    onClick={() => setTossDecision('bowl')}
                  >
                    🥎 Bowl first
                  </button>
                </div>

                {tossWinner && (
                  <div className="score-toss-preview">
                    <strong>{tossWinner}</strong> won the toss and chose to {tossDecision}.
                    <span>
                      {battingFirst} will bat first · {bowlingFirst} will bowl first.
                    </span>
                  </div>
                )}
              </div>

              {/* OPENING PLAYERS */}

              <div className="score-setup-grid">

                <label>
                  Opening striker
                  <select
                    value={openingStrikerId}
                    onChange={(event) =>
                      setOpeningStrikerId(event.target.value)
                    }
                    disabled={scorecardLoading || !scorecard}
                  >
                    <option value="">Select striker</option>

                    {battingSquad.map((player) => (
                      <option
                        key={player.player_id}
                        value={player.player_id}
                      >
                        {getPlayerName(player)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Opening non-striker
                  <select
                    value={openingNonStrikerId}
                    onChange={(event) =>
                      setOpeningNonStrikerId(event.target.value)
                    }
                    disabled={scorecardLoading || !scorecard}
                  >
                    <option value="">Select non-striker</option>

                    {battingSquad
                      .filter(
                        (player) =>
                          String(player.player_id) !==
                          String(openingStrikerId)
                      )
                      .map((player) => (
                        <option
                          key={player.player_id}
                          value={player.player_id}
                        >
                          {getPlayerName(player)}
                        </option>
                      ))}
                  </select>
                </label>

                <label>
                  Opening bowler
                  <select
                    value={openingBowlerId}
                    onChange={(event) =>
                      setOpeningBowlerId(event.target.value)
                    }
                    disabled={scorecardLoading || !scorecard}
                  >
                    <option value="">Select bowler</option>

                    {bowlingSquad.map((player) => (
                      <option
                        key={player.player_id}
                        value={player.player_id}
                      >
                        {getPlayerName(player)}
                      </option>
                    ))}
                  </select>
                </label>

              </div>

              {openingCorrection && (
                <div className="score-participation-backdrop" role="dialog" aria-modal="true" aria-labelledby="opening-correction-title">
                  <section className="score-participation-modal">
                    <span className="score-panel-eyebrow">LEAGUE STAGE PARTICIPATION</span>
                    <h3 id="opening-correction-title">Choose a first-time opening batter</h3>
                    <p>
                      Both selected batters have opened in earlier League Stage matches for this team.
                      Select a new opener first. The second batter may be another new opener or one
                      previous opener.
                    </p>

                    <label>
                      First-time opening batter
                      <select
                        value={correctedOpeningNewId}
                        onChange={(event) => {
                          const nextId = event.target.value
                          setCorrectedOpeningNewId(nextId)
                          if (String(nextId) === String(correctedOpeningOtherId)) {
                            const replacement =
                              openingCorrection.eligibleNewOpeners?.find(
                                (player) => String(player.playerId) !== String(nextId)
                              ) ||
                              openingCorrection.previousOpeners?.[0]
                            setCorrectedOpeningOtherId(
                              replacement ? String(replacement.playerId) : ''
                            )
                          }
                        }}
                        disabled={scoringBusy}
                      >
                        <option value="">Select a first-time opener</option>
                        {(openingCorrection.eligibleNewOpeners || []).map((player) => (
                          <option key={player.playerId} value={player.playerId}>
                            {player.displayName || player.fullName}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Second opening batter
                      <select
                        value={correctedOpeningOtherId}
                        onChange={(event) => setCorrectedOpeningOtherId(event.target.value)}
                        disabled={scoringBusy}
                      >
                        <option value="">Select second opener</option>
                        {(openingCorrection.eligibleNewOpeners || [])
                          .filter((player) => String(player.playerId) !== String(correctedOpeningNewId))
                          .map((player) => (
                            <option key={player.playerId} value={player.playerId}>
                              {player.displayName || player.fullName}
                            </option>
                          ))}
                        {(openingCorrection.previousOpeners || []).map((player) => (
                          <option key={player.playerId} value={player.playerId}>
                            {player.displayName || player.fullName} · previous opener
                          </option>
                        ))}
                      </select>
                    </label>

                    {!(openingCorrection.eligibleNewOpeners || []).length && (
                      <p className="score-participation-error">
                        No eligible first-time opener is registered for this team.
                      </p>
                    )}

                    <div className="score-participation-actions">
                      <button
                        type="button"
                        className="score-button-secondary"
                        onClick={() => setOpeningCorrection(null)}
                        disabled={scoringBusy}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="score-button-primary"
                        onClick={confirmOpeningCorrection}
                        disabled={
                          scoringBusy ||
                          !correctedOpeningNewId ||
                          !correctedOpeningOtherId ||
                          !(openingCorrection.eligibleNewOpeners || []).length
                        }
                      >
                        Confirm opening pair
                      </button>
                    </div>
                  </section>
                </div>
              )}

              {scorecardLoading && (
                <p>Loading registered match players...</p>
              )}

              {scorecardError && (
                <p className="score-error">{scorecardError}</p>
              )}

              <div className="score-setup-footer">
                <p>{notice}</p>

                <button
                  type="button"
                  className="score-primary-button"
                  onClick={startFirstInnings}
                  disabled={scoringBusy || scorecardLoading}
                >
                  {scoringBusy
                    ? 'Starting...'
                    : 'Start 1st innings →'}
                </button>
              </div>

            </section>
          )}

          {/* LIVE MATCH */}

          {match.status !== 'setup' && innings && (
            <>

              {/* MATCH BANNER */}

              <section className="score-match-banner">

                <div className="score-match-info">
                  <span className="score-match-state">
                    <span /> LIVE SCORING
                  </span>

                  <h2>
                    {team1Name} <span>vs</span> {team2Name}
                  </h2>

                  <p>
                    {competition} · {innings.oversLimit} overs · Selected fixture
                  </p>

                                    {tossWinner && (
                    <p className="score-toss-summary">
                      Toss: {tossWinner} elected to {tossDecision}
                    </p>
                  )}
                </div>

                <div className="score-innings-label">
                  <span>NOW DISPLAYING</span>
                  <strong>
                    {match.currentInnings === 1
                      ? '1st Innings'
                      : '2nd Innings'}
                  </strong>
                  <small>{innings.battingTeam} batting</small>
                </div>

              </section>

              {/* INNINGS TABS */}

              <div className="score-innings-tabs">

                {[firstInnings, secondInnings].map(
                  (item, index) => (
                    <div
                      className={
                        item
                          ? 'score-innings-tab available'
                          : 'score-innings-tab'
                      }
                      key={index}
                    >
                      <span>
                        {index === 0
                          ? '1ST INNINGS'
                          : '2ND INNINGS'}
                      </span>

                      <strong>
                        {item
                          ? `${item.battingTeamName} · ${item.score.runs}/${item.score.wickets}`
                          : 'Not started'}
                      </strong>

                      {item && (
                        <small>
                          {getOvers(item.score.legalBalls)} /{' '}
                          {item.score.oversLimit} overs
                        </small>
                      )}
                    </div>
                  )
                )}

              </div>

              {overNeedsNewBowler && (
  <section className="score-panel score-next-bowler">
    <span className="score-panel-eyebrow">
      OVER COMPLETED
    </span>

    <h3>Over finished! Select the next bowler.</h3>

    <p>
      The previous bowler cannot bowl two consecutive overs.
      Scoring is locked until a new bowler is selected.
    </p>

    {shouldCheckFourthOverEligibility && bowlerEligibilityLoading && (
      <p>Checking League Stage bowling participation...</p>
    )}

    {mustUseNewLeagueBowler && (
      <p>
        No first-time bowler has completed an over in overs 1–3.
        The fourth over must be bowled by someone who has never completed
        an over in an earlier League Stage match for this team.
      </p>
    )}

    {bowlerEligibilityError && (
      <p className="score-participation-error">{bowlerEligibilityError}</p>
    )}

    {mustUseNewLeagueBowler && !nextBowlerOptions.length && !bowlerEligibilityLoading && (
      <p className="score-participation-error">
        No eligible new bowler is available in this match squad.
      </p>
    )}

    <label className="score-extra-input">
      Next bowler

      <select
        value={nextBowlerId}
        onChange={(event) =>
          setNextBowlerId(event.target.value)
        }
        disabled={
          scoringBusy ||
          bowlerEligibilityLoading ||
          Boolean(bowlerEligibilityError) ||
          (mustUseNewLeagueBowler && nextBowlerOptions.length === 0)
        }
      >
        <option value="">Select a different bowler</option>

        {nextBowlerOptions.map((player) => (
          <option
            key={player.player_id}
            value={player.player_id}
          >
            {getPlayerName(player)}
          </option>
        ))}
      </select>
    </label>

    <button
      type="button"
      className="score-primary-button"
      onClick={() => changeBowler(nextBowlerId)}
      disabled={scoringBusy || !nextBowlerId}
    >
      {scoringBusy ? 'Updating...' : 'Confirm next bowler'}
    </button>
  </section>
)}

              {/* SCORING GRID */}

              <div className="score-entry-grid">

                <div className="score-entry-left">

                  {/* SCORING CONTROLS */}

                  {!inningsComplete && (
                    <section
  className={`score-panel score-controls-panel ${
    overNeedsNewBowler ? 'over-locked' : ''
  }`}
>

                      <div className="score-panel-heading">
                        <div>
                          <span className="score-panel-eyebrow">
                            SCORING CONTROLS
                          </span>
                          <h3>Record a delivery</h3>
                        </div>
                        <span className="score-control-hint">
                          Select the outcome
                        </span>
                      </div>

                     {/* DOUBLE-TROUBLE ACTIVATION */}

{showDoubleTroubleButton && (
  <div className="score-double-trouble">
    <button
      type="button"
      className="score-primary-button"
      onClick={activateDoubleTrouble}
      disabled={scoringBusy || !canActivateDoubleTrouble}
    >
      {scoringBusy
        ? 'Activating...'
        : '⚡ Activate Double-Trouble'}
    </button>

    <p>
  Activate before the first delivery of over {nextOverNumber}.
</p>
  </div>
)}

{powerPlayOverNumber !== null && (
  <div className="score-double-trouble-active">
    ⚡ Double-Trouble activated for over {powerPlayOverNumber}
  </div>
)}

                      <div className="score-run-buttons">

                        {[0, 1, 2, 3, 4, 6].map((runs) => (
                          <button
                            type="button"
                            key={runs}
                            className={`score-run-button ${
                              runs === 4 || runs === 6
                                ? 'boundary'
                                : ''
                            }`}
                            onClick={() => recordRuns(runs)}
                            disabled={scoringBusy}
                          >
                            {runs}
                            <small>
                              {runs === 0
                                ? 'DOT'
                                : runs === 4
                                  ? 'FOUR'
                                  : runs === 6
                                    ? 'SIX'
                                    : 'RUNS'}
                            </small>
                          </button>
                        ))}

                      </div>

                      <div className="score-extras-buttons score-extra-actions">
                        <button
                          type="button"
                          className="score-extra-wide"
                          onClick={() => recordExtra('Wide')}
                          disabled={scoringBusy}
                        >
                          <span className="score-extra-symbol">＋</span>
                          <span>1 Wide</span>
                        </button>

                        <button
                          type="button"
                          className="score-extra-noball"
                          onClick={() => {
                            setNoBallRunsCompleted('1')
                            setShowNoBallPrompt(true)
                          }}
                          disabled={scoringBusy}
                        >
                          <span className="score-extra-symbol">＋</span>
                          <span>1 No ball</span>
                        </button>
                      </div>

                      {showNoBallPrompt && (
                        <section className="no-ball-prompt" aria-label="No-ball scoring options">
                          <div className="score-special-section-heading">
                            <span className="score-special-icon">NB</span>
                            <div>
                              <h4> no-ball runs</h4>
                              <p>Choose how the batter completed the runs.</p>
                            </div>
                          </div>

                          <div className="no-ball-choice-grid">
                            <button
                              type="button"
                              className="no-ball-choice no-ball-none"
                              disabled={scoringBusy}
                              onClick={() => {
                                setShowNoBallPrompt(false)
                                recordExtra('No ball', 0)
                              }}
                            >
                              No runs
                            </button>

                            <label className="score-extra-input no-ball-running-select">
                              <span>Runs completed by running</span>
                              <select
                                value={noBallRunsCompleted}
                                onChange={(event) => setNoBallRunsCompleted(event.target.value)}
                                disabled={scoringBusy}
                              >
                                <option value="1">1 run</option>
                                <option value="2">2 runs</option>
                                <option value="3">3 runs</option>
                                <option value="4">4 runs</option>
                              </select>
                            </label>

                            <button
                              type="button"
                              className="no-ball-choice no-ball-confirm"
                              disabled={scoringBusy}
                              onClick={() => {
                                setShowNoBallPrompt(false)
                                recordExtra('No ball', Number(noBallRunsCompleted), 'running')
                              }}
                            >
                              Confirm running runs
                            </button>

                            <button
                              type="button"
                              className="no-ball-choice no-ball-boundary"
                              disabled={scoringBusy}
                              onClick={() => {
                                setShowNoBallPrompt(false)
                                recordExtra('No ball', 4, 'boundary')
                              }}
                            >
                              FOUR <small>Boundary</small>
                            </button>

                            <button
                              type="button"
                              className="no-ball-choice no-ball-boundary"
                              disabled={scoringBusy}
                              onClick={() => {
                                setShowNoBallPrompt(false)
                                recordExtra('No ball', 6, 'boundary')
                              }}
                            >
                              SIX <small>Boundary</small>
                            </button>

                            <button
                              type="button"
                              className="no-ball-choice no-ball-cancel"
                              disabled={scoringBusy}
                              onClick={() => setShowNoBallPrompt(false)}
                            >
                              Cancel
                            </button>
                          </div>
                        </section>
                      )}

                      {/* WICKET DETAILS — kept separate from extras */}
                      <section className="score-wicket-section">
                        <div className="score-special-section-heading wicket-heading">
                          <span className="score-special-icon">W</span>
                          <div>
                            <h4>Wicket details</h4>
                            <p>Choose the dismissal and replacement batter.</p>
                          </div>
                        </div>

                        <div className="score-wicket-fields">
                          <label className="score-extra-input">
                            <span>Dismissal</span>
                            <select
                              value={dismissalType}
                              onChange={(event) => setDismissalType(event.target.value)}
                              disabled={scoringBusy}
                            >
                              <option value="bowled">Bowled</option>
                              <option value="caught">Caught</option>
                              <option value="lbw">LBW</option>
                              <option value="run_out">Run out</option>
                              <option value="stumped">Stumped</option>
                              <option value="hit_wicket">Hit wicket</option>
                              <option value="obstructing_field">Obstructing the field</option>
                              <option value="hit_ball_twice">Hit the ball twice</option>
                            </select>
                          </label>

                          {dismissalType !== 'run_out' && (
                            <label className="score-extra-input">
                              <span>Dismissed batter</span>
                              <select
                                value={dismissedPlayerId}
                                onChange={(event) => setDismissedPlayerId(event.target.value)}
                                disabled={scoringBusy}
                              >
                                <option value="">Select batter</option>
                                {[striker, nonStriker].filter(Boolean).map((player) => (
                                  <option key={player.id} value={player.id}>{player.name}</option>
                                ))}
                              </select>
                            </label>
                          )}

                          <label className="score-extra-input">
                            <span>Incoming batter</span>
                            <select
                              value={incomingBatterId}
                              onChange={(event) => setIncomingBatterId(event.target.value)}
                              disabled={scoringBusy}
                            >
                              <option value="">Select incoming batter</option>
                              {availableBatters.map((player) => (
                                <option key={player.player_id} value={player.player_id}>
                                  {getPlayerName(player)}
                                </option>
                              ))}
                            </select>
                          </label>

                          {['caught', 'run_out', 'stumped'].includes(dismissalType) && (
                            <label className="score-extra-input">
                              <span>Fielder</span>
                              <select
                                value={fielderId}
                                onChange={(event) => setFielderId(event.target.value)}
                                disabled={scoringBusy}
                              >
                                <option value="">Select fielder</option>
                                {bowlingOptions.map((player) => (
                                  <option key={player.player_id} value={player.player_id}>
                                    {getPlayerName(player)}
                                  </option>
                                ))}
                              </select>
                            </label>
                          )}
                        </div>

                        <button
                          type="button"
                          className="score-wicket-button"
                          onClick={recordWicket}
                          disabled={scoringBusy}
                        >
                          <span>✕</span> WICKET
                        </button>

                        {showRunOutPrompt && (
                          <div className="no-ball-prompt score-runout-prompt">
                            <div className="score-special-section-heading">
                              <span className="score-special-icon">RO</span>
                              <div>
                                <h4>Run out details</h4>
                                <p>Enter completed runs and select the dismissed batter.</p>
                              </div>
                            </div>

                            <label className="score-extra-input">
                              <span>Completed runs</span>
                              <select
                                value={runOutRunsCompleted}
                                onChange={(event) => setRunOutRunsCompleted(event.target.value)}
                                disabled={scoringBusy}
                              >
                                <option value="0">None</option>
                                <option value="1">1 run</option>
                                <option value="2">2 runs</option>
                                <option value="3">3 runs</option>
                                <option value="4">4 runs</option>
                              </select>
                            </label>

                            <label className="score-extra-input">
                              <span>Dismissed batter</span>
                              <select
                                value={dismissedPlayerId}
                                onChange={(event) => setDismissedPlayerId(event.target.value)}
                                disabled={scoringBusy}
                              >
                                <option value="">Select dismissed batter</option>
                                {[striker, nonStriker].filter(Boolean).map((player) => (
                                  <option key={player.id} value={player.id}>{player.name}</option>
                                ))}
                              </select>
                            </label>

                            <div className="no-ball-options">
                              <button type="button" onClick={confirmRunOut} disabled={scoringBusy}>Confirm run out</button>
                              <button type="button" onClick={() => setShowRunOutPrompt(false)} disabled={scoringBusy}>Cancel</button>
                            </div>
                          </div>
                        )}
                      </section>

                                            <div className="score-control-footer">
                        <p>{notice}</p>

                        <div className="score-history-actions">
                          <button
                            type="button"
                            className="score-undo-button"
                            disabled={
                              scoringBusy ||
                              !backendInningsState?.canUndo
                            }
                            onClick={undoLastAction}
                          >
                            ↶ Undo last action
                          </button>

                          <button
                            type="button"
                            className="score-undo-button"
                            disabled={
                              scoringBusy ||
                              !backendInningsState?.canRedo
                            }
                            onClick={redoLastAction}
                          >
                            ↷ Redo last action
                          </button>
                        </div>
                      </div>

                    </section>
                                    )}

                  {/* BATTERS */}

                  <section className="score-panel">

                    <div className="score-panel-heading">

                      <div>
                        <span className="score-panel-eyebrow">
                          CURRENT BATTERS
                        </span>
                        <h3>Batting at the crease</h3>
                      </div>

                      {!inningsComplete && (
                        <div className="score-batter-actions">

                          <button
                            type="button"
                            className="score-text-button"
                            onClick={swapBatters}
                            disabled={scoringBusy}
                          >
                            ⇄ Swap ends
                          </button>

                          <button
                            type="button"
                            className="score-text-button"
                            onClick={() =>
                              setShowChangeBatter((value) => !value)
                            }
                            disabled={scoringBusy}
                          >
                            + Change batter
                          </button>

                        </div>
                      )}

                    </div>

                    <div className="score-batter-table">

                      <div className="score-table-row score-table-header">
                        <span>Batter</span>
                        <span>R</span>
                        <span>B</span>
                        <span>SR</span>
                      </div>

                      {[striker, nonStriker]
                        .filter(Boolean)
                        .map((batter, index) => (
                          <div
                            className="score-table-row"
                            key={batter.id}
                          >
                            <span className="score-batter-name">
                              <span
                                className={
                                  String(batter.id) ===
                                  String(innings.strikerId)
                                    ? 'strike-marker active'
                                    : 'strike-marker'
                                }
                              />

                              <strong>{batter.name}</strong>

                              {String(batter.id) ===
                                String(innings.strikerId) && (
                                <small>STRIKER</small>
                              )}
                            </span>

                            <strong>{batter.runs}</strong>
                            <span>{batter.balls}</span>
                            <span>
                              {getStrikeRate(
                                batter.runs,
                                batter.balls
                              )}
                            </span>
                          </div>
                        ))}

                    </div>

                    {showChangeBatter && (
                      <div className="score-change-batter">

                        <strong>Change batter</strong>

                        <div className="score-change-batter-fields">

                          <select
                            value={changeEnd}
                            onChange={(event) =>
                              setChangeEnd(event.target.value)
                            }
                          >
                            <option value="striker">
                              Replace striker
                            </option>
                            <option value="non-striker">
                              Replace non-striker
                            </option>
                          </select>

                          <select
                            value={replacementBatterId}
                            onChange={(event) =>
                              setReplacementBatterId(event.target.value)
                            }
                            disabled={scoringBusy}
                          >
                            <option value="">
                              Select available batter
                            </option>

                            {availableBatters.map((player) => (
                              <option
                                key={player.player_id}
                                value={player.player_id}
                              >
                                {getPlayerName(player)}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={changeBatter}
                            disabled={scoringBusy}
                          >
                            Update
                          </button>

                        </div>
                      </div>
                    )}

                  </section>

                  {/* BOWLER */}

                  <section className="score-panel">

                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">
                          CURRENT BOWLER
                        </span>
                        <h3>Bowling figures</h3>
                      </div>
                    </div>

                    <div className="score-bowler-stats">

                      <div>
                        <strong>{innings.bowler.name}</strong>
                        <span>Bowler</span>
                      </div>

                      <div>
                        <strong>
                          {innings.bowler.wickets}/{innings.bowler.runs}
                        </strong>
                        <span>Wickets / Runs</span>
                      </div>

                      <div>
                        <strong>
                          {getOvers(innings.bowler.balls)}
                        </strong>
                        <span>Overs</span>
                      </div>

                      <div>
                        <strong>
                          {getEconomy(
                            innings.bowler.runs,
                            innings.bowler.balls
                          )}
                        </strong>
                        <span>Economy</span>
                      </div>

                    </div>

                  </section>

                  {inningsComplete && (
                    <section className="score-panel">
                      <div className="score-control-footer">
                        <p>{notice}</p>

                        <div className="score-history-actions">
                          <button
                            type="button"
                            className="score-undo-button"
                            disabled={
                              scoringBusy ||
                              !backendInningsState?.canUndo
                            }
                            onClick={undoLastAction}
                          >
                            ↶ Undo last action
                          </button>

                          <button
                            type="button"
                            className="score-undo-button"
                            disabled={
                              scoringBusy ||
                              !backendInningsState?.canRedo
                            }
                            onClick={redoLastAction}
                          >
                            ↷ Redo last action
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                </div>

                {/* RIGHT COLUMN */}

                <aside className="score-entry-right">

              {/* MAIN SCORE */}

              <section className="score-summary-card">

                <div className="score-summary-top">

                  <div>
                    <span className="score-team-label">
                      {innings.battingTeam.toUpperCase()}
                    </span>

                    <div className="score-main-number">
                      {innings.total}
                      <span>/{innings.wickets}</span>
                    </div>

                    <p className="score-overs">
                      Overs: {getOvers(innings.legalBalls)} /{' '}
                      {innings.oversLimit}
                      <span>·</span>
                      Run rate: {getRunRate(
                        innings.total,
                        innings.legalBalls
                      )}
                    </p>
                  </div>

                  <div
                    className={
                      inningsComplete
                        ? 'score-summary-status finished'
                        : 'score-summary-status'
                    }
                  >
                    <span className="score-status-dot" />
                    {inningsComplete
                      ? 'INNINGS COMPLETE'
                      : 'SCORING IN PROGRESS'}
                  </div>

                </div>

                <div className="score-summary-bottom">

                  <div>
                    <span>
                      {chasing ? 'Target' : 'Target to chase'}
                    </span>
                    <strong>{chasing ? target : '—'}</strong>
                  </div>

                  <div>
                    <span>Wickets remaining</span>
                    <strong>{wicketsRemaining}</strong>
                  </div>

                  <div>
                    <span>Legal deliveries</span>
                    <strong>{innings.legalBalls}</strong>
                  </div>

                  {chasing && (
                    <div>
                      <span>Runs required</span>
                      <strong>
                        {Math.max(0, target - innings.total)}
                      </strong>
                    </div>
                  )}

                </div>

              </section>


                  <section className="score-panel score-over-panel">

                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">
                          MATCH PROGRESS
                        </span>
                        <h3>Current over</h3>
                      </div>

                      <strong className="score-over-number">
                        {currentOverDisplayNumber}
                      </strong>
                    </div>

                    <div className="score-current-over">
                     <div className="current-over-deliveries">
  {deliveryHistory
   .filter(
  (delivery) =>
    Number(delivery.overNumber) === currentOverDisplayNumber
)
    .map((delivery) => (
      <span
        key={delivery.id}
        className={`current-over-ball ${
          (delivery.dismissalType || delivery.dismissal_type)
            ? 'wicket'
            : ''
        }`}
      >
        {getDeliveryDisplay(delivery)}
      </span>
    ))}
</div>
                    </div>

                    {innings.legalBalls > 0 &&
                      innings.legalBalls % 6 === 0 && (
                        <p className="score-over-complete">
                          Over complete.
                        </p>
                      )}

                  </section>

                  <section className="score-panel score-recent-panel">

                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">
                          DELIVERY LOG
                        </span>
                        <h3>Recent deliveries</h3>
                      </div>
                    </div>

                    <div className="delivery-history">
                      {deliveryHistory.length === 0 ? (
                        <p>No deliveries recorded yet.</p>
                      ) : (
                        (showAllDeliveries
                          ? [...deliveryHistory].reverse()
                          : [...deliveryHistory].slice(-10).reverse()
                        ).map((delivery) => (
                          <div
                            className="delivery-history-item"
                            key={delivery.id}
                          >
                            <span className="delivery-ball-number">
                              {delivery.overNumber}.{delivery.ballInOver}
                            </span>

                            <strong className="delivery-result">
                              {getDeliveryDisplay(delivery)}
                            </strong>

                            <span className="delivery-batter-bowler">
                              {delivery.bowler_name || 'Bowler'} to{' '}
                              {delivery.striker_name || 'Batter'}
                            </span>

                            {(delivery.dismissalType || delivery.dismissal_type) && (
                              <span className="delivery-dismissal">
                                {(delivery.dismissalType || delivery.dismissal_type).replaceAll('_', ' ')}
                                {delivery.dismissed_player_name
                                  ? `: ${delivery.dismissed_player_name}`
                                  : ''}
                              </span>
                            )}

                            {delivery.isPowerPlayDelivery && (
                              <span className="delivery-powerplay">Power Play</span>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {deliveryHistory.length > 10 && (
                      <button
                        type="button"
                        className="delivery-show-more"
                        onClick={() => setShowAllDeliveries((current) => !current)}
                      >
                        {showAllDeliveries
                          ? 'Show latest 10'
                          : `Show More (${deliveryHistory.length - 10} older deliveries)`}
                      </button>
                    )}

                  </section>

                  <section className="score-panel score-admin-note">
                    <span className="score-note-icon">i</span>

                    <div>
                      <strong>Backend-connected scoring</strong>
                      <p>
                        Score changes are saved through the BCCUC scoring
                        service. Live updates are distributed through
                        Socket.IO.
                      </p>
                    </div>
                  </section>

                  <button
                    type="button"
                    className="score-reset-button"
                    onClick={resetMatch}
                  >
                    Back to match setup
                  </button>

                </aside>

              </div>

              {/* FIRST INNINGS COMPLETE */}

              {inningsComplete &&
                match.currentInnings === 1 && (
                  <section className="score-next-innings">

                    <div>
                      <span className="score-panel-eyebrow">
                        FIRST INNINGS COMPLETE
                      </span>

                      <h3>
                        {firstInnings?.battingTeamName} finished on{' '}
                        {firstInnings?.score?.runs}/
                        {firstInnings?.score?.wickets}
                      </h3>

                      <p>
                        {firstInnings?.bowlingTeamName} will need{' '}
                        {target} runs to win.
                      </p>
                    </div>

                    <div className="score-setup-grid">

                      <label>
                        Opening striker
                        <select
                          value={secondStrikerId}
                          onChange={(event) =>
                            setSecondStrikerId(event.target.value)
                          }
                        >
                          <option value="">Select striker</option>

                          {secondBattingSquad.map((player) => (
                            <option
                              key={player.player_id}
                              value={player.player_id}
                            >
                              {getPlayerName(player)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Opening non-striker
                        <select
                          value={secondNonStrikerId}
                          onChange={(event) =>
                            setSecondNonStrikerId(event.target.value)
                          }
                        >
                          <option value="">Select non-striker</option>

                          {secondBattingSquad
                            .filter(
                              (player) =>
                                String(player.player_id) !==
                                String(secondStrikerId)
                            )
                            .map((player) => (
                              <option
                                key={player.player_id}
                                value={player.player_id}
                              >
                                {getPlayerName(player)}
                              </option>
                            ))}
                        </select>
                      </label>

                      <label>
                        Opening bowler
                        <select
                          value={secondBowlerId}
                          onChange={(event) =>
                            setSecondBowlerId(event.target.value)
                          }
                        >
                          <option value="">Select bowler</option>

                          {secondBowlingSquad.map((player) => (
                            <option
                              key={player.player_id}
                              value={player.player_id}
                            >
                              {getPlayerName(player)}
                            </option>
                          ))}
                        </select>
                      </label>

                    </div>

                    <button
                      type="button"
                      className="score-primary-button"
                      onClick={startSecondInnings}
                      disabled={scoringBusy}
                    >
                      Start 2nd innings →
                    </button>

                  </section>
                )}

              {/* SECOND INNINGS COMPLETE */}

              {inningsComplete &&
                match.currentInnings === 2 && (
                  <section className="score-next-innings">
                    <div>
                      <span className="score-panel-eyebrow">
                        SECOND INNINGS COMPLETE
                      </span>
                      <h3>Both innings have been completed.</h3>
                      <p>
                        The result is calculated. The match will be marked completed
                        after the Player of the Match is selected.
                      </p>
                    </div>

                    {scorecard?.playerOfMatch || scorecard?.player_of_match ||
                      scorecard?.match?.playerOfMatch || scorecard?.match?.player_of_match ? (
                      <div className="score-player-award-saved">
                        <strong>🏆 Player of the Match</strong>
                        <p>
                          {getAwardRecommendationName(
                            scorecard.playerOfMatch ||
                            scorecard.player_of_match ||
                            scorecard.match?.playerOfMatch ||
                            scorecard.match?.player_of_match
                          )}
                        </p>
                        <button
                          type="button"
                          className="score-text-button"
                          onClick={() => loadPlayerOfMatchRecommendations(selectedMatchId)}
                          disabled={awardLoading || awardSaving}
                        >
                          Change selection
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="score-primary-button"
                        onClick={() => loadPlayerOfMatchRecommendations(selectedMatchId)}
                        disabled={awardLoading || awardSaving}
                      >
                        {awardLoading ? 'Loading recommendations...' : 'Select Player of the Match'}
                      </button>
                    )}
                  </section>
                )}

              {showPlayerOfMatch && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="player-of-match-title"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 1000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    background: 'rgba(5, 12, 25, 0.78)',
                  }}
                >
                  <section
                    className="score-panel"
                    style={{
                      width: 'min(680px, 100%)',
                      maxHeight: '85vh',
                      overflowY: 'auto',
                      boxShadow: '0 24px 80px rgba(0,0,0,0.35)',
                    }}
                  >
                    <div className="score-panel-heading">
                      <div>
                        <span className="score-panel-eyebrow">MATCH AWARD</span>
                        <h3 id="player-of-match-title">🏆 Player of the Match</h3>
                      </div>
                      <button
                        type="button"
                        className="score-text-button"
                        onClick={() => setShowPlayerOfMatch(false)}
                        disabled={awardSaving}
                        aria-label="Close Player of the Match selection"
                      >
                        Close
                      </button>
                    </div>

                    <p>Select the player who made the greatest overall contribution.</p>

                    {awardLoading && <p>Calculating player recommendations...</p>}
                    {awardError && <p className="score-error">{awardError}</p>}

                    {!awardLoading && awardRecommendations.length === 0 && !awardError && (
                      <p>No recommendations are available. Please retry.</p>
                    )}

                    <div
                      className="score-choice-row"
                      style={{ margin: '16px 0' }}
                    >
                      <button
                        type="button"
                        className={
                          awardSelectionMode === 'recommended'
                            ? 'score-choice active'
                            : 'score-choice'
                        }
                        onClick={() => {
                          setAwardSelectionMode('recommended')
                          setSelectedPlayerOfMatch(
                            getAwardRecommendationPlayerId(awardRecommendations[0])
                          )
                        }}
                        disabled={awardSaving || awardLoading}
                      >
                        Recommended
                      </button>
                      <button
                        type="button"
                        className={
                          awardSelectionMode === 'manual'
                            ? 'score-choice active'
                            : 'score-choice'
                        }
                        onClick={() => {
                          setAwardSelectionMode('manual')
                          setSelectedPlayerOfMatch('')
                        }}
                        disabled={awardSaving || awardLoading}
                      >
                        Select manually
                      </button>
                    </div>

                    {awardSelectionMode === 'manual' && (
                      <label style={{ display: 'block', margin: '14px 0' }}>
                        Choose a player from either match squad
                        <select
                          value={selectedPlayerOfMatch}
                          onChange={(event) =>
                            setSelectedPlayerOfMatch(event.target.value)
                          }
                          disabled={awardSaving || manualAwardPlayers.length === 0}
                          style={{ width: '100%', marginTop: '8px' }}
                        >
                          <option value="">Select a player</option>
                          {manualAwardPlayers.map((player) => {
                            const playerId = getMatchSquadPlayerId(player)
                            return (
                              <option key={playerId} value={playerId}>
                                {getPlayerName(player)} — {getAwardPlayerTeamName(player)}
                              </option>
                            )
                          })}
                        </select>
                        {manualAwardPlayers.length === 0 && (
                          <small>No match-squad players were returned by the scorecard.</small>
                        )}
                      </label>
                    )}

                    {awardSelectionMode === 'recommended' && (
                    <div className="score-player-award-list">
                      {awardRecommendations.map((player, index) => {
                        const playerId = getAwardRecommendationPlayerId(player)
                        const playerName = getAwardRecommendationName(player)
                        const recommendationTeam = getAwardRecommendationTeam(player)
                        const matchingSquadPlayer = manualAwardPlayers.find(
                          (squadPlayer) =>
                            getMatchSquadPlayerId(squadPlayer) === playerId
                        )
                        const teamName =
                          recommendationTeam ||
                          (matchingSquadPlayer
                            ? getAwardPlayerTeamName(matchingSquadPlayer)
                            : '')
                        const runs = getAwardRecommendationRuns(player)
                        const wickets = getAwardRecommendationWickets(player)
                        const explanation = getAwardRecommendationExplanation(player)

                        return (
                          <label
                            key={playerId || index}
                            className="score-player-award-option"
                            style={{
                              display: 'block',
                              padding: '14px',
                              margin: '10px 0',
                              border: selectedPlayerOfMatch === playerId
                                ? '2px solid var(--red, #e63946)'
                                : '1px solid rgba(120,130,150,0.3)',
                              borderRadius: '12px',
                              cursor: 'pointer',
                            }}
                          >
                            <span style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                              <input
                                type="radio"
                                name="playerOfMatch"
                                value={playerId}
                                checked={selectedPlayerOfMatch === playerId}
                                onChange={() => setSelectedPlayerOfMatch(playerId)}
                                disabled={awardSaving || !playerId}
                              />
                              <span style={{ flex: 1 }}>
                                <strong>{index + 1}. {playerName}</strong>
                                {teamName && <span style={{ display: 'block', opacity: 0.75 }}>{teamName}</span>}
                                <span style={{ display: 'block', marginTop: '6px' }}>
                                  {runs} runs · {wickets} wickets
                                </span>
                                {explanation && <small style={{ display: 'block', marginTop: '6px' }}>{explanation}</small>}
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                    )}

                    <div className="score-history-actions" style={{ marginTop: '18px' }}>
                      <button
                        type="button"
                        className="score-primary-button"
                        onClick={handleSelectPlayerOfMatch}
                        disabled={awardLoading || awardSaving || !selectedPlayerOfMatch}
                      >
                        {awardSaving
                          ? 'Saving...'
                          : awardSelectionMode === 'manual'
                            ? 'Confirm manual selection'
                            : 'Confirm Player of the Match'}
                      </button>
                      <button
                        type="button"
                        className="score-undo-button"
                        onClick={() => loadPlayerOfMatchRecommendations(selectedMatchId)}
                        disabled={awardLoading || awardSaving}
                      >
                        Retry recommendations
                      </button>
                    </div>
                  </section>
                </div>
              )}

            </>
          )}

          {backendStateLoading && (
            <p>Refreshing live score...</p>
          )}

          <p className="score-status-message">
            {notice}
          </p>

        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ScoreEntry