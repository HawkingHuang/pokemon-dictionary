import { apiFetch } from '@/services/http'
import { apiStatus } from '@/utils/apiError'
import type { AuthSession, LoginRequest, RegisterRequest } from '@/types'

export function login(body: LoginRequest): Promise<AuthSession> {
  return apiFetch<AuthSession>('/account/login', { method: 'POST', body: { ...body } })
}

// Creates the account and logs in straight away
export function register(body: RegisterRequest): Promise<AuthSession> {
  return apiFetch<AuthSession>('/account/register', { method: 'POST', body: { ...body } })
}

export function logout(): Promise<void> {
  return apiFetch<void>('/account/logout', { method: 'POST' })
}

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function postRefresh(): Promise<AuthSession> {
  return apiFetch<AuthSession>('/account/refresh', { method: 'POST' })
}

// one refresh at a time: concurrent callers share the request in flight
let inflight: Promise<AuthSession> | null = null

// Trades the refresh cookie for a new session
export function refreshSession(): Promise<AuthSession> {
  if (!inflight) inflight = requestNewSession()
  return inflight
}

// 409 means another tab just rotated the cookie, so wait and retry once
async function requestNewSession(): Promise<AuthSession> {
  try {
    return await postRefresh()
  } catch (err) {
    if (apiStatus(err) !== 409) throw err
    await wait(400)
    return await postRefresh()
  } finally {
    inflight = null
  }
}
