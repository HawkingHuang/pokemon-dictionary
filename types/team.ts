export interface TeamMember {
  uid: number
  id: number
  name: string
  types: string[]
  baseStats: number
  ability: string
  image: string
}

export interface WeaknessWarning {
  type: string
  tier: 'danger' | 'caution'
  weakMembers: { name: string; image: string }[]
  weakCount: number
  resistCount: number
}

// Pokémon list entry (name + national dex id)
export interface PokemonIndexEntry {
  name: string
  id: number
}

// A Pokémon's display-ready detail — a team member minus the team-only uid
export type PokemonDetail = Omit<TeamMember, 'uid'>

// A team saved on the backend (same shape as the API's TeamDto)
export interface SavedTeam {
  id: number
  name: string
  pokemonIds: number[]
  groupIds: number[]
  createdAt: string
  updatedAt: string
}

// Body for creating a team or replacing a saved one
export interface TeamRequest {
  name: string
  pokemonIds: number[]
  groupIds: number[]
}
