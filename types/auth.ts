// Body for POST /api/account/login
export interface LoginRequest {
  userName: string
  password: string
}

// Body for POST /api/account/register
export interface RegisterRequest {
  userName: string
  email: string
  password: string
}

// Login / register / refresh response; the refresh token itself travels as an httpOnly cookie
export interface AuthSession {
  userName: string
  accessToken: string
}

// Why the login dialog opened: a plain login, or to finish saving a team
export type LoginReason = 'nav' | 'save'

// The team previewed in the login dialog when it opened from "Save team"
export interface LoginDialogTeam {
  name: string
  members: { id: number; name: string }[]
}
