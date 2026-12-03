import { authFetch } from '@/services/http'
import type { SavedTeam, TeamRequest } from '@/types'

// Saves a new team for the logged-in user
export function createTeam(body: TeamRequest): Promise<SavedTeam> {
  return authFetch<SavedTeam>('/teams', { method: 'POST', body: { ...body } })
}

// Replaces a saved team's name, members and groups
export function updateTeam(id: number, body: TeamRequest): Promise<SavedTeam> {
  return authFetch<SavedTeam>(`/teams/${id}`, { method: 'PUT', body: { ...body } })
}
