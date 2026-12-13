import { apiRequest } from './api'

export async function getTeams() {
  return apiRequest('/teams')
}

export async function getTeamDetails(teamId) {
  return apiRequest(`/teams/${encodeURIComponent(teamId)}`)
}