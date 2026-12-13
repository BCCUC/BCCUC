import { apiRequest } from './api'

export async function getTournamentRankings(season) {
  const query = new URLSearchParams({ season }).toString()

  return apiRequest(`/tournaments/rankings?${query}`)
}