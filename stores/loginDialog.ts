import { defineStore } from 'pinia'
import type { LoginDialogTeam, LoginReason } from '@/types'

// The site-wide login dialog: who opened it, and a promise telling them whether the user logged in
export const useLoginDialogStore = defineStore('loginDialog', () => {
  const isOpen = ref(false)
  const reason = ref<LoginReason>('nav')
  const team = ref<LoginDialogTeam | null>(null) // the team being saved, for the 'save' preview
  let settle: ((loggedIn: boolean) => void) | null = null

  // opens the dialog; resolves true once the user logs in, false if they close it
  const request = (why: LoginReason, saving: LoginDialogTeam | null = null): Promise<boolean> => {
    settle?.(false)
    reason.value = why
    team.value = saving
    isOpen.value = true
    return new Promise((resolve) => { settle = resolve })
  }

  const finish = (loggedIn: boolean) => {
    isOpen.value = false
    settle?.(loggedIn)
    settle = null
  }

  return { isOpen, reason, team, request, finish }
})
