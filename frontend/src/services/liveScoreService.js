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