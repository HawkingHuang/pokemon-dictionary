import { authFetch } from '@/services/http'
import type { SavedTeam, TeamRequest } from '@/types'

// The logged-in user's saved teams, most recently updated first
export function fetchTeams(): Promise<SavedTeam[]> {
  return authFetch<SavedTeam[]>('/teams')
}

// Saves a new team for the logged-in user
export function createTeam(body: TeamRequest): Promise<SavedTeam> {
  return authFetch<SavedTeam>('/teams', { method: 'POST', body: { ...body } })
}

// Replaces a saved team's name, members and groups
export function updateTeam(id: number, body: TeamRequest): Promise<SavedTeam> {
  return authFetch<SavedTeam>(`/teams/${id}`, { method: 'PUT', body: { ...body } })
}

export function deleteTeam(id: number): Promise<void> {
  return authFetch<void>(`/teams/${id}`, { method: 'DELETE' })
}
