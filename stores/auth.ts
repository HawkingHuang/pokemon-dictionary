import { defineStore } from 'pinia'
import { login as loginRequest, logout as logoutRequest, refreshSession, register as registerRequest } from '@/services/account'
import type { AuthSession, LoginRequest, RegisterRequest } from '@/types'

// Login state: the access token lives only in memory; reloads restore it from the refresh cookie
export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(null)
  const userName = ref<string | null>(null)
  const isLoggedIn = computed(() => accessToken.value !== null)
  const ready = ref(false) // false until the first session check has finished

  const setSession = (s: AuthSession) => {
    accessToken.value = s.accessToken
    userName.value = s.userName
  }

  const clearSession = () => {
    accessToken.value = null
    userName.value = null
  }

  // trades the refresh cookie for a new access token; true on success, any failure logs the user out
  const renewToken = async (): Promise<boolean> => {
    try {
      setSession(await refreshSession())
      return true
    } catch {
      clearSession()
      return false
    }
  }

  // page-load login check: only the first call hits the backend, later calls wait on the same one
  let initializing: Promise<boolean> | null = null
  const initSession = async () => {
    if (!initializing) initializing = renewToken()
    await initializing
    ready.value = true
  }

  const login = async (body: LoginRequest) => setSession(await loginRequest(body))
  const register = async (body: RegisterRequest) => setSession(await registerRequest(body))

  // always ends logged out locally, even if the server call fails
  const logout = async () => {
    try {
      await logoutRequest()
    } catch (e) {
      console.error(e)
    } finally {
      clearSession()
    }
  }

  return { accessToken, userName, isLoggedIn, ready, initSession, renewToken, login, register, logout }
})
