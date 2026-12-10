import { apiRequest } from './api'

export async function getPlayers(params = {}) {
  const query = new URLSearchParams(params).toString()
  const endpoint = query
    ? `/players?${query}`
    : '/players'

  return apiRequest(endpoint)
}

export async function getPlayerProfile(playerId) {
  return apiRequest(
    `/players/${encodeURIComponent(playerId)}`,
  )
}