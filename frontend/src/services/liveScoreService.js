import { io } from 'socket.io-client'
import { apiRequest } from './api'
import { getTournaments, getTournamentDetails } from './tournamentService'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '')

const SOCKET_URL = API_BASE_URL.replace(/\/api$/i, '')

// Fetch every live match.
export async function getLiveMatches() {
  const response = await apiRequest('/scores/live')
  return response.data || []
}

// Fetch a complete match scorecard.
export async function getMatchScorecard(matchId) {
  const response = await apiRequest(
    `/scores/matches/${encodeURIComponent(matchId)}`
  )

  return response.data
}

// Fetch fixtures from every tournament, including older tournaments.
export async function getAllTournamentFixtures() {
  const firstPage = await getTournaments({
    page: 1,
    limit: 100,
  })

  const tournaments = firstPage.data || []
  const totalPages = firstPage.pagination?.totalPages || 1

  if (totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        getTournaments({
          page: index + 2,
          limit: 100,
        })
      )
    )

    remainingPages.forEach((page) => {
      tournaments.push(...(page.data || []))
    })
  }

  const tournamentDetails = await Promise.all(
    tournaments.map((tournament) =>
      getTournamentDetails(tournament.id)
    )
  )

    return tournamentDetails.flatMap((response) => {
    const tournament = response.data?.tournament

    return (response.data?.matches || []).map((match) => ({
      ...match,
      tournament_name: tournament?.name || tournament?.season_name,
      match_format: tournament?.match_format,
    }))
  })
}

// Listen for live scoring updates.
export function connectScoreSocket(onScoreUpdate) {
  const socket = io(SOCKET_URL, {
    withCredentials: true,
  })

  socket.on('score:update', (update) => {
    onScoreUpdate?.(update)
  })

  return socket
}

// Fetch the authoritative state of an innings.
export async function getInningsState(inningsId) {
  const response = await apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}`
  )

  return response.data
}

// Fetch delivery history for an existing innings.
export async function getInningsDeliveries(inningsId) {
  const response = await apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/deliveries`
  )

  return response.data
}

// Fetch opening-batter participation for a match and batting team.
export async function getOpeningBatterEligibility(matchId, battingTeamId) {
  const response = await apiRequest(
    `/scores/matches/${encodeURIComponent(matchId)}/opening-batter-eligibility?battingTeamId=${encodeURIComponent(battingTeamId)}`
  )

  return response.data
}

// Fetch eligible bowlers for the current innings.
export async function getBowlerEligibility(inningsId) {
  const response = await apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/bowler-eligibility`
  )

  return response.data
}

// Start an innings.
export async function startScoringInnings(payload) {
  return apiRequest('/scores/innings/start', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// Record a delivery.
export async function addScoringDelivery(inningsId, payload) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/deliveries`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  )
}

// Activate Power Play.
export async function activateScoringPowerPlay(inningsId, overNumber) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/power-play`,
    {
      method: 'POST',
      body: JSON.stringify({ overNumber }),
    }
  )
}

// Change the current bowler.
export async function changeScoringBowler(inningsId, newBowlerId) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/bowler`,
    {
      method: 'PATCH',
      body: JSON.stringify({ newBowlerId }),
    }
  )
}

// Replace a batter.
export async function changeScoringBatter(inningsId, payload) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/batter`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  )
}

// Swap the batting ends.
export async function swapScoringEnds(inningsId) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/swap-ends`,
    {
      method: 'POST',
    }
  )
}

// Complete an innings.
export async function completeScoringInnings(inningsId, reason) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/complete`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }
  )
}

// Undo the last scoring event.
export async function undoScoringEvent(inningsId) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/undo`,
    {
      method: 'POST',
    }
  )
}

export async function redoScoringEvent(inningsId) {
  return apiRequest(
    `/scores/innings/${encodeURIComponent(inningsId)}/redo`,
    { method: 'POST' }
  )
}

export const getPlayerOfMatchRecommendations = (matchId) =>
  apiRequest(
    `/scores/matches/${encodeURIComponent(matchId)}/award-recommendations`
  );

export const selectPlayerOfMatch = (matchId, playerId, selectionNotes = "") =>
  apiRequest(
    `/scores/matches/${encodeURIComponent(matchId)}/player-of-match`,
    {
      method: "PUT",
      body: JSON.stringify({
        playerId,
        selectionNotes,
      }),
    }
  );