import { apiRequest } from './api'

export async function getTournaments(params = {}) {
  const query = new URLSearchParams(params).toString()
  const endpoint = query
    ? `/tournaments?${query}`
    : '/tournaments'

  return apiRequest(endpoint)
}

export async function getTournamentDetails(tournamentId) {
  return apiRequest(
    `/tournaments/${encodeURIComponent(tournamentId)}`,
  )
}

export async function getTournamentStandings(tournamentId) {
  return apiRequest(
    `/tournaments/${encodeURIComponent(tournamentId)}/standings`,
  )
}