import { API_BASE } from '@/utils/constants'
import { apiStatus } from '@/utils/apiError'
import { useAuthStore } from '@/stores/auth'

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: Record<string, unknown>
}

function url(path: string): string {
  return API_BASE + path
}

function withToken(opts: ApiOptions, token: string | null) {
  return token ? { ...opts, headers: { Authorization: `Bearer ${token}` } } : opts
}

// Public endpoints (login, register, refresh, logout): no token and no auto-refresh
export function apiFetch<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  return $fetch<T>(url(path), opts)
}

// Protected endpoints: sends the store's access token; on 401 renews it once and retries
export async function authFetch<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const auth = useAuthStore()
  try {
    // `return await` so a failed request lands in the catch below
    return await $fetch<T>(url(path), withToken(opts, auth.accessToken))
  } catch (err) {
    if (apiStatus(err) !== 401) throw err
    const renewed = await auth.renewToken()
    if (!renewed) throw err
    return $fetch<T>(url(path), withToken(opts, auth.accessToken)) // one retry only
  }
}
